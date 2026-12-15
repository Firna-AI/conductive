//! Identity of one runner start, shared by each runner link and by the relaunch of a memory resume.

use std::path::PathBuf;
use std::sync::Arc;

use cnd_cli::runner_reload::relaunch::Relaunch;
use cnd_cli::runner_update::ports::SwapProcesses;
use cnd_runner::clock::Clock;
use cnd_runner::config::ConnectionRequest;
use cnd_runner::link::connection::SavedRunnerLink;
use cnd_runner::socket::Connector;
use cnd_runner::state::store::EventStore;
use uuid::{Uuid, Version};

use crate::command::RunnerArgs;

/// Owns the identity of one runner start, independent of its saved stream.
pub(crate) struct RunnerStart {
    process_start_id: String,
    file_server: bool,
}

impl RunnerStart {
    /// Make one identity before the program's runner reconstruction loop.
    ///
    /// Keep the valid process-start ID that the relaunch of a memory resume passes. Without an
    /// ID, or with an invalid one, make a new ID.
    pub(crate) fn new(arguments: RunnerArgs, file_server: bool) -> Self {
        let process_start_id = match arguments.process_start_id {
            Some(kept) if is_kept_form(&kept) => kept,
            Some(_) => {
                tracing::warn!("The kept process-start ID is invalid. The runner uses a new one.");
                Uuid::new_v4().to_string()
            }
            None => Uuid::new_v4().to_string(),
        };
        Self {
            process_start_id,
            file_server,
        }
    }

    /// Compose the relaunch of a memory resume, which keeps the ID of this runner start.
    pub(crate) fn relaunch(
        &self,
        processes: Arc<dyn SwapProcesses>,
        start_script: PathBuf,
    ) -> Relaunch {
        Relaunch {
            processes,
            start_script,
            process_start_id: self.process_start_id.clone(),
        }
    }

    /// Compose a link that keeps this program's identity across every reconnect.
    pub(crate) fn link(
        &self,
        workspace_id: String,
        request: ConnectionRequest,
        connector: Arc<dyn Connector>,
        clock: Arc<dyn Clock>,
        store: Arc<dyn EventStore>,
    ) -> SavedRunnerLink {
        SavedRunnerLink::new(
            workspace_id,
            self.process_start_id.clone(),
            request,
            connector,
            clock,
            store,
            self.file_server,
        )
    }
}

/// A kept ID is a random UUID of version 4 in its lowercase text form.
fn is_kept_form(id: &str) -> bool {
    Uuid::parse_str(id)
        .is_ok_and(|uuid| uuid.get_version() == Some(Version::Random) && uuid.to_string() == id)
}

#[cfg(test)]
#[path = "_tests_/runner_start_tests.rs"]
mod runner_start_tests;
