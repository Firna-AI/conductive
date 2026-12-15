//! One stop for the runner process: a signal ends it, and a memory resume runs it again.

use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};

use tokio::sync::watch;

/// Share one shutdown watch between the signal handler and the local runner socket.
pub struct RunnerStop {
    shutdown: watch::Sender<bool>,
    reload: AtomicBool,
    signal: AtomicBool,
}

impl RunnerStop {
    /// Make the stop and the shutdown watch that every part of the runner reads.
    pub fn channel() -> (Arc<Self>, watch::Receiver<bool>) {
        let (shutdown, receiver) = watch::channel(false);
        let stop = Self {
            shutdown,
            reload: AtomicBool::new(false),
            signal: AtomicBool::new(false),
        };
        (Arc::new(stop), receiver)
    }

    /// SIGTERM or SIGINT ends the runner, also during a memory resume.
    pub fn signal(&self) {
        self.signal.store(true, Ordering::Release);
        self.shutdown.send_replace(true);
    }

    /// A memory resume ends the round as a shutdown does, then runs the launcher again.
    pub fn reload(&self) {
        self.reload.store(true, Ordering::Release);
        self.shutdown.send_replace(true);
    }

    /// True when a memory resume asked for the launcher and no signal came.
    pub fn relaunch(&self) -> bool {
        self.reload.load(Ordering::Acquire) && !self.signal.load(Ordering::Acquire)
    }
}
