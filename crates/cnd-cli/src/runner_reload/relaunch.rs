//! Run the current launcher in place after a memory resume, with the values of the service start.

use std::ffi::OsString;
use std::path::PathBuf;
use std::sync::Arc;

use crate::runner_update::ports::SwapProcesses;
use crate::update::error::Result;

use super::stop::RunnerStop;

/// The hidden runner option that keeps the ID of the runner start across a memory resume.
pub const PROCESS_START_ID_OPTION: &str = "--process-start-id";

/// Values that systemd gives the runner service. The env file gives every other value.
const SERVICE_VALUES: [&str; 12] = [
    "PATH",
    "HOME",
    "USER",
    "LOGNAME",
    "SHELL",
    "LANG",
    "LANGUAGE",
    "INVOCATION_ID",
    "JOURNAL_STREAM",
    "SYSTEMD_EXEC_PID",
    "MEMORY_PRESSURE_WATCH",
    "MEMORY_PRESSURE_WRITE",
];

/// The in-place start of the launcher after the last round of this process image.
pub struct Relaunch {
    /// In-place execution boundary, shared with the release swap.
    pub processes: Arc<dyn SwapProcesses>,
    /// Launcher through the current link of the installation.
    pub start_script: PathBuf,
    /// ID of this runner start, which the relaunch keeps.
    pub process_start_id: String,
}

impl Relaunch {
    /// Return when no memory resume asked for the launcher. Otherwise only an execution error returns.
    pub fn after_shutdown(
        &self,
        stop: &RunnerStop,
        environment: Vec<(OsString, OsString)>,
    ) -> Result<()> {
        if !stop.relaunch() {
            return Ok(());
        }
        let service: Vec<_> = environment
            .into_iter()
            .filter(|(name, _)| name.to_str().is_some_and(service_value))
            .collect();
        let arguments = [
            OsString::from(PROCESS_START_ID_OPTION),
            OsString::from(&self.process_start_id),
        ];
        tracing::info!("The runner reads its settings again in place.");
        match self
            .processes
            .relaunch(&self.start_script, &service, &arguments)
        {
            Err(error) => Err(error),
            Ok(never) => match never {},
        }
    }
}

fn service_value(name: &str) -> bool {
    SERVICE_VALUES.contains(&name) || name.starts_with("LC_")
}

#[cfg(test)]
#[path = "_tests_/relaunch_tests.rs"]
mod relaunch_tests;
