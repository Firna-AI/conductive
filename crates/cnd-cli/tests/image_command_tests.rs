//! Image command behavior through the executable's CLI and MCP adapters.

use std::path::Path;
use std::process::{Output, Stdio};
use std::time::Duration;

use serde_json::{Value, json};
use tokio::io::{AsyncBufReadExt, AsyncReadExt, AsyncWriteExt, BufReader};
use tokio::net::TcpListener;
use tokio::process::{Child, Command};
use tokio::time::timeout;

use cnd_tools::error::{Error, ErrorResultExt, Result};

#[path = "image/cancellation_tests.rs"]
mod cancellation_tests;
#[path = "image/model_tests.rs"]
mod model_tests;
#[path = "image/output_tests.rs"]
mod output_tests;
#[path = "image/retry_tests.rs"]
mod retry_tests;
#[path = "image/validation_tests.rs"]
mod validation_tests;
#[path = "support/worker.rs"]
mod worker;

const LOGIN_MESSAGE: &str =
    "This turn needs a Codex login with an OpenAI API key or ChatGPT sign-in to make images.";
const MCP_TIMEOUT: Duration = Duration::from_secs(10);

fn program(flag: Option<&str>) -> Command {
    let mut command = Command::new(env!("CARGO_BIN_EXE_conductive"));
    command
        .env_remove("CONDUCTIVE_REPOSITORY_DIR")
        .env("CONDUCTIVE_MACHINE_ORIGIN", "")
        .env("CONDUCTIVE_WORKSPACE_TOKEN", "")
        .env("CONDUCTIVE_TURN_ID", "")
        .env_remove("CONDUCTIVE_IMAGE_TOOL")
        .kill_on_drop(true);
    if let Some(flag) = flag {
        command.env("CONDUCTIVE_IMAGE_TOOL", flag);
    }
    command
}

fn connected(listener: &TcpListener, directory: &Path) -> Result<Command> {
    let mut command = program(Some("1"));
    command
        .current_dir(directory)
        .env(
            "CONDUCTIVE_MACHINE_ORIGIN",
            format!("http://{}", listener.local_addr().internal()?),
        )
        .env("CONDUCTIVE_WORKSPACE_TOKEN", "test-workspace-token")
        .env("CONDUCTIVE_TURN_ID", "test-turn");
    Ok(command)
}

fn initialize() -> [Value; 2] {
    [
        json!({"jsonrpc":"2.0","id":"init","method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"test","version":"1"}}}),
        json!({"jsonrpc":"2.0","method":"notifications/initialized"}),
    ]
}

fn call(fields: Value) -> Value {
    json!({"jsonrpc":"2.0","id":"image","method":"tools/call","params":{"name":"generate_image","arguments":fields}})
}

fn lines(messages: impl IntoIterator<Item = Value>) -> String {
    messages
        .into_iter()
        .map(|value| format!("{value}\n"))
        .collect()
}

fn start_mcp(mut command: Command) -> Result<Child> {
    command
        .arg("mcp")
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .internal()
}

async fn mcp<const N: usize>(command: Command, requests: [Value; N]) -> Result<Output> {
    let mut child = start_mcp(command)?;
    send(&mut child, initialize().into_iter().chain(requests)).await?;
    mcp_output(child, N + 1).await
}

async fn send(child: &mut Child, requests: impl IntoIterator<Item = Value>) -> Result<()> {
    child
        .stdin
        .as_mut()
        .ok_or(Error::Command)?
        .write_all(lines(requests).as_bytes())
        .await
        .internal()
}

async fn mcp_output(mut child: Child, reply_count: usize) -> Result<Output> {
    timeout(MCP_TIMEOUT, async move {
        let mut reader = BufReader::new(child.stdout.take().ok_or(Error::Command)?);
        let mut stdout = Vec::new();
        for _ in 0..reply_count {
            if reader.read_until(b'\n', &mut stdout).await.internal()? == 0 {
                break;
            }
        }
        let (mut output, _) =
            tokio::try_join!(child.wait_with_output(), reader.read_to_end(&mut stdout),)
                .internal()?;
        output.stdout = stdout;
        Ok(output)
    })
    .await
    .internal()?
}

fn result(output: &Output, id: &str) -> Result<Value> {
    assert_eq!(output.status.code(), Some(0));
    assert_eq!(output.stderr, b"");
    let text = std::str::from_utf8(&output.stdout).internal()?;
    let replies = text
        .lines()
        .map(|line| serde_json::from_str::<Value>(line).internal())
        .collect::<Result<Vec<_>>>()?;
    replies
        .into_iter()
        .find(|reply| reply["id"] == id)
        .map(|reply| reply["result"].clone())
        .ok_or(Error::Reply { mac: false })
}

#[tokio::test]
async fn image_cli_names_the_missing_login_before_configuring_http() -> Result<()> {
    let output = program(None)
        .args(["images", "generate", "--prompt", "A red cube"])
        .output()
        .await
        .internal()?;
    assert_eq!(output.status.code(), Some(1));
    assert_eq!(output.stdout, b"");
    assert_eq!(output.stderr, format!("{LOGIN_MESSAGE}\n").as_bytes());
    Ok(())
}

#[tokio::test]
async fn image_cli_keeps_help_available_without_a_login() -> Result<()> {
    let output = program(None)
        .args(["images", "generate", "--help"])
        .output()
        .await
        .internal()?;
    assert_eq!(output.status.code(), Some(0));
    assert_eq!(output.stderr, b"");
    let help = String::from_utf8(output.stdout).internal()?;
    assert!(help.contains("conductive images generate --prompt TEXT"));
    assert!(help.contains("gpt-image-2.6-sunburst"));
    assert!(help.contains("gpt-image-2.6-flare"));
    Ok(())
}

#[tokio::test]
async fn image_mcp_lists_and_accepts_only_when_the_flag_is_one() -> Result<()> {
    for (flag, enabled) in [(None, false), (Some("true"), false), (Some("1"), true)] {
        let output = mcp(
            program(flag),
            [
                json!({"jsonrpc":"2.0","id":"list","method":"tools/list"}),
                call(json!({"prompt":"A red cube"})),
            ],
        )
        .await?;
        let list = result(&output, "list")?;
        let tools = list["tools"]
            .as_array()
            .ok_or(Error::Reply { mac: false })?;
        assert_eq!(tools.len(), if enabled { 33 } else { 32 });
        assert_eq!(
            tools.iter().any(|tool| tool["name"] == "generate_image"),
            enabled
        );
        let result = result(&output, "image")?;
        assert_eq!(result["isError"], true);
        assert_eq!(
            result["content"][0]["text"],
            if enabled {
                "Start the workspace before you use its tools."
            } else {
                LOGIN_MESSAGE
            }
        );
    }
    Ok(())
}
