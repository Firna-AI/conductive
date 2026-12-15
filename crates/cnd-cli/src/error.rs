//! Errors returned by the command boundary.

use std::result;

use cnd_cli::runner_reload::error;
use internal_error::InternalError;
use thiserror::Error;

use crate::command::Command;
use crate::disk_command::DiskError;

/// A failure to execute a Conductive command.
#[derive(Debug, Error, internal_error::ErrorContract)]
pub(crate) enum Error {
    /// The disk hold command failed.
    #[error("{0}")]
    Disk(#[source] DiskError),
    /// The running runner did not read its settings again after a memory resume.
    #[error("{0}")]
    MemoryResume(#[from] error::Error),
    /// The unit helper preserved an unsuccessful child result in runtime storage.
    #[error("[cnd-cli/services] the service command ended unsuccessfully")]
    ServiceExit,
    /// The selected command has no implementation yet.
    #[error("[cnd-cli/command] {command} is not available yet")]
    NotAvailable {
        /// The unavailable command family.
        command: Command,
    },
    /// An unexpected internal failure.
    #[error("[cnd-cli/command] internal: {0:?}")]
    Internal(#[from] InternalError),
}

/// Result of executing a command.
pub(crate) type Result<T> = result::Result<T, Error>;
