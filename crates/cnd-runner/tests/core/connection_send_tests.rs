//! Slow writes can finish, and failed writes end their connection's pending work.

use std::task::Poll;
use std::time::Duration;

use cnd_runner::error::Error;
use cnd_runner::link::ports::LinkUpdate;
use cnd_runner_interface::api::Timestamp;
use cnd_runner_interface::runner::RunnerEvent;
use cnd_runner_interface::runner_commands::{RunnerBranches, RunnerCommand, RunnerControlCommand};
use cnd_runner_interface::runner_handshake::{
    RunnerEventEnvelope, RunnerToWorkspace, WorkspaceToRunner,
};
use cnd_runner_interface::runner_repository::RunnerRepositoryMove;
use futures_util::poll;
use tokio::sync::oneshot;

use crate::support::events::title;
use crate::support::fixture::Fixture;
use crate::support::runtime::{Running, hellos};
use crate::support::workspace_state::SendKind;

#[tokio::test(start_paused = true)]
async fn keeps_a_connection_while_its_resend_outlasts_the_limits() {
    let h = Fixture::new().await;
    let event = title("Saved before the connection opened");
    h.link.emit(event.clone(), None).await.unwrap();
    let (finish_send, held) = oneshot::channel();
    {
        let mut state = h.endpoint.state.lock().await;
        state.answer_pings = false;
        state.confirm = true;
        state.hold_next_send = Some((SendKind::Event, held));
    }
    let mut running = Running::start(&h).await;
    assert!(h.endpoint.state.lock().await.hold_next_send.is_none());

    running.advance(Duration::from_secs(30)).await;
    running.advance(Duration::from_secs(30)).await;
    assert_eq!(
        h.endpoint.state.lock().await.close_attempts,
        0,
        "the accepted welcome must end its deadline before replay finishes"
    );

    running.advance(Duration::from_secs(31)).await;
    {
        let state = h.endpoint.state.lock().await;
        assert_eq!(
            state.close_attempts, 0,
            "the silence limit must wait for replay"
        );
        assert_eq!(hellos(&state), 1);
        assert_eq!(state.events, []);
    }
    assert_eq!(running.welcomes(), 0);

    finish_send.send(Ok(())).unwrap();
    running.poll().await;
    assert_eq!(
        h.endpoint.state.lock().await.events,
        [expected_event(event)]
    );
    assert_eq!(running.welcomes(), 1);
    running.stop().await;
}

#[tokio::test(start_paused = true)]
async fn ends_waiting_writes_after_a_failed_send_and_replays_the_event() {
    let h = Fixture::new().await;
    let mut running = Running::start(&h).await;
    assert_eq!(running.welcomes(), 1);
    let (fail_send, held) = oneshot::channel();
    {
        let mut state = h.endpoint.state.lock().await;
        state.answer_pings = false;
        state.confirm = true;
        state.hold_next_send = Some((SendKind::Event, held));
        state.stall_next_close = true;
    }
    let event = title("Saved while the socket stalled");
    let mut emitting = h.link.emit(event.clone(), None);
    assert!(poll!(&mut emitting).is_pending());
    assert!(h.endpoint.state.lock().await.hold_next_send.is_none());

    h.endpoint
        .inject(WorkspaceToRunner::RunnerCommand(Box::new(
            RunnerCommand::RunnerControlCommand(RunnerControlCommand::RunnerRepositoryMove(
                RunnerRepositoryMove::RepositoryMove {
                    command_id: "move".into(),
                    folder: "/unknown".into(),
                    branches: RunnerBranches {
                        workspace_branch: "workspace".into(),
                        target_branch: "main".into(),
                    },
                },
            )),
        )))
        .await;
    running.poll().await;
    assert_eq!(h.endpoint.state.lock().await.move_refusal_attempts, 1);

    running.advance(Duration::from_secs(30)).await;
    running.advance(Duration::from_secs(30)).await;
    running.advance(Duration::from_secs(31)).await;
    assert!(
        poll!(&mut emitting).is_pending(),
        "the silence limit must wait for the blocked write"
    );
    {
        let state = h.endpoint.state.lock().await;
        assert_eq!(state.close_attempts, 0);
        assert_eq!(hellos(&state), 1);
        assert_eq!(state.events, []);
    }

    fail_send.send(Err(Error::Disconnected)).unwrap();
    assert!(poll!(&mut emitting).is_pending());
    running.poll().await;
    running.poll_after_yield().await;
    running.poll_after_yield().await;
    {
        let state = h.endpoint.state.lock().await;
        assert!(
            matches!(
                state.received.as_slice(),
                [
                    RunnerToWorkspace::RunnerHello(_),
                    RunnerToWorkspace::RunnerHello(_),
                    RunnerToWorkspace::RunnerEventEnvelope(_),
                ]
            ),
            "the waiting move refusal must be canceled before the next connection sends the event"
        );
        assert_eq!(state.events, [expected_event(event)]);
    }
    assert_eq!(running.welcomes(), 2);
    assert!(poll!(&mut emitting).is_pending());
    assert_eq!(h.endpoint.state.lock().await.close_attempts, 1);

    running.advance(Duration::from_millis(4_999)).await;
    assert!(poll!(&mut emitting).is_pending());
    running.advance(Duration::from_millis(1)).await;
    assert!(
        matches!(poll!(&mut emitting), Poll::Ready(Ok(()))),
        "a pending close must have a time limit"
    );
    running.stop().await;
}

#[tokio::test(start_paused = true)]
async fn disconnects_a_pending_receive_before_the_socket_close_finishes() {
    let h = Fixture::new().await;
    h.connected().await;
    h.endpoint.state.lock().await.stall_next_close = true;
    let mut step = h.link.step();
    assert!(poll!(&mut step).is_pending());

    let mut closing = h.link.close();
    assert!(poll!(&mut closing).is_pending());
    assert_eq!(h.endpoint.state.lock().await.close_attempts, 1);

    let result = poll!(&mut step);
    assert!(
        matches!(result, Poll::Ready(Ok(LinkUpdate::Disconnected))),
        "the pending receive must end while the socket close is held: {result:?}"
    );
    assert_eq!(h.endpoint.state.lock().await.closed_sockets, 0);
}

fn expected_event(event: RunnerEvent) -> RunnerEventEnvelope {
    RunnerEventEnvelope::Event {
        stream_id: "stream".into(),
        event_number: 1,
        occurred_at: Timestamp(100),
        event,
    }
}
