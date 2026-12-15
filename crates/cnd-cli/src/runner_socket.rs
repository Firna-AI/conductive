//! Serve the local socket of this process image for `conductive runner memory-resume`.

use std::path::PathBuf;
use std::sync::Arc;

use cnd_cli::runner_reload::messages::RUNNER_SOCKET;
use cnd_cli::runner_reload::server::{RunnerAnswers, UnixRunnerSocket};
use cnd_cli::runner_reload::stop::RunnerStop;
use cnd_runner::startup_log::ProcessStartupLog;
use tokio::sync::watch;
use tokio::task::JoinHandle;
use uuid::Uuid;

/// Bind before the first round. Without the socket, a memory resume restarts the runner service.
pub(crate) async fn spawn(
    startup: Arc<ProcessStartupLog>,
    stop: Arc<RunnerStop>,
    relaunch: bool,
    shutdown: watch::Receiver<bool>,
) -> Option<JoinHandle<()>> {
    let answers = RunnerAnswers {
        image: Uuid::new_v4().to_string(),
        startup,
        stop,
        relaunch,
    };
    match UnixRunnerSocket::bind(PathBuf::from(RUNNER_SOCKET), answers).await {
        Ok(socket) => Some(tokio::spawn(async move {
            if socket.serve(shutdown).await.is_err() {
                tracing::warn!("The local runner controls stopped.");
            }
        })),
        Err(_) => {
            tracing::warn!("The local runner controls could not start.");
            None
        }
    }
}
