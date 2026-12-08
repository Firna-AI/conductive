//! Virtual-clock tests for watcher failure recovery and timed scans.

#![allow(clippy::unwrap_used)]

use std::sync::atomic::Ordering;

use crate::error::Error;
use crate::watcher::service::ReportWatches;

use super::fake_watch::watch_handle;
use super::logs::Line;
use super::support::{Fixture, advance, count, settle};

#[tokio::test(start_paused = true)]
async fn failed_start_retries_and_scans_until_the_watch_opens() {
    let h = Fixture::new(true, true);
    h.open_results.lock().unwrap().extend([
        Err(Error::Disconnected),
        Err(Error::Disconnected),
        Ok(h.watcher.clone()),
    ]);
    let started = h.service.start().await;
    assert!(matches!(started, Ok(())), "{started:?}");
    settle().await;
    assert_eq!(count(&h.opens), 1);
    assert_eq!(count(&h.files), 0);

    advance(29_999).await;
    assert_eq!(count(&h.opens), 1);
    assert_eq!(count(&h.files), 0);
    advance(1).await;
    assert_eq!(count(&h.opens), 2);
    assert_eq!(count(&h.files), 1);
    advance(30_000).await;
    assert_eq!(count(&h.opens), 3);
    assert_eq!(count(&h.files), 2);
    advance(30_000).await;
    assert_eq!(count(&h.opens), 3);
    assert_eq!(count(&h.files), 2);

    h.events.send(Ok(())).unwrap();
    settle().await;
    advance(100).await;
    assert_eq!(count(&h.files), 3);
    h.service.close().await;
    assert_eq!(
        h.logs.lines(),
        [Line::unavailable(&Error::Disconnected), Line::works_again()]
    );
}

#[tokio::test(start_paused = true)]
async fn changed_error_closes_scans_and_retries_the_watch() {
    let h = Fixture::new(true, true);
    h.open_results.lock().unwrap().extend([
        Ok(h.watcher.clone()),
        Err(Error::Disconnected),
        Ok(h.watcher.clone()),
    ]);
    h.service.start().await.unwrap();
    h.events.send(Err(Error::Disconnected)).unwrap();
    settle().await;
    assert_eq!(count(&h.closes), 1);
    assert_eq!(count(&h.files), 1);

    advance(30_000).await;
    assert_eq!(count(&h.opens), 2);
    assert_eq!(count(&h.files), 2);
    advance(30_000).await;
    assert_eq!(count(&h.opens), 3);
    assert_eq!(count(&h.files), 3);
    advance(30_000).await;
    assert_eq!(count(&h.opens), 3);
    assert_eq!(count(&h.files), 3);
    h.service.close().await;
}

#[tokio::test(start_paused = true)]
async fn failed_restore_reopen_keeps_the_restore_scan_and_enters_fallback() {
    let h = Fixture::new(false, true);
    h.open_results.lock().unwrap().extend([
        Ok(h.watcher.clone()),
        Err(Error::Disconnected),
        Err(Error::Disconnected),
        Ok(h.watcher.clone()),
    ]);
    h.service.start().await.unwrap();
    settle().await;
    h.marker.store(true, Ordering::SeqCst);
    advance(1_000).await;
    assert_eq!(count(&h.opens), 2);
    assert_eq!(count(&h.files), 1);

    advance(29_999).await;
    assert_eq!(count(&h.opens), 2);
    advance(1).await;
    assert_eq!(count(&h.opens), 3);
    assert_eq!(count(&h.files), 2);
    advance(30_000).await;
    assert_eq!(count(&h.opens), 4);
    assert_eq!(count(&h.files), 3);
    h.service.close().await;
}

/// A failed open and a failed watch each log one warning with the error, and the open that
/// ends each outage logs one info line. The restore reopen of a working watch logs nothing.
#[tokio::test(start_paused = true)]
async fn watch_errors_before_the_restore_marker_log_each_outage_and_keep_the_restore_reopen() {
    let h = Fixture::new(false, true);
    h.open_results
        .lock()
        .unwrap()
        .push_back(Err(Error::Disconnected));
    let started = h.service.start().await;
    assert!(matches!(started, Ok(())), "{started:?}");
    settle().await;
    advance(30_000).await;
    assert_eq!((count(&h.opens), count(&h.files)), (2, 1));
    h.events.send(Err(Error::Disconnected)).unwrap();
    settle().await;
    assert_eq!((count(&h.closes), count(&h.files)), (1, 2));
    advance(30_000).await;
    assert_eq!((count(&h.opens), count(&h.files)), (3, 3));

    h.marker.store(true, Ordering::SeqCst);
    advance(1_000).await;
    assert_eq!(
        (count(&h.opens), count(&h.files), count(&h.closes)),
        (4, 4, 2)
    );
    advance(30_000).await;
    assert_eq!((count(&h.opens), count(&h.files)), (4, 4));
    h.service.close().await;
    assert_eq!(
        h.logs.lines(),
        [
            Line::unavailable(&Error::Disconnected),
            Line::works_again(),
            Line::unavailable(&Error::Disconnected),
            Line::works_again(),
        ]
    );
}

#[tokio::test(start_paused = true)]
async fn retry_error_closes_scans_and_enters_fallback() {
    let h = Fixture::new(true, true);
    let recovered = watch_handle();
    h.skipped.store(true, Ordering::SeqCst);
    h.retry_results
        .lock()
        .unwrap()
        .push_back(Err(Error::Disconnected));
    h.open_results
        .lock()
        .unwrap()
        .extend([Ok(h.watcher.clone()), Ok(recovered.watch.clone())]);
    h.service.start().await.unwrap();
    settle().await;
    advance(30_000).await;
    assert_eq!(count(&h.retries), 1);
    assert_eq!(count(&h.closes), 1);
    assert_eq!(count(&h.files), 1);

    advance(30_000).await;
    assert_eq!(count(&h.opens), 2);
    assert_eq!(count(&h.files), 2);
    settle().await;
    h.service.close().await;
}
