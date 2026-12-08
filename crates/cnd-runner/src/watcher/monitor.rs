//! The repository watch of the report service, with its retries and its timed scans.

use std::future::pending;
use std::path::PathBuf;
use std::sync::Arc;
use std::time::Duration;

use futures_util::future::BoxFuture;
use tokio::sync::watch;
use tokio::task::JoinSet;

use crate::error::{Error, Result};

use super::boundary::{RepositoryWatch, WatchDriver};
use super::reports::{WatchReports, armed, delay};

/// The delay of each folder retry, and of each try of the watch while no watch works.
const RETRY_DELAY: Duration = Duration::from_secs(30);
/// The delay between two checks of the restore marker.
const RESTORE_POLL: Duration = Duration::from_secs(1);
/// The quiet time after a change before a scan.
const DEBOUNCE: Duration = Duration::from_millis(100);

/// The watch of one report service, its retry timer, and its scans.
pub(super) struct Monitor {
    driver: Arc<dyn WatchDriver>,
    reports: WatchReports,
    root: PathBuf,
    marker: PathBuf,
    watcher: Option<Arc<dyn RepositoryWatch>>,
    /// A warning reported the failed watch, and no open worked since.
    failed: bool,
    /// The next retry: of the skipped folders with a watch, or of the watch without one.
    retry: Option<BoxFuture<'static, ()>>,
    scans: JoinSet<Result<()>>,
}

/// Wait for the next change of the watch. The loop does not poll it without a watch.
async fn changed(watcher: Option<Arc<dyn RepositoryWatch>>) -> Result<()> {
    match watcher {
        Some(watcher) => watcher.changed().await,
        None => pending().await,
    }
}

impl Monitor {
    /// Prepare the watch of one repository folder and its restore marker.
    pub(super) fn new(
        driver: Arc<dyn WatchDriver>,
        reports: WatchReports,
        root: PathBuf,
        marker: PathBuf,
    ) -> Self {
        Self {
            driver,
            reports,
            root,
            marker,
            watcher: None,
            failed: false,
            retry: None,
            scans: JoinSet::new(),
        }
    }

    /// Run until stop. A watch error never ends the loop.
    /// The open of the start spawns no scan, because the scan of each connect does that work.
    pub(super) async fn run(
        mut self,
        opened: Result<Arc<dyn RepositoryWatch>>,
        mut restore_pending: bool,
        mut stopped: watch::Receiver<bool>,
    ) {
        self.opened(opened);
        let mut restore_tick = delay(self.driver.clone(), RESTORE_POLL);
        let mut debounce = delay(self.driver.clone(), DEBOUNCE);
        let mut debouncing = false;
        loop {
            let watcher = self.watcher.clone();
            tokio::select! {
                biased;
                _ = async { let _ = stopped.wait_for(|value| *value).await; } => break,
                _ = &mut restore_tick, if restore_pending => {
                    restore_tick = delay(self.driver.clone(), RESTORE_POLL);
                    if self.driver.exists(self.marker.clone()).await {
                        restore_pending = false;
                        self.reopen().await;
                    }
                },
                _ = armed(&mut self.retry), if self.retry.is_some() => self.retry_now().await,
                _ = &mut debounce, if debouncing => {
                    debouncing = false;
                    self.scan();
                },
                changed = changed(watcher), if self.watcher.is_some() => match changed {
                    Ok(()) => {
                        debounce = delay(self.driver.clone(), DEBOUNCE);
                        debouncing = true;
                        self.arm_folder_retry();
                    }
                    Err(error) => self.fail(&error).await,
                },
                finished = self.scans.join_next(), if !self.scans.is_empty() => {
                    if !matches!(finished, Some(Ok(Ok(())))) {
                        tracing::warn!("The file lists could not update.");
                    }
                },
            }
        }
        self.close().await;
        self.scans.shutdown().await;
    }

    /// Use a new watch, or try the watch again later when the open failed.
    fn opened(&mut self, opened: Result<Arc<dyn RepositoryWatch>>) {
        match opened {
            Ok(watcher) => {
                if self.failed {
                    tracing::info!("The repository watcher works again.");
                    self.failed = false;
                }
                self.retry = watcher
                    .skipped()
                    .then(|| delay(self.driver.clone(), RETRY_DELAY));
                self.watcher = Some(watcher);
            }
            Err(error) => {
                self.unavailable(&error);
                self.retry = Some(delay(self.driver.clone(), RETRY_DELAY));
            }
        }
    }

    /// Warn when the watch fails, and not again until an open works.
    fn unavailable(&mut self, error: &Error) {
        if !self.failed {
            tracing::warn!(%error, "The repository watcher is unavailable.");
            self.failed = true;
        }
    }

    /// Close a watch that failed, scan at once for the changes that it did not report,
    /// and try the watch again later.
    async fn fail(&mut self, error: &Error) {
        self.unavailable(error);
        self.close().await;
        self.scan();
        self.retry = Some(delay(self.driver.clone(), RETRY_DELAY));
    }

    /// Watch the live repository folder again after the end of a restore, and scan once.
    async fn reopen(&mut self) {
        self.close().await;
        let opened = self.driver.open(self.root.clone()).await;
        self.opened(opened);
        self.scan();
    }

    /// Without a watch, try the watch and scan, whether the try worked or not.
    /// With a watch, retry its skipped folders, and scan only when one got its watch back.
    async fn retry_now(&mut self) {
        self.retry = None;
        let Some(watcher) = self.watcher.clone() else {
            let opened = self.driver.open(self.root.clone()).await;
            self.opened(opened);
            self.scan();
            return;
        };
        match watcher.retry() {
            Ok(recovered) => {
                if recovered {
                    self.scan();
                }
                self.arm_folder_retry();
            }
            Err(error) => self.fail(&error).await,
        }
    }

    /// Arm the folder retry when a folder waits and no retry is armed.
    /// An armed retry keeps its time, so that frequent changes cannot delay it.
    fn arm_folder_retry(&mut self) {
        let skipped = matches!(&self.watcher, Some(watcher) if watcher.skipped());
        if skipped && self.retry.is_none() {
            self.retry = Some(delay(self.driver.clone(), RETRY_DELAY));
        }
    }

    /// Start one scan of the file lists, and of the skill lists when the service has them.
    fn scan(&mut self) {
        self.scans.spawn(self.reports.refresh());
    }

    /// Close the watch, so that its inotify watches go back to the shared limit.
    async fn close(&mut self) {
        if let Some(watcher) = self.watcher.take() {
            watcher.close().await;
        }
    }
}
