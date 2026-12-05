//! Image transport, saved files, and printable replies through both adapters.

use std::fs;
use std::os::unix::fs::PermissionsExt;
use std::path::Path;
use std::time::Duration;

use serde_json::{Value, json};
use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
use tokio::net::TcpListener;
use tokio::time::timeout;

use cnd_tools::error::{Error, ErrorResultExt, Result};

use super::{call, connected, initialize, lines, start_mcp, worker};

const PNG: &[u8] = b"\x89PNG\r\n\x1a\n\0\0\0\x0dIHDR\0\0\0\x02\0\0\0\x03\x08\x02\0\0\0\x36\x88\x49\xd6\0\0\0\x10IDAT\x78\x9c\x63\xf8\xcf\xc0\0\x44\x0c\x28\x14\0\x44\xd0\x05\xfb\xa4\xcf\xde\x80\0\0\0\0IEND\xae\x42\x60\x82";
const PNG_BASE64: &str = "iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAEElEQVR4nGP4z8AARAwoFABE0AX7pM/egAAAAABJRU5ErkJggg==";
const JPEG: &[u8] = b"\xff\xd8\xff\xe0\x00\x10JFIF\0\xff\xd9";

fn assert_route(headers: &str) {
    assert_eq!(
        headers.lines().next(),
        Some("POST /v1/tools/images/generate HTTP/1.1")
    );
    assert_eq!(
        worker::header(headers, "authorization"),
        Some("Bearer test-workspace-token")
    );
    assert_eq!(
        worker::header(headers, "x-conductive-turn-id"),
        Some("test-turn")
    );
}

