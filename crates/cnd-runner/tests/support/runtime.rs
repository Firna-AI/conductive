//! Manual polling of the runner while tests advance paused Tokio time.

use std::sync::Arc;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::Duration;

use async_trait::async_trait;
use cnd_runner::clock::Clock;
use cnd_runner::error::{Error, Result};
use cnd_runner::relocation::RepositoryFolders;
use cnd_runner::runtime::{CommandHandler, RunExit, Runner, RunnerCore};
use cnd_runner::update::NoUpdates;
use cnd_runner_interface::runner_commands::RunnerCommand;
use cnd_runner_interface::runner_handshake::RunnerToWorkspace;
use futures_util::future::BoxFuture;
use futures_util::poll;
use tokio::sync::watch;
use tokio::task::yield_now;
use tokio::time::advance;

use super::fixture::{FixedClock, Fixture};
use super::workspace_state::State;

struct Handler(AtomicUsize);

#[async_trait]
impl CommandHandler for Handler {
    fn connected(&self) -> BoxFuture<'static, Result<()>> {
        self.0.fetch_add(1, Ordering::SeqCst);
        Box::pin(async { Ok(()) })
    }

    fn command(&self, _: RunnerCommand) -> Result<()> {
        Err(Error::InvalidCommand)
    }

    async fn busy(&self) -> Result<bool> {
        Ok(false)
    }

    async fn shutdown(&self) -> Result<()> {
        Ok(())
    }
}

/// A runner whose connection loop advances only when the test polls it.
pub(crate) struct Running {
    core: BoxFuture<'static, Result<RunExit>>,
    handler: Arc<Handler>,
    stop: watch::Sender<bool>,
}

impl Running {
    /// Start the runner over the fixture's saved link and store.
    pub(crate) async fn start(h: &Fixture) -> Self {
        Self::start_with_clock(h, Arc::new(FixedClock)).await
    }

    /// Start the runner with the given clock for connection timers and retries.
    pub(crate) async fn start_with_clock(h: &Fixture, clock: Arc<dyn Clock>) -> Self {
        Self::configured(h, clock, None).await
    }

    /// Start the runner with the given repository move checks.
    pub(crate) async fn start_with_folders(h: &Fixture, folders: RepositoryFolders) -> Self {
        Self::configured(h, Arc::new(FixedClock), Some(folders)).await
    }

    async fn configured(
        h: &Fixture,
        clock: Arc<dyn Clock>,
        folders: Option<RepositoryFolders>,
    ) -> Self {
        let (stop, shutdown) = watch::channel(false);
        let handler = Arc::new(Handler(AtomicUsize::new(0)));
        let mut core = RunnerCore::new(
            h.link.clone(),
            h.store.clone(),
            clock,
            handler.clone(),
            Arc::new(NoUpdates),
        );
        if let Some(folders) = folders {
            core = core.with_folders(folders);
        }
        let mut running = Self {
            core: Box::pin(async move { core.run(shutdown).await }),
            handler,
            stop,
        };
        running.poll().await;
        running
    }

    /// Poll the runner once and require that it still runs.
    pub(crate) async fn poll(&mut self) {
        assert!(poll!(&mut self.core).is_pending(), "runner ended early");
    }

    /// Advance the fake clock and poll the runner.
    pub(crate) async fn advance(&mut self, duration: Duration) {
        advance(duration).await;
        self.poll_after_yield().await;
        yield_now().await;
    }

    /// Yield before polling the runner again.
    pub(crate) async fn poll_after_yield(&mut self) {
        yield_now().await;
        self.poll().await;
    }

    /// Count calls to the handler after welcome and replay.
    pub(crate) fn welcomes(&self) -> usize {
        self.handler.0.load(Ordering::SeqCst)
    }

    /// Shut the runner down and check its exit reason.
    pub(crate) async fn stop(self) {
        self.stop.send_replace(true);
        assert_eq!(self.core.await.unwrap(), RunExit::Shutdown);
    }
}

/// Count the hello frames that reached the endpoint.
pub(crate) fn hellos(state: &State) -> usize {
    state
        .received
        .iter()
        .filter(|message| matches!(message, RunnerToWorkspace::RunnerHello(_)))
        .count()
}
