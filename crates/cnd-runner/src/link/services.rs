//! Private sends cannot escape the generation that accepted their request.

use cnd_runner_interface::runner_handshake::RunnerToWorkspace;
use cnd_runner_interface::services::transport::RunnerServiceMessage;

use crate::error::Result;

use super::connection::SavedRunnerLink;
use super::ports::ServiceConnection;

impl SavedRunnerLink {
    /// Capture the generation that negotiated service support.
    pub(super) async fn accepted_services(&self) -> Option<ServiceConnection> {
        let active = self.connection.lock().await;
        (active.welcomed && active.services).then_some(ServiceConnection {
            generation: active.generation,
        })
    }

    /// Send a private reply only on the connection that accepted the request.
    pub(super) async fn send_service(
        &self,
        connection: ServiceConnection,
        message: RunnerServiceMessage,
    ) -> Result<bool> {
        let _write = self.status.begin_write();
        let current = {
            let active = self.connection.lock().await;
            if active.generation != connection.generation || !active.welcomed || !active.services {
                return Ok(false);
            }
            active.socket.clone()
        };
        let Some(active) = current else {
            return Ok(false);
        };
        Ok(self
            .write(
                &active,
                active
                    .socket
                    .send(&RunnerToWorkspace::RunnerServiceMessage(message)),
            )
            .await
            .is_ok())
    }
}
