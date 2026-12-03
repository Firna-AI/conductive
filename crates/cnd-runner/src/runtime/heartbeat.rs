//! Ping and silence timers for one open connection.

use std::sync::Arc;

use futures_util::future::BoxFuture;
use tokio::task::JoinHandle;

use crate::clock::Clock;
use crate::link::ports::RunnerLink;

/// Keep the timers and any pending Ping across link steps.
pub(super) struct Heartbeat<'a> {
    clock: &'a dyn Clock,
    link: Arc<dyn RunnerLink>,
    silence: BoxFuture<'a, ()>,
    ping_delay: BoxFuture<'a, ()>,
    ping: Option<JoinHandle<()>>,
}

impl<'a> Heartbeat<'a> {
    /// Watch for silence and schedule Pings from the start of the connection.
    pub(super) fn new(clock: &'a dyn Clock, link: Arc<dyn RunnerLink>) -> Self {
        Self {
            clock,
            link,
            silence: clock.silence_limit(),
            ping_delay: clock.ping_delay(),
            ping: None,
        }
    }

    /// Start a new silence interval.
    pub(super) fn reset_silence(&mut self) {
        self.silence = self.clock.silence_limit();
    }

    /// Run Pings until silence with no pending work. Local work can defer the silence limit.
    /// Canceling the wait keeps the timers and Ping.
    pub(super) async fn wait_for_silence(&mut self, local_work: bool) {
        loop {
            tokio::select! {
                biased;
                _ = &mut self.silence => {
                    if !(local_work || self.link.sending() || self.link.processing()) {
                        tracing::warn!("The runner connection was silent for too long.");
                        return;
                    }
                    self.reset_silence();
                },
                _ = &mut self.ping_delay => {
                    self.ping_delay = self.clock.ping_delay();
                    if self.ping.as_ref().is_none_or(JoinHandle::is_finished) {
                        let link = self.link.clone();
                        self.ping = Some(tokio::spawn(async move {
                            let _ = link.ping().await;
                        }));
                    }
                },
            }
        }
    }

    /// Abort the Ping task and wait for it to release the link.
    pub(super) async fn stop(&mut self) {
        if let Some(ping) = self.ping.take() {
            ping.abort();
            let _ = ping.await;
        }
    }
}

impl Drop for Heartbeat<'_> {
    fn drop(&mut self) {
        if let Some(ping) = &self.ping {
            ping.abort();
        }
    }
}
