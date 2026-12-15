//! Native watch setup error tests.

#![allow(clippy::unwrap_used, clippy::expect_used, clippy::panic)]

use std::io;

use cnd_runner::error::Error;
use cnd_runner::watcher::boundary::WatchDriver;
use cnd_runner::watcher::linux::LinuxWatchDriver;
use rustix::io::Errno;

/// Watch setup preserves the kernel error when the path is too long.
#[tokio::test]
async fn opening_a_watch_on_an_overlong_path_returns_an_internal_error() {
    let root = tempfile::tempdir().unwrap();
    let path = root.path().join("dir/".repeat(1025));
    let result = LinuxWatchDriver::default().open(path).await.map(|_| ());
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
