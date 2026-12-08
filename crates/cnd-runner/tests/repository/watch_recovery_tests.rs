//! Native inotify tests for skipped-folder recovery and warning history.

#![allow(clippy::unwrap_used, clippy::expect_used, clippy::panic)]

use std::fs::DirBuilder;
use std::os::unix::fs::DirBuilderExt;
use std::path::Path;
use std::sync::Arc;
use std::time::Duration;

use cnd_runner::error::Result;
use cnd_runner::watcher::boundary::{RepositoryWatch, WatchDriver};
use cnd_runner::watcher::linux::LinuxWatchDriver;
use tokio::time::timeout;
use tracing::subscriber::set_default;

use super::watch_support::{UnreadableFolder, WarningLog, overflow_the_event_queue};

/// Wait for one native event with a hang guard.
async fn watch_change(watch: &dyn RepositoryWatch) -> Result<()> {
    timeout(Duration::from_secs(30), watch.changed())
        .await
        .expect("repository watch hang guard")
}

/// Check that a retry keeps the folder skipped while it stays unreadable,
/// and that a retry after a repair watches it again, with one warning and one info line in all.
fn retry_until_repaired(
    watch: &dyn RepositoryWatch,
    unreadable: &UnreadableFolder,
    warnings: &WarningLog,
) {
    let retried = watch.retry();
    assert!(matches!(retried, Ok(false)), "{retried:?}");
    assert!(watch.skipped());
    warnings.assert_one_for(unreadable.path());
    warnings.assert_recovered(&[]);
    unreadable.set_mode(0o700);
    let retried = watch.retry();
    assert!(matches!(retried, Ok(true)), "{retried:?}");
    assert!(!watch.skipped());
    warnings.assert_one_for(unreadable.path());
    warnings.assert_recovered(&[unreadable.path()]);
}

/// Consume the `ATTRIB` event that the repair queued on the watch of the parent folder,
/// so that only a watch on the repaired folder can end the next wait.
async fn consume_repair_event(watch: &dyn RepositoryWatch) {
    let result = watch_change(watch).await;
    assert!(matches!(result, Ok(())), "{result:?}");
}

/// Check that a write inside the repaired folder reaches the watch.
async fn reports_a_write_inside(watch: &dyn RepositoryWatch, folder: &Path) {
    std::fs::write(folder.join("repaired.txt"), b"repaired").unwrap();
    let result = watch_change(watch).await;
    assert!(matches!(result, Ok(())), "{result:?}");
}

/// Open a watch and drop it, as each try of a failed watch does.
async fn open_and_drop(driver: &LinuxWatchDriver, root: &Path) {
    let opened = driver.open(root.to_owned()).await.map(|_| ());
    assert!(matches!(opened, Ok(())), "{opened:?}");
}

#[tokio::test(flavor = "current_thread")]
async fn recovers_a_folder_skipped_when_the_watch_opens() {
    let root = tempfile::tempdir().unwrap();
    let unreadable = UnreadableFolder::create(root.path().join("unreadable"));
    let warnings = WarningLog::default();
    let _subscriber = set_default(warnings.clone());
    let watch = LinuxWatchDriver::default()
        .open(root.path().to_owned())
        .await
        .unwrap();
    warnings.assert_one_for(unreadable.path());
    retry_until_repaired(watch.as_ref(), &unreadable, &warnings);
    consume_repair_event(watch.as_ref()).await;
    reports_a_write_inside(watch.as_ref(), unreadable.path()).await;
    warnings.assert_one_for(unreadable.path());
}

#[tokio::test(flavor = "current_thread")]
async fn recovers_a_folder_that_becomes_unreadable_after_open() {
    let root = tempfile::tempdir().unwrap();
    let warnings = WarningLog::default();
    let _subscriber = set_default(warnings.clone());
    let watch = LinuxWatchDriver::default()
        .open(root.path().to_owned())
        .await
        .unwrap();
    let unreadable = UnreadableFolder::create(root.path().join("new-unreadable"));
    let result = watch_change(watch.as_ref()).await;
    assert!(matches!(result, Ok(())), "{result:?}");
    warnings.assert_one_for(unreadable.path());
    retry_until_repaired(watch.as_ref(), &unreadable, &warnings);
    consume_repair_event(watch.as_ref()).await;
    reports_a_write_inside(watch.as_ref(), unreadable.path()).await;
    warnings.assert_one_for(unreadable.path());
}

