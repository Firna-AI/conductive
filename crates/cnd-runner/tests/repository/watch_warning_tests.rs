//! Native inotify tests for the folder warnings that the watches of one driver share.

#![allow(clippy::unwrap_used)]

use std::fs::DirBuilder;
use std::os::unix::fs::DirBuilderExt;
use std::path::Path;
use std::sync::Arc;

use cnd_runner::watcher::boundary::WatchDriver;
use cnd_runner::watcher::linux::LinuxWatchDriver;
use tracing::subscriber::set_default;

use super::watch_support::{UnreadableFolder, WarningLog};

/// Open a watch and drop it, as each try of a failed watch does.
async fn open_and_drop(driver: &LinuxWatchDriver, root: &Path) {
    let opened = driver.open(root.to_owned()).await.map(|_| ());
    assert!(matches!(opened, Ok(())), "{opened:?}");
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
