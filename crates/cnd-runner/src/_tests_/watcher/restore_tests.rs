//! Virtual-clock tests for the restore poll: one reopen and one scan when the marker appears.

#![allow(clippy::unwrap_used)]

use std::sync::atomic::Ordering;

use crate::watcher::service::ReportWatches;

use super::support::{Fixture, advance, count, settle};

#[tokio::test(start_paused = true)]
async fn restore_polls_missing_marker_each_second_and_reopens_and_scans_once() {
    let h = Fixture::new(false, true);
    h.service.start().await.unwrap();
    settle().await;
    advance(999).await;
    assert_eq!(count(&h.checks), 1);
    advance(1).await;
    assert_eq!(count(&h.checks), 2);
    assert_eq!(count(&h.files), 0);
    assert_eq!(count(&h.skills), 0);
    h.marker.store(true, Ordering::SeqCst);
    advance(999).await;
    assert_eq!(count(&h.opens), 1);
    advance(1).await;
    assert_eq!(count(&h.opens), 2);
    assert_eq!(count(&h.files), 1);
    assert_eq!(count(&h.skills), 1);
    assert_eq!(count(&h.closes), 1);
    advance(1000).await;
    assert_eq!(count(&h.checks), 3);
    assert_eq!(count(&h.opens), 2);
    assert_eq!(count(&h.files), 1);
    assert_eq!(count(&h.skills), 1);
    h.service.close().await;
    assert_eq!(count(&h.closes), 2);
}

#[tokio::test(start_paused = true)]
async fn marker_that_appears_during_the_first_open_reopens_and_scans_once_at_the_first_poll() {
    let h = Fixture::new(false, true);
    h.next_open_sets_marker.store(true, Ordering::SeqCst);
    h.service.start().await.unwrap();
    settle().await;
    assert_eq!((count(&h.opens), count(&h.files)), (1, 0));
    advance(999).await;
    assert_eq!(count(&h.opens), 1);
    advance(1).await;
    assert_eq!(
        (count(&h.opens), count(&h.closes), count(&h.files)),
        (2, 1, 1)
    );
    advance(2_000).await;
    assert_eq!(
        (count(&h.opens), count(&h.checks), count(&h.files)),
        (2, 2, 1)
    );
    h.service.close().await;
}