/// The repository folder has no watched parent, so its repair queues no event.
#[tokio::test(flavor = "current_thread")]
async fn recovers_a_repository_root_skipped_when_the_watch_opens() {
    let parent = tempfile::tempdir().unwrap();
    let root = UnreadableFolder::create(parent.path().join("repository"));
    let warnings = WarningLog::default();
    let _subscriber = set_default(warnings.clone());
    let watch = LinuxWatchDriver::default()
        .open(root.path().to_owned())
        .await
        .unwrap();
    warnings.assert_one_for(root.path());
    retry_until_repaired(watch.as_ref(), &root, &warnings);
    reports_a_write_inside(watch.as_ref(), root.path()).await;
    warnings.assert_one_for(root.path());
}

#[tokio::test(flavor = "current_thread")]
async fn shares_folder_warning_history_across_watch_opens() {
    let root = tempfile::tempdir().unwrap();
    let unreadable = UnreadableFolder::create(root.path().join("unreadable"));
    let driver = Arc::new(LinuxWatchDriver::default());
    let warnings = WarningLog::default();
    let (_first, _second) = {
        let _subscriber = set_default(warnings.clone());
        let first = driver.open(root.path().to_owned()).await.unwrap();
        let second = driver.open(root.path().to_owned()).await.unwrap();
        (first, second)
    };
    warnings.assert_one_for(unreadable.path());
}

/// A later watch that reads a warned folder logs its recovery and ends its warning.
/// A later watch that finds the folder gone ends its warning with no line.
/// A new skip after either warns again.
#[tokio::test(flavor = "current_thread")]
async fn warns_again_after_a_later_watch_reads_the_folder_or_finds_it_gone() {
    let root = tempfile::tempdir().unwrap();
    let unreadable = UnreadableFolder::create(root.path().join("unreadable"));
    let folder = unreadable.path();
    let driver = LinuxWatchDriver::default();
    let warnings = WarningLog::default();
    let _subscriber = set_default(warnings.clone());
    open_and_drop(&driver, root.path()).await;
    unreadable.set_mode(0o700);
    open_and_drop(&driver, root.path()).await;
    warnings.assert_recovered(&[folder]);
    unreadable.set_mode(0o000);
    open_and_drop(&driver, root.path()).await;
    std::fs::remove_dir(folder).unwrap();
    open_and_drop(&driver, root.path()).await;
    DirBuilder::new().mode(0o000).create(folder).unwrap();
    open_and_drop(&driver, root.path()).await;
    warnings.assert_for(&[folder, folder, folder]);
    warnings.assert_recovered(&[folder]);
}

/// The walk after lost events keeps a folder that lost access after its watch in the
/// skipped set, so that the walk below it runs again. The folder keeps its old watch,
/// so the walk logs no warning.
#[tokio::test(flavor = "current_thread")]
async fn keeps_a_watched_folder_that_lost_access_skipped_without_a_warning() {
    let root = tempfile::tempdir().unwrap();
    let folder = UnreadableFolder::create(root.path().join("locked"));
    folder.set_mode(0o700);
    let warnings = WarningLog::default();
    let _subscriber = set_default(warnings.clone());
    let watch = LinuxWatchDriver::default()
        .open(root.path().to_owned())
        .await
        .unwrap();
    assert!(!watch.skipped());
    folder.set_mode(0o000);
    overflow_the_event_queue(root.path());
    let result = watch_change(watch.as_ref()).await;
    assert!(matches!(result, Ok(())), "{result:?}");
    assert!(watch.skipped());
    warnings.assert_for(&[]);
    folder.set_mode(0o700);
    let retried = watch.retry();
    assert!(matches!(retried, Ok(true)), "{retried:?}");
    assert!(!watch.skipped());
    warnings.assert_for(&[]);
    warnings.assert_recovered(&[]);
}
