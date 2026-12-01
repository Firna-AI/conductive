//! Link state that connection timers can read without taking a mutex.

use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};

/// Welcome and pending writes for the link's connection timers.
#[derive(Default)]
pub(super) struct LinkStatus {
    welcomed: AtomicBool,
    writes: AtomicUsize,
}

impl LinkStatus {
    /// Publish welcome state while the caller holds the connection mutex.
    pub(super) fn set_welcomed(&self, welcomed: bool) {
        self.welcomed.store(welcomed, Ordering::Relaxed);
    }

    /// Read whether the current connection accepted welcome.
    pub(super) fn welcomed(&self) -> bool {
        self.welcomed.load(Ordering::Relaxed)
    }

    /// Read whether a write is in progress or waiting.
    pub(super) fn sending(&self) -> bool {
        self.writes.load(Ordering::Relaxed) != 0
    }

    /// Count a write before it can wait for a lock.
    pub(super) fn begin_write(&self) -> PendingWrite<'_> {
        self.writes.fetch_add(1, Ordering::Relaxed);
        PendingWrite(&self.writes)
    }
}

/// Keep a write counted until it completes or is canceled.
pub(super) struct PendingWrite<'a>(&'a AtomicUsize);

impl Drop for PendingWrite<'_> {
    fn drop(&mut self) {
        self.0.fetch_sub(1, Ordering::Relaxed);
    }
}
