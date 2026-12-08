//! Image login renewal retries through the executable's CLI and MCP adapters.

use std::fs;

use serde_json::{Value, json};
use tokio::net::TcpListener;

use cnd_tools::error::{Error, ErrorResultExt, Result};

use super::{call, connected, mcp, result, worker};

const PNG: &[u8] = b"\x89PNG\r\n\x1a\n\0\0\0\x0dIHDR\0\0\0\x02\0\0\0\x03\x08\x02\0\0\0\x36\x88\x49\xd6\0\0\0\x10IDAT\x78\x9c\x63\xf8\xcf\xc0\0\x44\x0c\x28\x14\0\x44\xd0\x05\xfb\xa4\xcf\xde\x80\0\0\0\0IEND\xae\x42\x60\x82";
const PNG_BASE64: &str = "iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAEElEQVR4nGP4z8AARAwoFABE0AX7pM/egAAAAABJRU5ErkJggg==";

fn request_parts<'a>(headers: &str, body: &'a [u8]) -> Result<Vec<(&'a str, &'a [u8])>> {
    let boundary = worker::header(headers, "content-type")
        .and_then(|value| value.strip_prefix("multipart/form-data; boundary="))
        .ok_or(Error::Reply { mac: false })?;
    let first = format!("--{boundary}\r\n");
    let separator = format!("\r\n--{boundary}");
    let mut remaining = body
        .strip_prefix(first.as_bytes())
        .ok_or(Error::Reply { mac: false })?;
    let mut parts = Vec::new();
    loop {
        let end = remaining
            .windows(separator.len())
            .position(|bytes| bytes == separator.as_bytes())
            .ok_or(Error::Reply { mac: false })?;
        let part = &remaining[..end];
        let offset = part
            .windows(4)
            .position(|bytes| bytes == b"\r\n\r\n")
            .ok_or(Error::Reply { mac: false })?;
        parts.push((
            std::str::from_utf8(&part[..offset]).internal()?,
            &part[offset + 4..],
        ));
        remaining = &remaining[end + separator.len()..];
        if remaining == b"--\r\n" {
            return Ok(parts);
        }
        remaining = remaining
            .strip_prefix(b"\r\n")
            .ok_or(Error::Reply { mac: false })?;
    }
}

fn assert_request(headers: &str, body: &[u8], resend: bool) -> Result<()> {
    let parts = request_parts(headers, body)?;
    assert_eq!(parts.len(), 2);
    assert_eq!(
        serde_json::from_slice::<Value>(parts[0].1).internal()?,
        if resend {
            json!({"prompt":"A red cube","model":"gpt-image-2.6-flare","resend":true})
        } else {
            json!({"prompt":"A red cube","model":"gpt-image-2.6-flare"})
        }
    );
    assert!(parts[1].0.contains("name=\"reference\""));
    assert_eq!(parts[1].1, PNG);
    Ok(())
}

async fn serve_retry(listener: TcpListener, final_status: &'static str) -> Result<()> {
    for resend in [false, true] {
        let (mut stream, _) = listener.accept().await.internal()?;
        let (headers, body) = worker::request(&mut stream).await?;
        assert_request(&headers, &body, resend)?;
        if resend {
            worker::respond(
                &mut stream,
                final_status,
                if final_status == "200 OK" {
                    json!({"imageBase64":PNG_BASE64})
                } else {
                    json!({"error":{"code":"image_login_renewed","message":"Login renewed again."}})
                },
            )
            .await?;
        } else {
            worker::respond(
                &mut stream,
                "409 Conflict",
                json!({"error":{"code":"image_login_renewed","message":"Login renewed."}}),
            )
            .await?;
        }
    }
    Ok(())
}

#[tokio::test]
async fn image_cli_retries_once_with_the_same_references_and_resend() -> Result<()> {
    let directory = tempfile::tempdir().internal()?;
    fs::write(directory.path().join("reference.png"), PNG).internal()?;
    let listener = TcpListener::bind("127.0.0.1:0").await.internal()?;
    let mut command = connected(&listener, directory.path())?;
    let server = tokio::spawn(serve_retry(listener, "200 OK"));
    let output = command
        .args([
            "images",
            "generate",
            "--prompt",
            "A red cube",
            "--model",
            "gpt-image-2.6-flare",
            "--reference",
            "reference.png",
            "--out",
            "cube.png",
        ])
        .output()
        .await
        .internal()?;
    assert_eq!(output.status.code(), Some(0));
    assert_eq!(output.stderr, b"");
    server.await.internal()??;
    assert!(directory.path().join("cube.png").is_file());
    Ok(())
}

#[tokio::test]
async fn image_mcp_retries_once_with_the_same_references_and_resend() -> Result<()> {
    let directory = tempfile::tempdir().internal()?;
    fs::write(directory.path().join("reference.png"), PNG).internal()?;
    let listener = TcpListener::bind("127.0.0.1:0").await.internal()?;
    let command = connected(&listener, directory.path())?;
    let server = tokio::spawn(serve_retry(listener, "200 OK"));
    let output = mcp(
        command,
        [call(json!({
            "prompt":"A red cube",
            "model":"gpt-image-2.6-flare",
            "reference":["reference.png"],
            "out":"cube.png"
        }))],
    )
    .await?;
    server.await.internal()??;
    let reply = result(&output, "image")?;
    assert_eq!(reply["isError"], false);
    assert!(directory.path().join("cube.png").is_file());
    Ok(())
}

#[tokio::test]
async fn image_cli_returns_a_second_login_renewal_without_a_third_request() -> Result<()> {
    let directory = tempfile::tempdir().internal()?;
    fs::write(directory.path().join("reference.png"), PNG).internal()?;
    let listener = TcpListener::bind("127.0.0.1:0").await.internal()?;
    let mut command = connected(&listener, directory.path())?;
    let server = tokio::spawn(serve_retry(listener, "409 Conflict"));
    let output = command
        .args([
            "images",
            "generate",
            "--prompt",
            "A red cube",
            "--model",
            "gpt-image-2.6-flare",
            "--reference",
            "reference.png",
        ])
        .output()
        .await
        .internal()?;
    assert_eq!(output.status.code(), Some(1));
    assert_eq!(output.stdout, b"");
    assert_eq!(
        output.stderr,
        b"image_login_renewed: Login renewed again.\n"
    );
    server.await.internal()??;
    Ok(())
}

#[tokio::test]
async fn image_mcp_returns_a_second_login_renewal_without_a_third_request() -> Result<()> {
    let directory = tempfile::tempdir().internal()?;
    fs::write(directory.path().join("reference.png"), PNG).internal()?;
    let listener = TcpListener::bind("127.0.0.1:0").await.internal()?;
    let command = connected(&listener, directory.path())?;
    let server = tokio::spawn(serve_retry(listener, "409 Conflict"));
    let output = mcp(
        command,
        [call(json!({
            "prompt":"A red cube",
            "model":"gpt-image-2.6-flare",
            "reference":["reference.png"],
            "out":"cube.png"
        }))],
    )
    .await?;
    server.await.internal()??;
    assert_eq!(
        result(&output, "image")?,
        json!({"isError":true,"content":[{"type":"text","text":"image_login_renewed: Login renewed again."}]})
    );
    assert_eq!(fs::read_dir(directory.path()).internal()?.count(), 1);
    Ok(())
}
