//! Native inotify tests for the retries of skipped folders.

#![allow(clippy::unwrap_used, clippy::expect_used, clippy::panic)]

use std::fs::{DirBuilder, Permissions};
use std::os::unix::fs::{DirBuilderExt, PermissionsExt};
use std::path::{Path, PathBuf};
use std::time::Duration;

use cnd_runner::watcher::boundary::{RepositoryWatch, WatchDriver};
use cnd_runner::watcher::linux::LinuxWatchDriver;
use tokio::time::timeout;
use tracing::subscriber::set_default;

use super::watch_support::{UnreadableFolder, WarningLog};

/// Wait, with a hang guard, until the watch reads and applies the events that the test queued
/// before this wait, such as the `ATTRIB` event of a repair on the watch of the parent folder.
/// One read takes every queued event, so only a later change can end the next wait.
async fn process_queued_events(watch: &dyn RepositoryWatch) {
    let result = timeout(Duration::from_secs(30), watch.changed())
        .await
        .expect("repository watch hang guard");
    assert!(matches!(result, Ok(())), "{result:?}");
}

/// Create an unreadable folder that holds one subfolder.
fn unreadable_with_subfolder(path: PathBuf) -> UnreadableFolder {
    let folder = UnreadableFolder::create(path);
    folder.set_mode(0o700);
    std::fs::create_dir(folder.path().join("inner")).unwrap();
    folder.set_mode(0o000);
    folder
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

/// Check that a write inside the repaired folder reaches the watch.
async fn reports_a_write_inside(watch: &dyn RepositoryWatch, folder: &Path) {
    std::fs::write(folder.join("repaired.txt"), b"repaired").unwrap();
    process_queued_events(watch).await;
}

/// Change the mode of two files in turn until the event queue of the watch passes its limit.
/// Each change queues one `ATTRIB` event during the call, and two events in a row never
/// have the same name, so the kernel merges none. Events of writes do not count reliably:
/// a child process that another test forks can hold a file open past its close.
fn overflow_the_event_queue(folder: &Path) {
    let limit = std::fs::read_to_string("/proc/sys/fs/inotify/max_queued_events").unwrap();
    let limit = limit.trim().parse::<usize>().unwrap();
    let files = [folder.join("a.txt"), folder.join("b.txt")];
    for file in &files {
        std::fs::write(file, b"event").unwrap();
    }
    for index in 0..=limit {
        std::fs::set_permissions(&files[index % 2], Permissions::from_mode(0o600)).unwrap();
    }
}

/// One retry watches both repaired folders with their subfolders, and forgets the folder that
/// is gone. A folder that is gone, with or without a watch before, gets a new warning when it
/// comes back unreadable, and a retry while only such folders wait brings back nothing.
#[tokio::test(flavor = "current_thread")]
async fn recovers_folders_skipped_when_the_watch_opens_and_forgets_folders_that_are_gone() {
    let root = tempfile::tempdir().unwrap();
    let warnings = WarningLog::default();
    let _subscriber = set_default(warnings.clone());
    let repaired = unreadable_with_subfolder(root.path().join("a-repaired"));
    let denied = unreadable_with_subfolder(root.path().join("b-denied"));
    let gone = UnreadableFolder::create(root.path().join("c-gone"));
    let watch = LinuxWatchDriver::default()
        .open(root.path().to_owned())
        .await
        .unwrap();
    let at_open = [repaired.path(), denied.path(), gone.path()];
    warnings.assert_for_in_any_order(&at_open);
    let retried = watch.retry();
    assert!(matches!(retried, Ok(false)), "{retried:?}");
    assert!(watch.skipped());
    warnings.assert_for_in_any_order(&at_open);
    warnings.assert_recovered(&[]);

    repaired.set_mode(0o700);
    denied.set_mode(0o700);
    std::fs::remove_dir(gone.path()).unwrap();
    let retried = watch.retry();
    assert!(matches!(retried, Ok(true)), "{retried:?}");
    warnings.assert_recovered(&[repaired.path(), denied.path()]);
    assert!(!watch.skipped());
    warnings.assert_for_in_any_order(&at_open);
    process_queued_events(watch.as_ref()).await;
    reports_a_write_inside(watch.as_ref(), repaired.path()).await;
    reports_a_write_inside(watch.as_ref(), &repaired.path().join("inner")).await;

    DirBuilder::new().mode(0o000).create(gone.path()).unwrap();
    process_queued_events(watch.as_ref()).await;
    warnings.assert_for_in_any_order(&[repaired.path(), denied.path(), gone.path(), gone.path()]);
    let watched = denied.path().join("inner");
    std::fs::remove_dir(&watched).unwrap();
    process_queued_events(watch.as_ref()).await;
    let watched = UnreadableFolder::create(watched);
    process_queued_events(watch.as_ref()).await;
    let later = [
        repaired.path(),
        denied.path(),
        gone.path(),
        gone.path(),
        watched.path(),
    ];
    warnings.assert_for_in_any_order(&later);
    let retried = watch.retry();
    assert!(matches!(retried, Ok(false)), "{retried:?}");
    assert!(watch.skipped());
    warnings.assert_for_in_any_order(&later);
    warnings.assert_recovered(&[repaired.path(), denied.path()]);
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
    process_queued_events(watch.as_ref()).await;
    warnings.assert_one_for(unreadable.path());
    retry_until_repaired(watch.as_ref(), &unreadable, &warnings);
    process_queued_events(watch.as_ref()).await;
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
    process_queued_events(watch.as_ref()).await;
    assert!(watch.skipped());
    warnings.assert_for(&[]);
    folder.set_mode(0o700);
    let retried = watch.retry();
    assert!(matches!(retried, Ok(true)), "{retried:?}");
    assert!(!watch.skipped());
    warnings.assert_for(&[]);
    warnings.assert_recovered(&[]);
}
