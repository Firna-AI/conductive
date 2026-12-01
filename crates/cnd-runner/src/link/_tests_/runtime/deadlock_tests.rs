//! Connection deadlines must not deadlock behind a link mutex.

use std::sync::atomic::Ordering;
use std::time::Duration;

use cnd_runner_interface::runner_handshake::WorkspaceToRunner;
use futures_util::poll;
use tokio::task::yield_now;
use tokio::time::advance;

use super::support::{Fixture, interrupt, welcome};

#[tokio::test(start_paused = true)]
async fn welcome_deadline_closes_when_step_waits_for_connection_lock()
-> Result<(), Box<dyn std::error::Error>> {
    let h = Fixture::without_welcome().await?;
    let mut running = Box::pin(h.core.run(h.shutdown));
    assert!(poll!(&mut running).is_pending());

    {
        let _connection = h.link.connection.lock().await;
        h.input
            .send(WorkspaceToRunner::RunnerCommand(Box::new(interrupt(
                "blocked",
            ))))?;
        assert!(poll!(&mut running).is_pending());
        advance(Duration::from_millis(59_999)).await;
        assert!(poll!(&mut running).is_pending());
        assert!(!h.closed.load(Ordering::SeqCst));

        advance(Duration::from_millis(1)).await;
        assert!(poll!(&mut running).is_pending());
    }
    yield_now().await;
    let _ = poll!(&mut running);
    assert!(
        h.closed.load(Ordering::SeqCst),
        "the welcome deadline must close the socket after the lock is released"
    );
    Ok(())
}

#[tokio::test(start_paused = true)]
async fn silence_deadline_closes_when_ping_waits_for_connection_lock()
-> Result<(), Box<dyn std::error::Error>> {
    let h = Fixture::for_silence_deadline().await?;
    let mut running = Box::pin(h.core.run(h.shutdown));
    assert!(poll!(&mut running).is_pending());
    h.input.send(welcome())?;
    assert!(poll!(&mut running).is_pending());

    {
        let _connection = h.link.connection.lock().await;
        advance(Duration::from_secs(30)).await;
        assert!(poll!(&mut running).is_pending());
        yield_now().await;
        advance(Duration::from_secs(61)).await;
        assert!(poll!(&mut running).is_pending());
        assert!(!h.closed.load(Ordering::SeqCst));
        assert_eq!(h.pings.load(Ordering::SeqCst), 0);
    }
    yield_now().await;
    assert!(poll!(&mut running).is_pending());
    let pings_after_release = h.pings.load(Ordering::SeqCst);

    advance(Duration::from_millis(89_999)).await;
    assert!(poll!(&mut running).is_pending());
    assert!(!h.closed.load(Ordering::SeqCst));

    advance(Duration::from_millis(1)).await;
    let _ = poll!(&mut running);
    assert!(
        h.closed.load(Ordering::SeqCst),
        "the silence deadline must close the socket after the delayed Ping"
    );
    assert_eq!(pings_after_release, 1);
    h.reports_release.notify_one();
    running.await?;
    Ok(())
}
