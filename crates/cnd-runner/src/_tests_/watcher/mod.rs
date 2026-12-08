//! Debounce and restore schedules use virtual time and mock host boundaries.

#![allow(clippy::unwrap_used)]

mod fake_watch;
mod fallback_tests;
mod logs;
mod recovery_tests;
mod support;

use std::sync::atomic::Ordering;

use crate::skills::lease::SkillsLease;
use crate::watcher::service::ReportWatches;

use support::{Fixture, advance, count, settle};

#[tokio::test(start_paused = true)]
async fn debounce_resets_and_port_ticks_keep_their_schedule_after_scan_completion() {
    let h = Fixture::new(true, true);
    h.service.start().await.unwrap();
    h.service.start().await.unwrap();
    settle().await;
    h.events.send(Ok(())).unwrap();
    settle().await;
    advance(99).await;
    assert_eq!(count(&h.files), 0);
    assert_eq!(count(&h.skills), 0);
    h.events.send(Ok(())).unwrap();
    settle().await;
    advance(99).await;
    assert_eq!(count(&h.files), 0);
    assert_eq!(count(&h.skills), 0);
    advance(1).await;
    assert_eq!(count(&h.files), 1);
    assert_eq!(count(&h.skills), 1);
    advance(1800).await;
    assert_eq!(count(&h.ports), 0);
    advance(1).await;
    assert_eq!(count(&h.ports), 1);
    advance(500).await;
    advance(1499).await;
    assert_eq!(count(&h.ports), 1);
    advance(1).await;
    assert_eq!(count(&h.ports), 2);
    assert_eq!(count(&h.opens), 1);
    assert_eq!(count(&h.checks), 1);
    h.service.close().await;
    advance(10_000).await;
    assert_eq!(count(&h.ports), 2);
    assert_eq!(count(&h.closes), 1);
}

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

#[tokio::test(start_paused = true)]
async fn shutdown_prevents_marker_repair_and_debounce_and_cannot_restart() {
    let h = Fixture::new(false, false);
    h.service.start().await.unwrap();
    h.events.send(Ok(())).unwrap();
    settle().await;
    advance(99).await;
    h.service.close().await;
    h.marker.store(true, Ordering::SeqCst);
    advance(10_000).await;
    h.service.start().await.unwrap();
    assert_eq!(count(&h.opens), 1);
    assert_eq!(count(&h.files), 0);
    assert_eq!(count(&h.skills), 0);
    assert_eq!(count(&h.ports), 0);
    assert_eq!(count(&h.checks), 1);
    assert_eq!(count(&h.closes), 1);
}

#[tokio::test(start_paused = true)]
async fn each_new_org_skills_copy_rescans_the_skills_until_shutdown() {
    let mut h = Fixture::new(true, true);
    let (copies, changes) = tokio::sync::watch::channel(None);
    h.service = h.service.with_org_skills(changes);
    h.service.start().await.unwrap();
    settle().await;
    assert_eq!(count(&h.skills), 0);
    let released = std::sync::Arc::new(tokio::sync::Notify::new());
    let copy = |name: &str| Some(SkillsLease::new(name.into(), released.clone()));
    copies.send_replace(copy("/skills/one"));
    settle().await;
    assert_eq!(count(&h.skills), 1);
    assert_eq!(count(&h.files), 0);
    copies.send_replace(copy("/skills/two"));
    settle().await;
    assert_eq!(count(&h.skills), 2);
    h.events.send(Ok(())).unwrap();
    settle().await;
    advance(100).await;
    assert_eq!((count(&h.files), count(&h.skills)), (1, 3));
    advance(2000).await;
    assert_eq!((count(&h.ports), count(&h.skills)), (1, 3));
    h.service.close().await;
    copies.send_replace(None);
    settle().await;
    assert_eq!(count(&h.skills), 3);
}
