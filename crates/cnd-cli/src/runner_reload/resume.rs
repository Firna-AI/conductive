//! Ask the running runner to read its settings again, then wait for its next process image.

use std::time::Duration;

use async_trait::async_trait;
use tokio::time::Instant;

use super::client::RunnerClient;
use super::error::{Error, Result};
use super::messages::{RunnerReply, RunnerRequest};

/// The wait of a memory resume, under the Worker's limit of 60 seconds for the command.
pub const RESUME_LIMIT: Duration = Duration::from_secs(50);

/// The pause between two status checks.
const STATUS_PAUSE: Duration = Duration::from_millis(250);

/// The time of one memory resume.
#[cfg_attr(test, unimock::unimock(api = ResumeClockMock))]
#[async_trait]
pub trait ResumeClock: Send + Sync {
    /// Wait before the next status check.
    async fn pause(&self);
    /// True when the time of the memory resume has run out.
    fn expired(&self) -> bool;
}

/// Tokio time with one deadline from the start of the command.
pub struct SystemResumeClock {
    deadline: Instant,
}

impl SystemResumeClock {
    /// Start the time of one memory resume.
    pub fn new(limit: Duration) -> Self {
        Self {
            deadline: Instant::now() + limit,
        }
    }
}

#[async_trait]
impl ResumeClock for SystemResumeClock {
    async fn pause(&self) {
        tokio::time::sleep(STATUS_PAUSE).await;
    }

    fn expired(&self) -> bool {
        Instant::now() >= self.deadline
    }
}

/// Succeed only when a process image other than the one that accepted reports its first welcome.
pub async fn memory_resume(client: &dyn RunnerClient, clock: &dyn ResumeClock) -> Result<()> {
    let accepted = match client.call(RunnerRequest::MemoryResume).await {
        Ok(RunnerReply::Accepted { image }) => image,
        Ok(_) => return Err(Error::Unsupported),
        Err(error) => {
            tracing::warn!(%error, "No runner answered the memory resume.");
            return Err(Error::Unavailable);
        }
    };
    while !clock.expired() {
        clock.pause().await;
        if let Ok(RunnerReply::Status {
            image,
            connected: true,
        }) = client.call(RunnerRequest::Status).await
            && image != accepted
        {
            return Ok(());
        }
    }
    Err(Error::NotConnected)
}

#[cfg(test)]
#[path = "_tests_/resume_tests.rs"]
mod resume_tests;
