//! Image model fields through the executable's CLI and MCP adapters.

use std::fs;
use std::path::Path;

use serde_json::{Value, json};
use tokio::net::TcpListener;

use cnd_tools::error::{Error, ErrorResultExt, Result};

use super::{call, connected, mcp, result, worker};

const PNG_BASE64: &str = "iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAEElEQVR4nGP4z8AARAwoFABE0AX7pM/egAAAAABJRU5ErkJggg==";

fn request_part(headers: &str, body: &[u8]) -> Result<Value> {
    let boundary = worker::header(headers, "content-type")
        .and_then(|value| value.strip_prefix("multipart/form-data; boundary="))
        .ok_or(Error::Reply { mac: false })?;
    let prefix = format!("--{boundary}\r\n");
    let separator = format!("\r\n--{boundary}");
    let body = body
        .strip_prefix(prefix.as_bytes())
        .ok_or(Error::Reply { mac: false })?;
    let end = body
        .windows(separator.len())
        .position(|bytes| bytes == separator.as_bytes())
        .ok_or(Error::Reply { mac: false })?;
    let part = &body[..end];
    let content = part
        .windows(4)
        .position(|bytes| bytes == b"\r\n\r\n")
        .ok_or(Error::Reply { mac: false })?;
    serde_json::from_slice(&part[content + 4..]).internal()
}

#[tokio::test]
async fn image_cli_sends_the_selected_model_in_the_request_part() -> Result<()> {
    let directory = tempfile::tempdir().internal()?;
    let listener = TcpListener::bind("127.0.0.1:0").await.internal()?;
    let mut command = connected(&listener, directory.path())?;
    let server = tokio::spawn(async move {
        let (mut stream, _) = listener.accept().await.internal()?;
        let (headers, body) = worker::request(&mut stream).await?;
        assert_eq!(
            request_part(&headers, &body)?,
            json!({"prompt":"A red cube","model":"gpt-image-2.6-flare"})
        );
        worker::respond(&mut stream, "200 OK", json!({"imageBase64":PNG_BASE64})).await
    });
    let output = command
        .args([
            "images",
            "generate",
            "--prompt",
            "A red cube",
            "--model",
            "gpt-image-2.6-flare",
            "--out",
            "cube.png",
        ])
        .output()
        .await
        .internal()?;
    assert_eq!(output.status.code(), Some(0));
    assert_eq!(output.stderr, b"");
    server.await.internal()??;
    assert!(fs::metadata(directory.path().join("cube.png")).is_ok());
    Ok(())
}

#[tokio::test]
async fn image_mcp_sends_the_selected_model_in_the_request_part() -> Result<()> {
    let directory = tempfile::tempdir().internal()?;
    let listener = TcpListener::bind("127.0.0.1:0").await.internal()?;
    let command = connected(&listener, directory.path())?;
    let server = tokio::spawn(async move {
        let (mut stream, _) = listener.accept().await.internal()?;
        let (headers, body) = worker::request(&mut stream).await?;
        assert_eq!(
            request_part(&headers, &body)?,
            json!({"prompt":"A red cube","model":"gpt-image-2.6-flare"})
        );
        worker::respond(&mut stream, "200 OK", json!({"imageBase64":PNG_BASE64})).await
    });
    let output = mcp(
        command,
        [call(json!({
            "prompt":"A red cube",
            "model":"gpt-image-2.6-flare",
            "out":"cube.png"
        }))],
    )
    .await?;
    server.await.internal()??;
    let reply = result(&output, "image")?;
    assert_eq!(reply["isError"], false);
    let path = reply["structuredContent"]["path"]
        .as_str()
        .ok_or(Error::Reply { mac: false })?;
    assert!(Path::new(path).exists());
    Ok(())
}

#[tokio::test]
async fn image_mcp_refuses_an_unknown_model_before_calling_the_worker() -> Result<()> {
    let directory = tempfile::tempdir().internal()?;
    let listener = TcpListener::bind("127.0.0.1:0").await.internal()?;
    let output = tokio::select! {
        output = mcp(
            connected(&listener, directory.path())?,
            [call(json!({"prompt":"A red cube","model":"unknown-model"}))],
        ) => output?,
        incoming = listener.accept() => panic!("Unexpected Worker request from {}", incoming.internal()?.1),
    };
    assert_eq!(
        result(&output, "image")?,
        json!({"isError":true,"content":[{"type":"text","text":"invalid_input: Check the image request fields. Use --help for options."}]})
    );
    Ok(())
}
