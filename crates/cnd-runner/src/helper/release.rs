//! Privileged update commands of the pinned runner executable.

use std::path::{Path, PathBuf};
use std::process::Stdio;

use async_trait::async_trait;
use tokio::process::Command;
use tokio::sync::Mutex;

use crate::error::{Error, ErrorResultExt, Result};

use super::boundary::ReleaseRepair;

/// Run one root-only `update` operation of `executable` without a terminal.
///
/// Returns whether the operation succeeded. Standard output is discarded.
pub(super) async fn privileged_update(
    executable: &Path,
    operation: &str,
    diagnostics: Stdio,
) -> Result<bool> {
    let status = Command::new("/usr/bin/sudo")
        .arg("-n")
        .arg("--")
        .arg(executable)
        .args(["update", operation])
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(diagnostics)
        .status()
        .await
        .internal()?;
    Ok(status.success())
}

/// Restores the parts of the running release through `conductive update repair`.
pub struct ReleaseRepairCommand {
    executable: PathBuf,
    repairing: Mutex<()>,
}

impl ReleaseRepairCommand {
    /// Use the executable that the runner pinned when it started.
    pub fn new(executable: PathBuf) -> Self {
        Self {
            executable,
            repairing: Mutex::new(()),
        }
    }
}

#[async_trait]
impl ReleaseRepair for ReleaseRepairCommand {
    /// One repair runs at a time, so a second turn waits and then finds the parts present.
    async fn repair(&self) -> Result<()> {
        let _repairing = self.repairing.lock().await;
        if !privileged_update(&self.executable, "repair", Stdio::inherit()).await? {
            return Err(Error::ReleaseRepair);
        }
        Ok(())
    }
}
