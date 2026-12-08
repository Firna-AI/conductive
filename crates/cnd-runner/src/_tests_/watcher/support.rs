//! Mock watch and report boundaries with Tokio's paused scheduling clock.

use std::collections::VecDeque;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use async_trait::async_trait;
use tokio::sync::mpsc;
use tracing::subscriber::{DefaultGuard, set_default};
use unimock::{MockFn, Unimock, matching};

use crate::error::Result;
use crate::ports::reporter::{PortReports, PortReportsMock};
use crate::reports::files::{FileReports, FileReportsMock};
use crate::skills::boundary::{SkillReports, SkillReportsMock};
use crate::watcher::boundary::{RepositoryWatch, WatchDriver, WatchDriverMock};
use crate::watcher::service::ReportWatchService;

use super::fake_watch::watch_handle;
use super::logs::Logs;

/// The results of the next opens. An open with no queued result gives the fixture's watch.
type OpenResults = Arc<Mutex<VecDeque<Result<Arc<dyn RepositoryWatch>>>>>;

struct Driver(Unimock);
#[async_trait]
impl WatchDriver for Driver {
    async fn open(&self, root: PathBuf) -> Result<Arc<dyn RepositoryWatch>> {
        WatchDriver::open(&self.0, root).await
    }
    async fn exists(&self, marker: PathBuf) -> bool {
        WatchDriver::exists(&self.0, marker).await
    }
    async fn delay(&self, duration: Duration) {
        tokio::time::sleep(duration).await;
    }
}

/// The service, its fakes, and their counters.
/// Each fixture captures the log lines of its test thread. A test thread with no subscriber
/// could otherwise cache the log lines of the service as disabled for every other test thread.
pub(super) struct Fixture {
    pub service: ReportWatchService,
    pub events: mpsc::UnboundedSender<Result<()>>,
    pub marker: Arc<AtomicBool>,
    /// When set, the next open clears it and sets the marker, as when the restore ends during
    /// the walk of that open.
    pub next_open_sets_marker: Arc<AtomicBool>,
    pub opens: Arc<AtomicUsize>,
    pub checks: Arc<AtomicUsize>,
    pub closes: Arc<AtomicUsize>,
    pub files: Arc<AtomicUsize>,
    pub ports: Arc<AtomicUsize>,
    pub skills: Arc<AtomicUsize>,
    pub skipped: Arc<AtomicBool>,
    pub retries: Arc<AtomicUsize>,
    pub retry_results: Arc<Mutex<VecDeque<Result<bool>>>>,
    pub open_results: OpenResults,
    pub watcher: Arc<dyn RepositoryWatch>,
    pub logs: Logs,
    _subscriber: DefaultGuard,
}

impl Fixture {
    pub(super) fn new(marker_exists: bool, expect_reports: bool) -> Self {
        let logs = Logs::default();
        let subscriber = set_default(logs.clone());
        let handle = watch_handle();
        let watcher = handle.watch.clone();
        let marker = Arc::new(AtomicBool::new(marker_exists));
        let next_open_sets_marker = Arc::new(AtomicBool::new(false));
        let checks = Arc::new(AtomicUsize::new(0));
        let opens = Arc::new(AtomicUsize::new(0));
        let open_results: OpenResults = Arc::new(Mutex::new(VecDeque::new()));
        let marker_value = marker.clone();
        let open_marker = marker.clone();
        let sets_marker = next_open_sets_marker.clone();
        let open_count = opens.clone();
        let check_count = checks.clone();
        let next_open = open_results.clone();
        let default_watcher = watcher.clone();
        let driver: Arc<dyn WatchDriver> = Arc::new(Driver(Unimock::new((
            WatchDriverMock::open
                .each_call(matching!((path) if path == &PathBuf::from("/repo")))
                .answers_arc(Arc::new(move |_, _| {
                    open_count.fetch_add(1, Ordering::SeqCst);
                    if sets_marker.swap(false, Ordering::SeqCst) {
                        open_marker.store(true, Ordering::SeqCst);
                    }
                    let next = next_open.lock().unwrap().pop_front();
                    next.unwrap_or_else(|| Ok(default_watcher.clone()))
                })),
            WatchDriverMock::exists
                .each_call(matching!((path) if path == &PathBuf::from("/run/restore-ended")))
                .answers_arc(Arc::new(move |_, _| {
                    check_count.fetch_add(1, Ordering::SeqCst);
                    marker_value.load(Ordering::SeqCst)
                })),
        ))));
        let files = Arc::new(AtomicUsize::new(0));
        let file_count = files.clone();
        let file_reports: Arc<dyn FileReports> = if expect_reports {
            Arc::new(Unimock::new(
                FileReportsMock::refresh
                    .each_call(matching!(false, None, None))
                    .answers_arc(Arc::new(move |_, _, _, _| {
                        file_count.fetch_add(1, Ordering::SeqCst);
                        Box::pin(async { Ok(()) })
                    })),
            ))
        } else {
            Arc::new(Unimock::new(()))
        };
        let ports = Arc::new(AtomicUsize::new(0));
        let port_count = ports.clone();
        let port_reports: Arc<dyn PortReports> = if expect_reports {
            Arc::new(Unimock::new(
                PortReportsMock::refresh
                    .each_call(matching!(false, None))
                    .answers_arc(Arc::new(move |_, _, _| {
                        port_count.fetch_add(1, Ordering::SeqCst);
                        Box::pin(async {
                            tokio::time::sleep(Duration::from_millis(500)).await;
                            Ok(())
                        })
                    })),
            ))
        } else {
            Arc::new(Unimock::new(()))
        };
        let skills = Arc::new(AtomicUsize::new(0));
        let skill_count = skills.clone();
        let skill_reports: Arc<dyn SkillReports> = if expect_reports {
            Arc::new(Unimock::new(
                SkillReportsMock::refresh
                    .each_call(matching!(false, None))
                    .answers_arc(Arc::new(move |_, _, _| {
                        skill_count.fetch_add(1, Ordering::SeqCst);
                        Box::pin(async { Ok(()) })
                    })),
            ))
        } else {
            Arc::new(Unimock::new(()))
        };
        Self {
            service: ReportWatchService::new(
                driver,
                file_reports,
                Some(port_reports),
                "/repo".into(),
                "/run/restore-ended".into(),
            )
            .with_skills(skill_reports),
            events: handle.events,
            marker,
            next_open_sets_marker,
            opens,
            checks,
            closes: handle.closes,
            files,
            ports,
            skills,
            skipped: handle.skipped,
            retries: handle.retries,
            retry_results: handle.retry_results,
            open_results,
            watcher,
            logs,
            _subscriber: subscriber,
        }
    }
}

pub(super) fn count(value: &AtomicUsize) -> usize {
    value.load(Ordering::SeqCst)
}

pub(super) async fn settle() {
    for _ in 0..4 {
        tokio::task::yield_now().await;
    }
}

pub(super) async fn advance(milliseconds: u64) {
    tokio::time::advance(Duration::from_millis(milliseconds)).await;
    settle().await;
}
