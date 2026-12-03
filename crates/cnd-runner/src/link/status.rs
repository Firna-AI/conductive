//! Link state that connection timers can read without taking a mutex.

use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};

/// Welcome receipt, pending writes, and frame processing for connection timers.
#[derive(Default)]
pub(super) struct LinkStatus {
    welcome_received: AtomicBool,
    writes: AtomicUsize,
    frames: AtomicUsize,
}

impl LinkStatus {
    /// Publish welcome receipt while the caller holds the connection mutex.
    pub(super) fn set_welcome_received(&self, received: bool) {
        self.welcome_received.store(received, Ordering::Relaxed);
    }

    /// Read whether the current connection received its welcome frame.
    pub(super) fn welcome_received(&self) -> bool {
        self.welcome_received.load(Ordering::Relaxed)
    }

    /// Read whether a write is in progress or waiting.
    pub(super) fn sending(&self) -> bool {
        self.writes.load(Ordering::Relaxed) != 0
    }

    /// Count a write before it can wait for a lock.
    pub(super) fn begin_write(&self) -> PendingWork<'_> {
        PendingWork::new(&self.writes)
    }

    /// Read whether a step is processing a received frame.
    pub(super) fn processing(&self) -> bool {
        self.frames.load(Ordering::Relaxed) != 0
    }

    /// Count a received frame until its step ends.
    pub(super) fn begin_processing(&self) -> PendingWork<'_> {
        PendingWork::new(&self.frames)
    }
}

/// Keep work counted until it completes or is canceled.
pub(super) struct PendingWork<'a>(&'a AtomicUsize);

impl<'a> PendingWork<'a> {
    fn new(count: &'a AtomicUsize) -> Self {
        count.fetch_add(1, Ordering::Relaxed);
        Self(count)
    }
}

impl Drop for PendingWork<'_> {
    fn drop(&mut self) {
        self.0.fetch_sub(1, Ordering::Relaxed);
    }
}