fn parts<'a>(headers: &str, body: &'a [u8]) -> Result<Vec<(&'a str, &'a [u8])>> {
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

#[tokio::test]
async fn image_cli_sends_raw_references_and_saves_under_the_repository() -> Result<()> {
    let directory = tempfile::tempdir().internal()?;
    let repository = directory.path().canonicalize().internal()?;
    let folder = repository.join("subdirectory");
    fs::create_dir(&folder).internal()?;
    fs::write(folder.join("first.data"), PNG).internal()?;
    fs::write(folder.join("second.data"), JPEG).internal()?;
    let listener = TcpListener::bind("127.0.0.1:0").await.internal()?;
    let mut command = connected(&listener, &folder)?;
    let server = tokio::spawn(async move {
        let (mut stream, _) = listener.accept().await.internal()?;
        let (headers, body) = worker::request(&mut stream).await?;
        assert_route(&headers);
        let parts = parts(&headers, &body)?;
        assert_eq!(parts.len(), 3);
        assert!(parts[0].0.contains("name=\"request\""));
        assert_eq!(
            serde_json::from_slice::<Value>(parts[0].1).internal()?,
            json!({"prompt":"A red cube","size":"1024x1024","quality":"high"})
        );
        for ((headers, body), (mime, bytes)) in parts[1..]
            .iter()
            .zip([("image/png", PNG), ("image/jpeg", JPEG)])
        {
            assert!(headers.contains("name=\"reference\""));
            assert!(headers.contains("filename="));
            assert_eq!(worker::header(headers, "content-type"), Some(mime));
            assert_eq!(*body, bytes);
        }
        worker::respond(
            &mut stream,
            "200 OK",
            json!({"imageBase64":PNG_BASE64,"revisedPrompt":"A red cube on a table"}),
        )
        .await
    });
    let output = command
        .env("CONDUCTIVE_REPOSITORY_DIR", &repository)
        .args([
            "images",
            "generate",
            "--prompt",
            "A red cube",
            "--size=1024x1024",
            "--quality",
            "high",
            "--reference",
            "first.data",
            "--reference=second.data",
        ])
        .output()
        .await
        .internal()?;
    assert_eq!(
        output.status.code(),
        Some(0),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    assert_eq!(output.stderr, b"");
    server.await.internal()??;
    let reply: Value = serde_json::from_slice(&output.stdout).internal()?;
    let path = Path::new(reply["path"].as_str().ok_or(Error::Reply { mac: false })?);
    assert_eq!(
        path.parent(),
        Some(repository.join(".context/images").as_path())
    );
    assert_eq!(
        path.extension().and_then(|value| value.to_str()),
        Some("png")
    );
    assert_eq!(
        reply,
        json!({"path":path,"width":2,"height":3,"revisedPrompt":"A red cube on a table"})
    );
    assert_eq!(fs::read(path).internal()?, PNG);
    assert_eq!(
        fs::metadata(path).internal()?.permissions().mode() & 0o777,
        0o644
    );
    Ok(())
}

#[tokio::test]
async fn image_mcp_answers_ping_while_generating_and_saves_to_a_relative_path() -> Result<()> {
    let directory = tempfile::tempdir().internal()?;
    let folder = directory.path().canonicalize().internal()?;
    let destination = folder.join("output/cube.png");
    let listener = TcpListener::bind("127.0.0.1:0").await.internal()?;
    let mut child = start_mcp(connected(&listener, &folder)?)?;
    let mut input = child.stdin.take().ok_or(Error::Command)?;
    let mut output = BufReader::new(child.stdout.take().ok_or(Error::Command)?).lines();
    let mut stream = {
        input
            .write_all(lines(initialize()).as_bytes())
            .await
            .internal()?;
        let init = output
            .next_line()
            .await
            .internal()?
            .ok_or(Error::Reply { mac: false })?;
        assert_eq!(
            serde_json::from_str::<Value>(&init).internal()?["id"],
            "init"
        );
        input
            .write_all(
                lines([call(json!({"prompt":"A red cube","out":"output/cube.png"}))]).as_bytes(),
            )
            .await
            .internal()?;
        let (mut stream, _) = tokio::select! {
            stream = listener.accept() => stream.internal()?,
            reply = output.next_line() => panic!("Expected a Worker request, got {:?}", reply.internal()?),
        };
        let (headers, body) = worker::request(&mut stream).await?;
        assert_route(&headers);
        let parts = parts(&headers, &body)?;
        assert_eq!(parts.len(), 1);
        assert_eq!(
            serde_json::from_slice::<Value>(parts[0].1).internal()?,
            json!({"prompt":"A red cube"})
        );

        input
            .write_all(lines([json!({"jsonrpc":"2.0","id":"ping","method":"ping"})]).as_bytes())
            .await
            .internal()?;
        let ping = timeout(Duration::from_secs(60), output.next_line())
            .await
            .internal()?
            .internal()?
            .ok_or(Error::Reply { mac: false })?;
        assert_eq!(
            serde_json::from_str::<Value>(&ping).internal()?,
            json!({"jsonrpc":"2.0","id":"ping","result":{}})
        );
        stream
    };
    worker::respond(&mut stream, "200 OK", json!({"imageBase64":PNG_BASE64})).await?;
    let reply = output
        .next_line()
        .await
        .internal()?
        .ok_or(Error::Reply { mac: false })?;
    let reply: Value = serde_json::from_str(&reply).internal()?;
    let expected = json!({"path":destination,"width":2,"height":3});
    assert_eq!(reply["id"], "image");
    assert_eq!(reply["result"]["isError"], false);
    assert_eq!(reply["result"]["structuredContent"], expected);
    assert_eq!(
        serde_json::from_str::<Value>(
            reply["result"]["content"][0]["text"]
                .as_str()
                .ok_or(Error::Reply { mac: false })?
        )
        .internal()?,
        expected
    );
    drop(input);
    assert_eq!(output.next_line().await.internal()?, None);
    let child = child.wait_with_output().await.internal()?;
    assert_eq!(child.status.code(), Some(0));
    assert_eq!(child.stderr, b"");
    assert_eq!(fs::read(destination).internal()?, PNG);
    Ok(())
}

#[tokio::test]
async fn image_cli_keeps_a_file_created_during_the_worker_call() -> Result<()> {
    let directory = tempfile::tempdir().internal()?;
    let listener = TcpListener::bind("127.0.0.1:0").await.internal()?;
    let destination = directory.path().join("cube.png");
    let mut command = connected(&listener, directory.path())?;
    let raced = destination.clone();
    let server = tokio::spawn(async move {
        let (mut stream, _) = listener.accept().await.internal()?;
        let (headers, _) = worker::request(&mut stream).await?;
        assert_route(&headers);
        fs::write(raced, b"keep this file").internal()?;
        worker::respond(&mut stream, "200 OK", json!({"imageBase64":PNG_BASE64})).await
    });
    let output = command
        .args([
            "images",
            "generate",
            "--prompt",
            "A red cube",
            "--out",
            "cube.png",
        ])
        .output()
        .await
        .internal()?;
    assert_eq!(output.status.code(), Some(1));
    assert_eq!(output.stdout, b"");
    assert_eq!(
        output.stderr,
        b"OpenAI made the image, and the login paid for it, but the image could not be saved because the output path already exists. A new call will pay for another image.\n"
    );
    server.await.internal()??;
    assert_eq!(fs::read(destination).internal()?, b"keep this file");
    Ok(())
}
