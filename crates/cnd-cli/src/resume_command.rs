//! Ask the running runner to read its settings again after a memory resume.

use std::path::PathBuf;

use cnd_cli::runner_reload::client::UnixRunnerClient;
use cnd_cli::runner_reload::messages::RUNNER_SOCKET;
use cnd_cli::runner_reload::resume::{RESUME_LIMIT, SystemResumeClock, memory_resume};

use crate::error::Result;

/// Exit 0 only after the runner ended its turns, read the env file again, and connected again.
pub(crate) async fn execute() -> Result<()> {
    let client = UnixRunnerClient {
        path: PathBuf::from(RUNNER_SOCKET),
    };
    let clock = SystemResumeClock::new(RESUME_LIMIT);
    memory_resume(&client, &clock).await?;
    Ok(())
}
