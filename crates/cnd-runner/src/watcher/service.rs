//! Start and stop the repository watch loop, the port timer, and the org skills scans.

use std::path::PathBuf;
use std::sync::Arc;
use std::time::Duration;

use async_trait::async_trait;
use tokio::sync::{Mutex, watch};
use tokio::task::{JoinHandle, JoinSet};

use crate::error::Result;
use crate::ports::reporter::PortReports;
use crate::reports::files::FileReports;
use crate::skills::boundary::SkillReports;
use crate::skills::lease::SkillsLease;

use super::boundary::WatchDriver;
use super::monitor::Monitor;
use super::reports::{WatchReports, delay, org_copies};

/// Lifecycle boundary supplied to the report command handler.
#[async_trait]
pub trait ReportWatches: Send + Sync {
    /// Start once. Reconnects keep the same timers and watch.
    /// A watch that does not open starts timed scans, and the start still succeeds.
    async fn start(&self) -> Result<()>;
    /// Stop schedules and await outstanding driver tasks.
    async fn close(&self);
}

#[cfg(test)]
#[path = "../_tests_/watcher/mod.rs"]
mod watcher_tests;

/// Repository watcher with restore repair and independent port timer.
pub struct ReportWatchService {
    driver: Arc<dyn WatchDriver>,
    files: Arc<dyn FileReports>,
    ports: Option<Arc<dyn PortReports>>,
    skills: Option<Arc<dyn SkillReports>>,
    org_skills: Option<watch::Receiver<Option<SkillsLease>>>,
    root: PathBuf,
    marker: PathBuf,
    stopped: watch::Sender<bool>,
    jobs: Mutex<Option<Vec<JoinHandle<()>>>>,
}

impl ReportWatchService {
    /// Compose watches before connection. The driver is the only host-watch boundary.
    pub fn new(
        driver: Arc<dyn WatchDriver>,
        files: Arc<dyn FileReports>,
        ports: Option<Arc<dyn PortReports>>,
        root: PathBuf,
        marker: PathBuf,
    ) -> Self {
        Self {
            driver,
            files,
            ports,
            skills: None,
            org_skills: None,
            root,
            marker,
            stopped: watch::channel(false).0,
            jobs: Mutex::new(None),
        }
    }
    /// Rescan skills after each debounced repository change and restore.
    pub fn with_skills(mut self, skills: Arc<dyn SkillReports>) -> Self {
        self.skills = Some(skills);
        self
    }

    /// Rescan skills after each new org skills copy. Needs `with_skills`.
    pub fn with_org_skills(mut self, changes: watch::Receiver<Option<SkillsLease>>) -> Self {
        self.org_skills = Some(changes);
        self
    }
}

#[async_trait]
impl ReportWatches for ReportWatchService {
    /// Check the restore marker before the first open, because the restore can end while the
    /// open walks the repository. The restore poll then sees a marker that appears during the
    /// walk, and it opens the watch again on the live repository folder.
    async fn start(&self) -> Result<()> {
        let mut jobs = self.jobs.lock().await;
        if jobs.is_some() || *self.stopped.borrow() {
            return Ok(());
        }
        let mut monitor = Monitor::new(
            self.driver.clone(),
            WatchReports {
                files: self.files.clone(),
                skills: self.skills.clone(),
            },
            self.root.clone(),
            self.marker.clone(),
        );
        let restore_pending = !self.driver.exists(self.marker.clone()).await;
        monitor.open().await;
        let mut tasks = vec![tokio::spawn(
            monitor.run(restore_pending, self.stopped.subscribe()),
        )];
        if let Some(ports) = &self.ports {
            let ports = ports.clone();
            let driver = self.driver.clone();
            let mut stopped = self.stopped.subscribe();
            tasks.push(tokio::spawn(async move {
                let mut scans = JoinSet::new();
                let mut tick = delay(driver.clone(), Duration::from_secs(2));
                loop {
                    tokio::select! {
                        biased;
                        _ = async { let _ = stopped.wait_for(|value| *value).await; } => break,
                        _ = &mut tick => {
                            tick = delay(driver.clone(), Duration::from_secs(2));
                            scans.spawn(ports.refresh(false, None));
                        },
                        finished = scans.join_next(), if !scans.is_empty() => {
                            if !matches!(finished, Some(Ok(Ok(())))) { tracing::warn!("The listening ports could not update."); }
                        },
                    }
                }
                while scans.join_next().await.is_some() {}
            }));
        }
        if let (Some(skills), Some(changes)) = (&self.skills, &self.org_skills) {
            tasks.push(tokio::spawn(org_copies(
                skills.clone(),
                changes.clone(),
                self.stopped.subscribe(),
            )));
        }
        *jobs = Some(tasks);
        Ok(())
    }

    async fn close(&self) {
        self.stopped.send_replace(true);
        let jobs = self.jobs.lock().await.take().unwrap_or_default();
        for job in jobs {
            let _ = job.await;
        }
    }
}
