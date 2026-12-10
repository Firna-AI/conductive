//! Failures of a memory resume, with one variant for each exit reason.

use internal_error::InternalError;
use thiserror::Error;

/// The runner did not read its settings again in place.
#[derive(Debug, Error, internal_error::ErrorContract)]
pub enum Error {
    /// No runner answered on the local socket, such as a release without it.
    #[error("[cnd-cli/runner] no running runner answered the memory resume")]
    Unavailable,
    /// The running runner cannot read its settings in place.
    #[error("[cnd-cli/runner] the running runner cannot read its settings in place")]
    Unsupported,
    /// No runner connected again with the new settings in time.
    #[error("[cnd-cli/runner] the runner did not connect again in time")]
    NotConnected,
    /// An unexpected internal failure.
    #[error("[cnd-cli/runner] internal: {0:?}")]
    Internal(#[from] InternalError),
}

/// Result of a memory resume step.
pub type Result<T> = std::result::Result<T, Error>;
