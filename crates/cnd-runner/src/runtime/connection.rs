//! Connection loop with private service jobs outside ordinary idle accounting.

use tokio::sync::watch;
use tokio::task::JoinSet;

use crate::error::Result;
use crate::link::ports::LinkUpdate;
use crate::relocation::{RepositoryTarget, check_move, requested_move};
use crate::services::tasks::ServiceTasks;
use crate::update::IdleUpdate;

use super::heartbeat::Heartbeat;
use super::{RunExit, RunnerCore};

enum ConnectionEnd {
    Shutdown,
    Disconnected,
    CloseAndRetry,
    Exit(RunExit),
}

impl RunnerCore {
    /// Drive an open link and stop its Ping and private service tasks on exit.
    pub(super) async fn connected(
        &self,
        shutdown: &mut watch::Receiver<bool>,
        jobs: &mut JoinSet<(u64, Result<()>)>,
        round: u64,
        stalls: &mut u32,
    ) -> Option<RunExit> {
        let mut services = ServiceTasks::default();
        let mut heartbeat = Heartbeat::new(self.clock.as_ref(), self.link.clone());
        let end = self
            .connected_inner(shutdown, jobs, round, stalls, &mut services, &mut heartbeat)
            .await;
        heartbeat.stop().await;
        services.close().await;
        match end {
            ConnectionEnd::Shutdown | ConnectionEnd::Disconnected => None,
            ConnectionEnd::CloseAndRetry => {
                let _ = self.link.close().await;
                None
            }
            ConnectionEnd::Exit(exit) => Some(exit),
        }
    }

    async fn connected_inner(
        &self,
        shutdown: &mut watch::Receiver<bool>,
        jobs: &mut JoinSet<(u64, Result<()>)>,
        round: u64,
        stalls: &mut u32,
        services: &mut ServiceTasks,
        heartbeat: &mut Heartbeat<'_>,
    ) -> ConnectionEnd {
        let mut step = self.link.step();
        let mut welcome = self.clock.welcome_limit(*stalls);
        let mut waiting_for_welcome = true;
        let mut check = self.clock.update_delay();
        let mut idle = IdleUpdate::default();
        let mut welcomed = false;
        let mut relocation: Option<RepositoryTarget> = None;
        loop {
            if let Some(target) = relocation.take() {
                match self.handler.working().await {
                    Ok(false) => return ConnectionEnd::Exit(RunExit::Relocate(target)),
                    Ok(true) => relocation = Some(target),
                    Err(_) => {
                        tracing::warn!("The runner could not check its turns before a move.");
                        relocation = Some(target);
                    }
                }
            }
            tokio::select! {
                biased;
                _ = async { let _ = shutdown.wait_for(|stopped| *stopped).await; } => return ConnectionEnd::Shutdown,
                finished = jobs.join_next(), if !jobs.is_empty() => {
                    match finished {
                        Some(Ok((job_round, Err(_)))) => {
                            tracing::warn!("The runner command could not finish.");
                            if job_round == round {
                                break;
                            }
                        },
                        Some(Err(_)) => tracing::warn!("The runner command task could not finish."),
                        _ => {},
                    }
                },
                update = &mut step => {
                    heartbeat.reset_silence();
                    match update {
                        Ok(LinkUpdate::Connected) => {
                            if let Some(log) = &self.startup_log { log.welcomed(); }
                            *stalls = 0;
                            waiting_for_welcome = false;
                            welcomed = true;
                            if let Some(source) = &self.services
                                && let Some(connection) = self.link.service_connection().await {
                                services.connect(source.clone(), self.link.clone(), connection, self.clock.clone());
                            }
                            let connected = self.handler.connected();
                            jobs.spawn(async move { (round, connected.await) });
                        },
                        Ok(LinkUpdate::Command(command)) => {
                            idle.reset();
                            if let Some(request) = requested_move(&command) {
                                let target = tokio::select! {
                                    biased;
                                    _ = async { let _ = shutdown.wait_for(|stopped| *stopped).await; } => return ConnectionEnd::Shutdown,
                                    target = check_move(self.folders.as_ref(), self.link.as_ref(), request) => target,
                                    _ = heartbeat.wait_for_silence(true) => break,
                                };
                                relocation = target.or(relocation);
                            } else if self.handler.command(*command).is_err() { tracing::warn!("The runner command could not finish."); }
                        },
                        Ok(LinkUpdate::Progress) => {},
                        Ok(LinkUpdate::ServiceCommand { connection, command }) => services.command(connection, command),
                        Ok(LinkUpdate::Disconnected) | Err(_) => return ConnectionEnd::Disconnected,
                    }
                    step = self.link.step();
                },
                _ = heartbeat.wait_for_silence(false) => break,
                _ = &mut welcome, if waiting_for_welcome => {
                    if !self.link.welcome_received() {
                        *stalls = stalls.saturating_add(1);
                        tracing::warn!("The runner received no welcome in time.");
                        break;
                    }
                    waiting_for_welcome = false;
                },
                _ = &mut check => {
                    check = self.clock.update_delay();
                    if !welcomed || !jobs.is_empty() {
                        idle.reset();
                        continue;
                    }
                    match self.check_update(&mut idle).await {
                        Ok(true) => return ConnectionEnd::Exit(RunExit::Swap),
                        Ok(false) => {},
                        Err(error) => {
                            idle.reset();
                            tracing::warn!(%error, "The runner could not check its idle update.");
                        }
                    }
                },
                _ = self.clock.move_delay(), if relocation.is_some() => {},
                _ = services.finished(), if services.pending() => {},
            }
        }
        ConnectionEnd::CloseAndRetry
    }

    async fn check_update(&self, idle: &mut IdleUpdate) -> Result<bool> {
        let busy = self.handler.busy().await?;
        let now = self.clock.monotonic();
        let release = self.releases.status()?;
        Ok(idle.observe(now, busy, release))
    }
}
