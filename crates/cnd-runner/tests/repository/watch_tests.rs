//! Native watches cover repository changes, restore, and unreadable folders.

#![allow(clippy::unwrap_used, clippy::expect_used, clippy::panic)]

use std::io;
use std::path::PathBuf;
use std::process::Command;
use std::sync::Arc;
use std::time::Duration;

use async_trait::async_trait;
use cnd_runner::emitter::EventEmitter;
use cnd_runner::error::{Error, Result};
use cnd_runner::reports::files::{FileReporter, FileReports};
use cnd_runner::reports::prepare::UnfilteredReports;
use cnd_runner::state::records::FileRevisions;
use cnd_runner::watcher::boundary::{RepositoryWatch, WatchDriver};
use cnd_runner::watcher::linux::LinuxWatchDriver;
use cnd_runner::watcher::service::{ReportWatchService, ReportWatches};
use cnd_runner_interface::file_changes::ChangeKind;
use cnd_runner_interface::file_tree::RunnerFileEvent;
use cnd_runner_interface::runner::RunnerEvent;
use rustix::io::Errno;
use tokio::sync::mpsc;
use tracing::subscriber::set_default;

use super::support::Fixture;
use super::watch_support::{UnreadableFolder, WarningLog};

struct Events(mpsc::UnboundedSender<RunnerEvent>);
#[async_trait]
impl EventEmitter for Events {
    async fn emit(&self, events: Vec<RunnerEvent>, _: Option<String>) -> Result<()> {
        for event in events {
            self.0.send(event).unwrap();
        }
        Ok(())
    }
}

struct TrackingDriver(mpsc::UnboundedSender<PathBuf>);
#[async_trait]
impl WatchDriver for TrackingDriver {
    async fn open(&self, root: PathBuf) -> Result<Arc<dyn RepositoryWatch>> {
        let watcher = LinuxWatchDriver.open(root.clone()).await?;
        self.0.send(root).unwrap();
        Ok(watcher)
    }
    async fn exists(&self, marker: PathBuf) -> bool {
        LinuxWatchDriver.exists(marker).await
    }
    async fn delay(&self, duration: Duration) {
        LinuxWatchDriver.delay(duration).await;
    }
}

async fn changed(events: &mut mpsc::UnboundedReceiver<RunnerEvent>, path: &str, kind: ChangeKind) {
    tokio::time::timeout(Duration::from_secs(30), async {
        while let Some(event) = events.recv().await {
            if let RunnerEvent::RunnerFileEvent(RunnerFileEvent::ChangesUpdated { changes }) = event
                && changes
                    .changes_response
                    .files
                    .iter()
                    .any(|file| file.changed_file.path == path && file.changed_file.change == kind)
            {
                return;
            }
        }
        panic!("report channel closed");
    })
    .await
    .expect("watch report hang guard");
}

#[tokio::test]
async fn watches_new_directory_and_index_and_reopens_the_live_repository_after_restore() {
    let h = Fixture::new().await;
    let (send, mut events) = mpsc::unbounded_channel();
    let files: Arc<dyn FileReports> = Arc::new(FileReporter::new(
        h.repository.clone(),
        "main".into(),
        Arc::new(Events(send)),
        Arc::new(UnfilteredReports),
        FileRevisions::default(),
    ));
    files.refresh(true, None, None).await.unwrap();
    let (opened, mut roots) = mpsc::unbounded_channel();
    let marker = h.root.parent().unwrap().join("runtime/restore-ended");
    let watches: Arc<dyn ReportWatches> = Arc::new(ReportWatchService::new(
        Arc::new(TrackingDriver(opened)),
        files.clone(),
        None,
        h.root.clone(),
        marker.clone(),
    ));
    watches.start().await.unwrap();
    assert_eq!(roots.recv().await.unwrap(), h.root);
    h.write("created/deep/new.txt", b"new\n");
    changed(&mut events, "created/deep/new.txt", ChangeKind::Untracked).await;
    h.git(&["add", "created/deep/new.txt"]);
    changed(&mut events, "created/deep/new.txt", ChangeKind::Added).await;
    let retired = h.root.parent().unwrap().join("retired");
    std::fs::rename(&h.root, &retired).unwrap();
    assert!(
        Command::new("git")
            .args(["clone", "--no-hardlinks"])
            .arg(&retired)
            .arg(&h.root)
            .output()
            .unwrap()
            .status
            .success()
    );
    std::fs::create_dir_all(marker.parent().unwrap()).unwrap();
    std::fs::write(&marker, "").unwrap();
    assert_eq!(
        tokio::time::timeout(Duration::from_secs(30), roots.recv())
            .await
            .unwrap()
            .unwrap(),
        h.root
    );
    h.write("after-restore.txt", b"restored\n");
    changed(&mut events, "after-restore.txt", ChangeKind::Untracked).await;
    watches.close().await;
    assert!(roots.try_recv().is_err());
}

