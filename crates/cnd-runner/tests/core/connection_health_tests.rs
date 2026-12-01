//! The runner recovers from a connection that stops making progress.

use std::time::Duration;

use cnd_runner_interface::runner_handshake::{
    RunnerProtocolVersion, RunnerWelcome, WorkspaceToRunner,
};
use tokio::sync::oneshot;

use crate::support::fixture::Fixture;
use crate::support::runtime::{Running, hellos};

#[tokio::test(start_paused = true)]
async fn connects_again_after_a_connect_that_never_completes() {
    let h = Fixture::new().await;
    let (_first, held) = oneshot::channel();
    h.endpoint.state.lock().await.hold_next_connect = Some(held);
    let mut running = Running::start(&h).await;

    running.advance(Duration::from_millis(29_999)).await;
    {
        let state = h.endpoint.state.lock().await;
        assert_eq!(state.connect_attempts, 1);
        assert_eq!(hellos(&state), 0);
    }
    assert_eq!(running.welcomes(), 0);

    let (finish_second, held) = oneshot::channel();
    h.endpoint.state.lock().await.hold_next_connect = Some(held);
    running.advance(Duration::from_millis(1)).await;
    running.poll_after_yield().await;
    {
        let state = h.endpoint.state.lock().await;
        assert_eq!(state.connect_attempts, 2, "the stalled connect must end");
        assert_eq!(hellos(&state), 0);
    }
    running.advance(Duration::from_millis(29_999)).await;
    assert_eq!(h.endpoint.state.lock().await.connect_attempts, 2);
    assert_eq!(running.welcomes(), 0);
    running.advance(Duration::from_secs(30)).await;
    assert!(
        finish_second.send(Ok(())).is_ok(),
        "the second connect must keep waiting past 30 seconds"
    );
    running.poll().await;
    assert_eq!(hellos(&*h.endpoint.state.lock().await), 1);
    assert_eq!(running.welcomes(), 1);

    let (_third, held) = oneshot::channel();
    h.endpoint.state.lock().await.hold_next_connect = Some(held);
    h.endpoint.disconnect().await;
    running.poll().await;
    running.poll_after_yield().await;
    running.advance(Duration::from_millis(29_999)).await;
    assert_eq!(h.endpoint.state.lock().await.connect_attempts, 3);
    assert_eq!(running.welcomes(), 1);

    running.advance(Duration::from_millis(1)).await;
    running.poll_after_yield().await;
    {
        let state = h.endpoint.state.lock().await;
        assert_eq!(
            state.connect_attempts, 4,
            "a welcome must restore the 30-second connect limit"
        );
        assert_eq!(hellos(&state), 2);
    }
    assert_eq!(running.welcomes(), 2);
    running.stop().await;
}

#[tokio::test(start_paused = true)]
async fn connects_again_when_no_welcome_arrives() {
    let h = Fixture::new().await;
    h.endpoint.state.lock().await.welcome = false;
    let mut running = Running::start(&h).await;

    running.advance(Duration::from_secs(30)).await;
    assert_eq!(h.endpoint.state.lock().await.pings, 1);
    running.advance(Duration::from_millis(29_999)).await;
    {
        let state = h.endpoint.state.lock().await;
        assert_eq!(hellos(&state), 1);
        assert_eq!(state.closed_sockets, 0);
    }
    assert_eq!(running.welcomes(), 0);

    running.advance(Duration::from_millis(1)).await;
    running.poll_after_yield().await;
    assert_eq!(
        h.endpoint.state.lock().await.closed_sockets,
        1,
        "the socket must close when the welcome is missing"
    );
    running.poll_after_yield().await;
    assert_eq!(hellos(&*h.endpoint.state.lock().await), 2);

    for _ in 0..3 {
        running.advance(Duration::from_secs(30)).await;
        running.poll_after_yield().await;
    }
    running.advance(Duration::from_millis(29_999)).await;
    {
        let state = h.endpoint.state.lock().await;
        assert_eq!(
            state.closed_sockets, 1,
            "the second socket must wait past 60 seconds"
        );
        assert_eq!(hellos(&state), 2);
    }
    assert_eq!(running.welcomes(), 0);
    h.endpoint
        .inject(WorkspaceToRunner::RunnerWelcome(RunnerWelcome::Welcome {
            protocol_version: RunnerProtocolVersion,
            stream_id: "stream".into(),
            confirmed_through: 0,
            complete_tool_details: None,
            services: None,
        }))
        .await;
    running.poll().await;
    assert_eq!(running.welcomes(), 1);
    running.stop().await;
}

#[tokio::test(start_paused = true)]
async fn keeps_an_answering_connection_open_and_connects_again_after_silence() {
    let h = Fixture::new().await;
    let mut running = Running::start(&h).await;

    for _ in 0..10 {
        running.advance(Duration::from_secs(30)).await;
        running.poll_after_yield().await;
    }
    {
        let mut state = h.endpoint.state.lock().await;
        assert_eq!(hellos(&state), 1, "Pongs must keep the socket open");
        assert_eq!(state.pings, 10);
        state.answer_pings = false;
    }
    assert_eq!(running.welcomes(), 1);

    running.advance(Duration::from_secs(30)).await;
    running.advance(Duration::from_secs(30)).await;
    running.advance(Duration::from_millis(29_999)).await;
    {
        let state = h.endpoint.state.lock().await;
        assert_eq!(hellos(&state), 1);
        assert_eq!(state.closed_sockets, 0);
        assert_eq!(state.pings, 12);
    }

    running.advance(Duration::from_millis(1)).await;
    assert_eq!(
        h.endpoint.state.lock().await.closed_sockets,
        1,
        "the silent socket must close"
    );
    running.poll_after_yield().await;
    assert_eq!(hellos(&*h.endpoint.state.lock().await), 2);
    assert_eq!(running.welcomes(), 2);
    running.stop().await;
}
