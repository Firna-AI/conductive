//! A release repair double that fails, restores one file, or holds until the test ends.

use std::path::PathBuf;
use std::sync::atomic::{AtomicUsize, Ordering};

use async_trait::async_trait;
use cnd_runner::error::{Error, Result};
use cnd_runner::helper::boundary::ReleaseRepair;
use tokio::sync::Notify;

/// What one repair call does after it counts itself.
enum Outcome {
    Fail,
    Restore { from: PathBuf, to: PathBuf },
    Hold,
}

pub(super) struct Repairs {
    outcome: Outcome,
    pub(super) calls: AtomicUsize,
    pub(super) entered: Notify,
}

impl Repairs {
    fn new(outcome: Outcome) -> Self {
        Self {
            outcome,
            calls: AtomicUsize::new(0),
            entered: Notify::new(),
        }
    }
    /// The repair runs and restores nothing.
    pub(super) fn failing() -> Self {
        Self::new(Outcome::Fail)
    }
    /// The repair copies `from` to the lost file `to`.
    pub(super) fn restoring(from: PathBuf, to: PathBuf) -> Self {
        Self::new(Outcome::Restore { from, to })
    }
    /// The repair never ends, as a slow download does.
    pub(super) fn holding() -> Self {
        Self::new(Outcome::Hold)
    }
}

#[async_trait]
impl ReleaseRepair for Repairs {
    async fn repair(&self) -> Result<()> {
        self.calls.fetch_add(1, Ordering::SeqCst);
        self.entered.notify_one();
        match &self.outcome {
            Outcome::Fail => Err(Error::ReleaseRepair),
            Outcome::Restore { from, to } => {
                tokio::fs::copy(from, to)
                    .await
                    .or(Err(Error::ReleaseRepair))?;
                Ok(())
            }
            Outcome::Hold => std::future::pending().await,
        }
    }
}

/// The test SDK helper program.
pub(super) fn fixture_program() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/sdk-helper.mjs")
}
