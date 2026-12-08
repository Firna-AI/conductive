//! The process startup log, which also tells the local socket about the first welcome.

use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;

use cnd_runner::startup_log::StartupLog;

/// Pass each startup milestone on, and remember the first welcome of this process image.
pub struct WelcomeLog {
    inner: Arc<dyn StartupLog>,
    welcomed: AtomicBool,
}

impl WelcomeLog {
    /// Wrap the startup log of this process image.
    pub fn new(inner: Arc<dyn StartupLog>) -> Self {
        Self {
            inner,
            welcomed: AtomicBool::new(false),
        }
    }

    /// True after the first welcome of this process image.
    pub fn has_welcomed(&self) -> bool {
        self.welcomed.load(Ordering::Acquire)
    }
}

impl StartupLog for WelcomeLog {
    fn connected(&self) {
        self.inner.connected();
    }

    fn welcomed(&self) {
        self.welcomed.store(true, Ordering::Release);
        self.inner.welcomed();
    }

    fn scanned(&self, duration: Duration, file_count: usize) {
        self.inner.scanned(duration, file_count);
    }

    fn ready(&self) {
        self.inner.ready();
    }
}
