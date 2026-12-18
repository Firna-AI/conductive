//! A helper start with lost files repairs the running release once, then tries again.

use std::path::PathBuf;
use std::sync::Arc;
use std::sync::atomic::Ordering;
use std::time::Duration;

use cnd_runner::error::Error;
use cnd_runner::helper::boundary::HelperPorts;
use cnd_runner::helper::process::NodeHelpers;
use cnd_runner::runtime::CommandHandler;
use serde_json::json;

use super::builders::{stop, turn};
use super::helpers::Helpers;
use super::memory::Memory;
use super::release_repairs::{Repairs, fixture_program};
use super::support::{Fixture, TestResult};

fn helpers(node: PathBuf, program: PathBuf, repair: Arc<Repairs>) -> Arc<NodeHelpers> {
    Arc::new(NodeHelpers {
        node,
        program,
        environment: Default::default(),
        repair,
    })
}

#[tokio::test]
async fn starts_a_present_helper_without_a_repair() -> TestResult {
    let repairs = Arc::new(Repairs::failing());
    let port = helpers("node".into(), fixture_program(), repairs.clone())
        .port()
        .await?;
    port.terminate().await?;
    assert_eq!(repairs.calls.load(Ordering::SeqCst), 0);
    Ok(())
}

#[tokio::test]
async fn restores_a_lost_helper_program_once_and_starts_it() -> TestResult {
    let release = tempfile::tempdir()?;
    let program = release.path().join("sdk-helper.mjs");
    let repairs = Arc::new(Repairs::restoring(fixture_program(), program.clone()));
    let port = helpers("node".into(), program, repairs.clone())
        .port()
        .await?;
    port.terminate().await?;
    assert_eq!(repairs.calls.load(Ordering::SeqCst), 1);
    Ok(())
}

#[tokio::test]
async fn a_lost_node_that_the_repair_cannot_restore_fails_as_a_missing_helper() -> TestResult {
    let release = tempfile::tempdir()?;
    let repairs = Arc::new(Repairs::failing());
    let result = helpers(
        release.path().join("node/bin/node"),
        fixture_program(),
        repairs.clone(),
    )
    .port()
    .await;
    assert!(matches!(result, Err(Error::HelperMissing)));
    assert_eq!(repairs.calls.load(Ordering::SeqCst), 1);
    Ok(())
}

#[tokio::test]
async fn a_turn_without_its_helper_fails_with_a_restart_hint() -> TestResult {
    let release = tempfile::tempdir()?;
    let h = Fixture::compose(
        Arc::new(Memory::default()),
        Arc::new(Helpers::default()),
        None,
        Some(helpers(
            "node".into(),
            release.path().join("sdk-helper.mjs"),
            Arc::new(Repairs::failing()),
        )),
    )
    .await?;
    h.command(turn("session", "first")?).await?;
    let events = serde_json::to_value(h.events().await)?;
    let failed = events
        .as_array()
        .and_then(|events| events.last())
        .ok_or("No turn end")?;
    assert_eq!(failed["type"], "turn.failed");
    assert_eq!(failed["error"]["code"], "agent_failed");
    assert_eq!(
        failed["error"]["message"],
        "[cnd-runner/helper] The SDK helper is missing from this cloud computer. Use Restart in the workspace header to install it again."
    );
    h.close().await
}

#[tokio::test]
async fn stop_ends_a_turn_while_its_helper_repair_runs() -> TestResult {
    let release = tempfile::tempdir()?;
    let repairs = Arc::new(Repairs::holding());
    let h = Fixture::compose(
        Arc::new(Memory::default()),
        Arc::new(Helpers::default()),
        None,
        Some(helpers(
            "node".into(),
            release.path().join("sdk-helper.mjs"),
            repairs.clone(),
        )),
    )
    .await?;
    let entered = repairs.entered.notified();
    h.engine.command(turn("session", "first")?)?;
    tokio::time::timeout(Duration::from_secs(30), entered)
        .await
        .map_err(|_| "The helper start did not repair the release")?;
    h.engine.command(stop("session", "first", "stop-repair")?)?;
    tokio::time::timeout(Duration::from_secs(30), h.engine.idle())
        .await
        .map_err(|_| "Stop did not end the held helper start")??;
    let events = serde_json::to_value(h.events().await)?;
    assert_eq!(
        events.as_array().and_then(|events| events.last()),
        Some(
            &json!({"type":"turn.completed","sessionId":"session","turnId":"first","state":"stopped","durationMs":0,"files":[],"omittedFileCount":0,"userMessageIds":["message-first"]})
        )
    );
    h.close().await
}
