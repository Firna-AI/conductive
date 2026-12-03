//! Local work can hold socket reads while the runner keeps sending Pings.

use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::sync::atomic::Ordering;
use std::time::Duration;

use async_trait::async_trait;
use cnd_runner::config::Configuration;
use cnd_runner::relocation::RepositoryFolders;
use cnd_runner::repository::error::{Error, Result};
use cnd_runner::repository::io::{
    CachedIdentity, IdentityRead, IndexDirectory, PathKind, RepositoryIo,
};
use cnd_runner_interface::runner_commands::{RunnerBranches, RunnerCommand, RunnerControlCommand};
use cnd_runner_interface::runner_handshake::{RunnerConfirm, RunnerToWorkspace, WorkspaceToRunner};
use cnd_runner_interface::runner_repository::{
    RunnerRepositoryMove, RunnerRepositoryMoveRefusal, RunnerRepositoryMoveRefused,
};
use tokio::sync::Notify;

use crate::support::events::title;
use crate::support::fixture::Fixture;
use crate::support::runtime::{Running, hellos};
use crate::support::workspace::request;

#[tokio::test(start_paused = true)]
async fn keeps_the_connection_open_during_a_slow_welcome_save() {
    let h = Fixture::new().await;
    h.disk.hold.store(true, Ordering::SeqCst);
    let mut running = Running::start(&h).await;
    h.disk.arrived.notified().await;

    expect_open_past_silence(&h, &mut running, "the welcome save").await;
    assert_eq!(running.welcomes(), 0);

    h.disk.release.notify_one();
    running.poll().await;
    assert_eq!(running.welcomes(), 1);
    running.stop().await;
}

#[tokio::test(start_paused = true)]
async fn waits_for_a_slow_confirmation_save_then_enforces_silence() {
    let h = Fixture::new().await;
    let mut running = Running::start(&h).await;
    assert_eq!(running.welcomes(), 1);
    h.link
        .emit(title("Awaiting confirmation"), None)
        .await
        .unwrap();
    h.disk.hold.store(true, Ordering::SeqCst);
    h.endpoint
        .inject(WorkspaceToRunner::RunnerConfirm(RunnerConfirm::Confirm {
            stream_id: "stream".into(),
            through_event_number: 1,
        }))
        .await;
    running.poll().await;
    h.disk.arrived.notified().await;

    expect_open_past_silence(&h, &mut running, "the confirmation save").await;
    assert_eq!(h.store.snapshot().await.confirmed_through, 0);

    h.disk.release.notify_one();
    running.poll().await;
    assert_eq!(h.store.snapshot().await.confirmed_through, 1);
    h.endpoint.state.lock().await.answer_pings = false;

    running.advance(Duration::from_secs(30)).await;
    running.advance(Duration::from_secs(30)).await;
    running.advance(Duration::from_millis(29_999)).await;
    {
        let state = h.endpoint.state.lock().await;
        assert_eq!(
            state.close_attempts, 0,
            "the last frame must get a full silence interval"
        );
        assert_eq!(hellos(&state), 1);
    }
    running.advance(Duration::from_millis(1)).await;
    running.poll_after_yield().await;
    assert_eq!(
        h.endpoint.state.lock().await.closed_sockets,
        1,
        "the runner must close a silent socket after the confirmation save finishes"
    );
    running.stop().await;
}

#[tokio::test(start_paused = true)]
async fn keeps_the_connection_open_during_a_slow_repository_move_check() {
    let h = Fixture::new().await;
    let io = Arc::new(HeldRepositoryCheck::default());
    let request = request();
    let configuration = Configuration::parse(
        &BTreeMap::from([
            ("CONDUCTIVE_WORKSPACE_ID".into(), "workspace".into()),
            ("CONDUCTIVE_RUNNER_URL".into(), request.url),
            ("CONDUCTIVE_WORKSPACE_TOKEN".into(), request.workspace_token),
            ("CONDUCTIVE_REPOSITORY".into(), "/current".into()),
            ("CONDUCTIVE_REPOSITORY_TARGET_DIR".into(), "/target".into()),
            ("CONDUCTIVE_DEFAULT_BRANCH".into(), "main".into()),
        ]),
        Path::new("/current"),
        Path::new("/home/test"),
    )
    .unwrap();
    let folders = RepositoryFolders::new(&configuration, io.clone());
    let mut running = Running::start_with_folders(&h, folders).await;
    assert_eq!(running.welcomes(), 1);

    h.endpoint
        .inject(WorkspaceToRunner::RunnerCommand(Box::new(
            RunnerCommand::RunnerControlCommand(RunnerControlCommand::RunnerRepositoryMove(
                RunnerRepositoryMove::RepositoryMove {
                    command_id: "move".into(),
                    folder: "/target".into(),
                    branches: RunnerBranches {
                        workspace_branch: "workspace".into(),
                        target_branch: "main".into(),
                    },
                },
            )),
        )))
        .await;
    running.poll().await;
    io.entered.notified().await;

    expect_open_past_silence(&h, &mut running, "the repository move check").await;

    io.release.notify_one();
    running.poll().await;
    assert_eq!(
        h.endpoint.state.lock().await.received.last(),
        Some(&RunnerToWorkspace::RunnerRepositoryMoveRefused(
            RunnerRepositoryMoveRefused::RepositoryMoveRefused {
                command_id: "move".into(),
                reason: RunnerRepositoryMoveRefusal::NotRepository,
            }
        ))
    );
    running.stop().await;
}

async fn expect_open_past_silence(h: &Fixture, running: &mut Running, work: &str) {
    for _ in 0..3 {
        running.advance(Duration::from_secs(30)).await;
    }
    running.advance(Duration::from_secs(1)).await;
    running.poll_after_yield().await;
    let state = h.endpoint.state.lock().await;
    assert_eq!(
        state.close_attempts, 0,
        "the silence limit must wait for {work}"
    );
    assert_eq!(hellos(&state), 1);
    assert_eq!(state.pings, 3, "Pings must continue during {work}");
}

#[derive(Default)]
struct HeldRepositoryCheck {
    entered: Notify,
    release: Notify,
}

#[async_trait]
impl RepositoryIo for HeldRepositoryCheck {
    async fn kind(&self, path: PathBuf) -> Result<PathKind> {
        assert_eq!(path, Path::new("/target/.git"));
        self.entered.notify_one();
        self.release.notified().await;
        Ok(PathKind::Absent)
    }

    async fn prepare_context(&self, _: PathBuf, _: PathBuf) -> Result<()> {
        Err(Error::Unavailable)
    }

    async fn read(&self, _: PathBuf, _: String, _: u64) -> Result<Vec<u8>> {
        Err(Error::Unavailable)
    }

    async fn link(&self, _: PathBuf, _: String) -> Result<Vec<u8>> {
        Err(Error::Unavailable)
    }

    async fn identity(
        &self,
        _: PathBuf,
        _: String,
        _: Option<CachedIdentity>,
    ) -> Result<IdentityRead> {
        Err(Error::Unavailable)
    }

    async fn temporary_index(&self, _: PathBuf) -> Result<IndexDirectory> {
        Err(Error::Unavailable)
    }
}
