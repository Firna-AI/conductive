//! Identity shared by every runner link of one CLI program start.

use std::sync::Arc;

use cnd_runner::clock::Clock;
use cnd_runner::config::ConnectionRequest;
use cnd_runner::link::connection::SavedRunnerLink;
use cnd_runner::socket::Connector;
use cnd_runner::state::store::EventStore;
use uuid::{Uuid, Version};

/// Owns the identity of one runner program, independent of its saved stream.
pub(crate) struct RunnerStart {
    process_start_id: String,
    file_server: bool,
}

impl RunnerStart {
    /// Make one identity before the program's runner reconstruction loop.
    pub(crate) fn new(file_server: bool) -> Self {
        Self {
            process_start_id: Uuid::new_v4().to_string(),
            file_server,
        }
    }

    /// Keep the ID of the runner start that a memory resume relaunched. An invalid ID keeps the new one.
    pub(crate) fn keeping(mut self, kept: Option<&str>) -> Self {
        let Some(kept) = kept else {
            return self;
        };
        match Uuid::parse_str(kept) {
            Ok(id) if id.get_version() == Some(Version::Random) && id.to_string() == kept => {
                self.process_start_id = kept.to_owned();
            }
            _ => tracing::warn!("The kept process-start ID is invalid. The runner uses a new one."),
        }
        self
    }

    /// The ID that each hello of this runner start carries.
    pub(crate) fn process_start_id(&self) -> &str {
        &self.process_start_id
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

#[cfg(test)]
#[path = "_tests_/runner_start_tests.rs"]
mod runner_start_tests;