/// Wait for one native event with a hang guard.
async fn watch_change(watch: &dyn RepositoryWatch) -> Result<()> {
    tokio::time::timeout(Duration::from_secs(30), watch.changed())
        .await
        .expect("repository watch hang guard")
}

/// Both startup and restore open a watch on the existing tree.
#[tokio::test(flavor = "current_thread")]
async fn opens_watch_and_reports_changes_beside_an_unreadable_folder() {
    let root = tempfile::tempdir().unwrap();
    let readable = root.path().join("open");
    std::fs::create_dir(&readable).unwrap();
    let Some(unreadable) = UnreadableFolder::create(root.path().join("unreadable")) else {
        return;
    };

    let warnings = WarningLog::default();
    let watch = {
        let _subscriber = set_default(warnings.clone());
        LinuxWatchDriver.open(root.path().to_owned()).await
    };
    let opened = watch.as_ref().map(|_| ());
    assert!(matches!(opened, Ok(())), "{opened:?}");
    warnings.assert_one_for(unreadable.path());
    let watch = watch.unwrap();

    std::fs::write(readable.join("file.txt"), b"change").unwrap();
    let result = watch_change(watch.as_ref()).await;
    assert!(matches!(result, Ok(())), "{result:?}");
}

/// A denied folder leaves later folder events in the same batch available to process.
#[tokio::test(flavor = "current_thread")]
async fn reports_later_changes_after_a_new_unreadable_folder() {
    let root = tempfile::tempdir().unwrap();
    let parent = root.path().join("open");
    std::fs::create_dir(&parent).unwrap();
    let watch = LinuxWatchDriver.open(root.path().to_owned()).await.unwrap();

    let Some(unreadable) = UnreadableFolder::create(parent.join("unreadable")) else {
        return;
    };
    let sibling = parent.join("sibling");
    std::fs::create_dir(&sibling).unwrap();

    let warnings = WarningLog::default();
    let result = {
        let _subscriber = set_default(warnings.clone());
        watch_change(watch.as_ref()).await
    };
    assert!(matches!(result, Ok(())), "{result:?}");
    warnings.assert_one_for(unreadable.path());

    std::fs::write(sibling.join("file.txt"), b"change").unwrap();
    let result = watch_change(watch.as_ref()).await;
    assert!(matches!(result, Ok(())), "{result:?}");
}

/// Watch setup preserves the kernel error when the path is too long.
#[tokio::test]
async fn opening_a_watch_on_an_overlong_path_returns_an_internal_error() {
    let root = tempfile::tempdir().unwrap();
    let path = root.path().join("dir/".repeat(1025));
    let result = LinuxWatchDriver.open(path).await.map(|_| ());
    let raw_os_error = match &result {
        Err(Error::Internal(error)) => error
            .source_ref()
            .downcast_ref::<io::Error>()
            .and_then(io::Error::raw_os_error),
        _ => None,
    };
    assert_eq!(
        raw_os_error,
        Some(Errno::NAMETOOLONG.raw_os_error()),
        "{result:?}"
    );
}
