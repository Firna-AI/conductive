//! Ordered workspace input and stale connection suppression.

use cnd_runner_interface::runner_handshake::{
    RunnerConfirm, RunnerEventEnvelope, RunnerResend, RunnerToWorkspace, RunnerWelcome,
    WorkspaceToRunner,
};

use crate::error::{Error, Result};
use crate::socket::Inbound;

use super::connection::SavedRunnerLink;
use super::ports::{LinkUpdate, ServiceConnection};

impl SavedRunnerLink {
    /// Process one frame in order while its connection is active.
    pub(super) async fn next_message(&self) -> Result<LinkUpdate> {
        let _message = self.messages.lock().await;
        let Some(active) = self.connection.lock().await.socket.clone() else {
            return Ok(LinkUpdate::Disconnected);
        };
        let Some(inbound) = active.receive().await else {
            return Ok(LinkUpdate::Disconnected);
        };
        let _processing = matches!(&inbound, Ok(Some(_))).then(|| self.status.begin_processing());
        let result = match inbound {
            Ok(Some(Inbound::Message(message))) => self.receive(message, active.generation).await,
            Ok(Some(Inbound::Heartbeat)) => Ok(LinkUpdate::Progress),
            Ok(None) => {
                self.disconnect(active.generation).await;
                Ok(LinkUpdate::Disconnected)
            }
            Err(error) => Err(error),
        };
        if result.is_err() {
            self.disconnect(active.generation).await;
        }
        result
    }

    /// Replay committed events from the workspace cursor.
    pub(super) async fn resend(&self, from: u64) {
        for envelope in self.store.snapshot().await.outbox {
            let RunnerEventEnvelope::Event { event_number, .. } = &envelope;
            if *event_number >= from {
                self.send(RunnerToWorkspace::RunnerEventEnvelope(envelope))
                    .await;
            }
        }
    }

    async fn receive(&self, message: WorkspaceToRunner, generation: u64) -> Result<LinkUpdate> {
        let welcomed = {
            let active = self.connection.lock().await;
            if active.generation != generation {
                return Ok(LinkUpdate::Progress);
            }
            active.welcomed
        };
        let stream = self.store.snapshot().await.stream_id;
        match message {
            WorkspaceToRunner::RunnerWelcome(RunnerWelcome::Welcome {
                stream_id,
                confirmed_through,
                complete_tool_details,
                services,
                ..
            }) => {
                {
                    let active = self.connection.lock().await;
                    if active.generation != generation {
                        return Ok(LinkUpdate::Progress);
                    }
                    if active.welcomed || stream_id != stream {
                        return Err(Error::InvalidWelcome);
                    }
                    self.status.set_welcome_received(true);
                }
                self.store.confirm(confirmed_through).await?;
                {
                    let mut active = self.connection.lock().await;
                    if active.generation != generation {
                        return Ok(LinkUpdate::Progress);
                    }
                    active.welcomed = true;
                    active.complete_tool_details = complete_tool_details == Some(true);
                    active.services = self.services_offered && services == Some(true);
                }
                self.resend(confirmed_through + 1).await;
                Ok(LinkUpdate::Connected)
            }
            WorkspaceToRunner::RunnerConfirm(RunnerConfirm::Confirm {
                stream_id,
                through_event_number,
            }) => {
                if welcomed && stream_id == stream {
                    self.store.confirm(through_event_number).await?;
                }
                Ok(LinkUpdate::Progress)
            }
            WorkspaceToRunner::RunnerResend(RunnerResend::Resend {
                stream_id,
                from_event_number,
            }) => {
                if welcomed && stream_id == stream {
                    self.resend(from_event_number).await;
                }
                Ok(LinkUpdate::Progress)
            }
            WorkspaceToRunner::RunnerCommand(command) if welcomed => {
                Ok(LinkUpdate::Command(command))
            }
            WorkspaceToRunner::RunnerServiceCommand(command) if welcomed => {
                let active = self.connection.lock().await;
                if active.generation != generation || !active.services {
                    return Ok(LinkUpdate::Progress);
                }
                Ok(LinkUpdate::ServiceCommand {
                    connection: ServiceConnection { generation },
                    command,
                })
            }
            _ => Ok(LinkUpdate::Progress),
        }
    }
}
