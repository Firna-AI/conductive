//! Virtual-clock tests for skipped-folder retry scheduling.

#![allow(clippy::unwrap_used)]

use std::sync::atomic::Ordering;

use crate::watcher::service::ReportWatches;

use super::fake_watch::watch_handle;
use super::support::{Fixture, advance, count, settle};

#[tokio::test(start_paused = true)]
async fn skipped_watch_retries_at_thirty_seconds_and_scans_once_when_repaired() {
    let h = Fixture::new(true, true);
    h.skipped.store(true, Ordering::SeqCst);
    h.retry_results
        .lock()
        .unwrap()
        .extend([Ok(false), Ok(true)]);
    h.service.start().await.unwrap();
    settle().await;

    advance(29_999).await;
    assert_eq!(count(&h.retries), 0);
    assert_eq!(count(&h.files), 0);
    advance(1).await;
    assert_eq!(count(&h.retries), 1);
    assert_eq!(count(&h.files), 0);

    advance(30_000).await;
    assert_eq!(count(&h.retries), 2);
    assert_eq!(count(&h.files), 1);
    advance(30_000).await;
    assert_eq!(count(&h.retries), 2);
    h.service.close().await;
}

#[tokio::test(start_paused = true)]
async fn event_batch_arms_the_folder_retry_and_later_batches_keep_its_time() {
    let h = Fixture::new(true, true);
    h.service.start().await.unwrap();
    settle().await;
    h.skipped.store(true, Ordering::SeqCst);
    h.events.send(Ok(())).unwrap();
    settle().await;
    advance(10_000).await;
    h.events.send(Ok(())).unwrap();
    settle().await;
    advance(10_000).await;
    h.events.send(Ok(())).unwrap();
    settle().await;

    advance(9_999).await;
    assert_eq!(count(&h.retries), 0);
    advance(1).await;
    assert_eq!(count(&h.retries), 1);
    h.service.close().await;
}

#[tokio::test(start_paused = true)]
async fn restore_uses_the_new_watch_for_skipped_folder_retry() {
    let h = Fixture::new(false, true);
    let new_watch = watch_handle();
    new_watch.skipped.store(true, Ordering::SeqCst);
    h.open_results
        .lock()
        .unwrap()
        .extend([Ok(h.watcher.clone()), Ok(new_watch.watch.clone())]);
    h.service.start().await.unwrap();
    settle().await;
    h.marker.store(true, Ordering::SeqCst);
    advance(1_000).await;
    assert_eq!(count(&h.files), 1);

    advance(29_999).await;
    assert_eq!(count(&new_watch.retries), 0);
    assert_eq!(count(&h.retries), 0);
    advance(1).await;
    assert_eq!(count(&new_watch.retries), 1);
    assert_eq!(count(&h.retries), 0);
    h.service.close().await;
}
