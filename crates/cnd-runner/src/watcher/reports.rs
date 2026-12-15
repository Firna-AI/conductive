//! Report refresh jobs shared by watch and timer scheduling.

use std::future::pending;
use std::sync::Arc;
use std::time::Duration;

use futures_util::future::BoxFuture;
use tokio::sync::watch;

use crate::error::Result;
use crate::reports::files::FileReports;
use crate::skills::boundary::SkillReports;
use crate::skills::lease::SkillsLease;

use super::boundary::WatchDriver;

/// Reports refreshed by the repository watch.
#[derive(Clone)]
pub(super) struct WatchReports {
    pub(super) files: Arc<dyn FileReports>,
    pub(super) skills: Option<Arc<dyn SkillReports>>,
}

impl WatchReports {
    pub(super) fn refresh(&self) -> BoxFuture<'static, Result<()>> {
        let files = self.files.refresh(false, None, None);
        let skills = self
            .skills
            .as_ref()
            .map(|skills| skills.refresh(false, None));
        Box::pin(async move {
            let (files, skills) = tokio::join!(files, async {
                match skills {
                    Some(skills) => skills.await,
                    None => Ok(()),
                }
            });
            files?;
            skills
        })
    }
}

/// A delay of the driver, boxed so that a loop can keep it and replace it.
pub(super) fn delay(driver: Arc<dyn WatchDriver>, duration: Duration) -> BoxFuture<'static, ()> {
    Box::pin(async move {
        driver.delay(duration).await;
    })
}

/// Wait for an armed delay. Never finish while none is armed.
pub(super) async fn armed(delay: &mut Option<BoxFuture<'static, ()>>) {
    match delay {
        Some(delay) => delay.await,
        None => pending().await,
    }
}

/// A copy that the connect report already holds gives one more scan, and no new report.
pub(super) async fn org_copies(
    skills: Arc<dyn SkillReports>,
    mut changes: watch::Receiver<Option<SkillsLease>>,
    mut stopped: watch::Receiver<bool>,
) {
    loop {
        tokio::select! {
            biased;
            _ = async { let _ = stopped.wait_for(|value| *value).await; } => break,
            changed = changes.changed() => {
                if changed.is_err() { break; }
                if skills.refresh(false, None).await.is_err() {
                    tracing::warn!("The skill lists could not update after a new org skills copy.");
                }
            },
        }
    }
}
