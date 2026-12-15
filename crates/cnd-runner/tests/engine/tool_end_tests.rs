//! Final states of the calls whose work goes on when their turn ends.

use std::sync::atomic::Ordering;
use std::time::Duration;

use cnd_runner_interface::provider_events::{ProviderEvent, ProviderResultState};
use serde_json::{Value, json};

use super::builders::{message, stop, turn};
use super::support::{Fixture, TestResult};

const LIMIT: Duration = Duration::from_secs(30 * 24 * 60 * 60);

fn tool(value: Value) -> Result<ProviderEvent, serde_json::Error> {
    Ok(ProviderEvent::Tool {
        tool: serde_json::from_value(value)?,
    })
}

/// A call that started a subagent, with progress since the fixture start.
fn agent(state: &str, steps: u64, ended_at: Option<i64>) -> Value {
    json!({"id":"agent","kind":"other","target":"Agent","detail":"Find tests","omittedDetailBytes":0,"state":state,
        "progress":{"steps":steps,"activity":"Reading src/app.ts","startedAt":100,"endedAt":ended_at}})
}

fn call(id: &str, kind: &str, state: &str) -> Value {
    json!({"id":id,"kind":kind,"target":id,"detail":null,"omittedDetailBytes":0,"state":state})
}

#[tokio::test(start_paused = true)]
async fn sends_progress_during_a_wait_and_stops_the_calls_whose_work_goes_on_at_the_limit()
-> TestResult {
    let h = Fixture::new().await?;
    h.command(turn("session", "first")?).await?;
    let helper = h.latest()?;
    helper.event(tool(call("shell", "run", "running"))?);
    helper.event(tool(agent("running", 0, None))?);
    helper.event(ProviderEvent::Background {
        live: true,
        idle: false,
    });
    helper.result(&[]);
    helper.event(ProviderEvent::Activity { idle: true });
    h.engine.idle().await?;
    helper.event(tool(agent("running", 4, None))?);
    h.engine.idle().await?;
    assert_eq!(
        serde_json::to_value(h.events().await)?[3]["tool"],
        agent("running", 4, None)
    );
    // A wake-up reply starts another command, and the limit passes during it.
    h.advance(LIMIT - Duration::from_secs(1)).await;
    helper.event(ProviderEvent::Activity { idle: false });
    helper.event(tool(call("server", "run", "running"))?);
    h.engine.idle().await?;
    h.advance(Duration::from_secs(1)).await;
    helper.event(ProviderEvent::WakeUp {
        state: ProviderResultState::Finished,
    });
    h.wait_events(9).await;
    let events = serde_json::to_value(h.events().await)?;
    assert_eq!(events[5]["tool"], call("shell", "run", "stopped"));
    assert_eq!(
        events[6]["tool"],
        agent("stopped", 4, Some(100 + LIMIT.as_millis() as i64))
    );
    assert_eq!(events[7]["tool"], call("server", "run", "stopped"));
    assert_eq!(events[8]["endReason"], "background_work_limit");
    h.close().await
}

#[tokio::test(start_paused = true)]
async fn stops_the_calls_whose_work_goes_on_and_fails_other_running_calls_at_an_error() -> TestResult
{
    let h = Fixture::new().await?;
    h.command(turn("session", "first")?).await?;
    let helper = h.latest()?;
    helper.event(tool(call("shell", "run", "running"))?);
    helper.event(ProviderEvent::Background {
        live: true,
        idle: false,
    });
    helper.result(&[]);
    // A wake-up reply starts a subagent and reads a file. Then it fails.
    helper.event(ProviderEvent::Activity { idle: false });
    helper.event(tool(agent("running", 2, None))?);
    helper.event(tool(call("notes", "read", "running"))?);
    h.engine.idle().await?;
    h.advance(Duration::from_secs(5)).await;
    helper.event(ProviderEvent::Failed {
        code: "provider_failed".into(),
        message: "The provider failed.".into(),
        notice_ids: vec![],
    });
    h.wait_events(8).await;
    let events = serde_json::to_value(h.events().await)?;
    assert_eq!(events[4]["tool"], call("shell", "run", "stopped"));
    assert_eq!(events[5]["tool"], agent("stopped", 2, Some(5_100)));
    assert_eq!(events[6]["tool"], call("notes", "read", "failed"));
    assert_eq!(events[7]["type"], "turn.failed");
    h.close().await
}

#[tokio::test(start_paused = true)]
async fn ends_a_subagent_call_at_a_handoff_without_an_interrupt_for_its_progress() -> TestResult {
    let h = Fixture::new().await?;
    h.command(turn("session", "first")?).await?;
    let first = h.latest()?;
    first.event(tool(agent("running", 0, None))?);
    first.deferred.store(true, Ordering::SeqCst);
    h.command(message("session", "first", "second")?).await?;
    // The agent reads waiting input at its next tool call, not at a step of a subagent.
    first.event(tool(agent("running", 2, None))?);
    h.engine.idle().await?;
    assert_eq!(first.interrupts.load(Ordering::SeqCst), 0);
    h.advance(Duration::from_secs(2)).await;
    first.result(&["message-first"]);
    h.engine.idle().await?;
    assert!(first.closed.load(Ordering::SeqCst));
    assert_eq!(
        serde_json::to_value(h.events().await)?[3]["tool"],
        agent("stopped", 2, Some(2_100))
    );
    h.close().await
}

#[tokio::test]
async fn never_ends_a_progress_before_its_start() -> TestResult {
    let h = Fixture::new().await?;
    h.command(turn("session", "first")?).await?;
    // The clock of the fixture reads 100, so this start lies after it.
    let mut later = agent("running", 1, None);
    later["progress"]["startedAt"] = json!(9_000);
    h.latest()?.event(tool(later.clone())?);
    h.command(stop("session", "first", "stop")?).await?;
    later["state"] = json!("stopped");
    later["progress"]["endedAt"] = json!(9_000);
    assert_eq!(serde_json::to_value(h.events().await)?[2]["tool"], later);
    h.close().await
}
