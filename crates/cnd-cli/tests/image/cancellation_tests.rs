//! Image request cancellation through the MCP connection.

use std::fs;

use serde_json::{Value, json};
use tokio::io::AsyncReadExt;
use tokio::net::{TcpListener, TcpStream};
use tokio::process::Child;
use tokio::time::timeout;

use cnd_tools::error::{ErrorResultExt, Result};

use super::{
    MCP_TIMEOUT, call, connected, initialize, mcp_output, result, send, start_mcp, worker,
};

async fn pending_image(
    child: &mut Child,
    listener: &TcpListener,
    id: Value,
    path: &str,
) -> Result<TcpStream> {
    let mut request = call(json!({"prompt":"A red cube","out":path}));
    request["id"] = id;
    send(child, [request]).await?;
    let (mut stream, _) = timeout(MCP_TIMEOUT, listener.accept())
        .await
        .internal()?
        .internal()?;
    let (headers, _) = worker::request(&mut stream).await?;
    assert_eq!(
        headers.lines().next(),
        Some("POST /v1/tools/images/generate HTTP/1.1")
    );
    Ok(stream)
}

async fn assert_disconnect(stream: &mut TcpStream) -> Result<()> {
    let mut byte = [0];
    let read = timeout(MCP_TIMEOUT, stream.read(&mut byte)).await;
    assert!(read.is_ok(), "MCP left the pending image connection open");
    assert_eq!(read.internal()?.internal()?, 0);
    Ok(())
}

#[tokio::test]
async fn image_mcp_cancellation_disconnects_only_the_matching_call_without_saving() -> Result<()> {
    let directory = tempfile::tempdir().internal()?;
    let listener = TcpListener::bind("127.0.0.1:0").await.internal()?;
    let mut child = start_mcp(connected(&listener, directory.path())?)?;
    send(&mut child, initialize()).await?;
    let mut cancelled = pending_image(&mut child, &listener, json!(1), "cancelled.png").await?;
    let mut other = pending_image(&mut child, &listener, json!("1"), "other.png").await?;

    send(
        &mut child,
        [json!({"jsonrpc":"2.0","method":"notifications/cancelled","params":{"requestId":1.0}})],
    )
    .await?;
    assert_disconnect(&mut cancelled).await?;
    worker::respond(
        &mut other,
        "400 Bad Request",
        json!({"error":{"code":"image_refused","message":"The Worker refused the request."}}),
    )
    .await?;
    let output = mcp_output(child, 2).await?;
    assert_eq!(result(&output, "init")?["protocolVersion"], "2025-11-25");
    assert_eq!(
        result(&output, "1")?,
        json!({"isError":true,"content":[{"type":"text","text":"image_refused: The Worker refused the request."}]})
    );
    assert_eq!(output.stdout.split(|byte| *byte == b'\n').count(), 3);
    assert_eq!(fs::read_dir(directory.path()).internal()?.count(), 0);
    Ok(())
}

#[tokio::test]
async fn image_mcp_eof_disconnects_each_pending_image_call_without_saving() -> Result<()> {
    let directory = tempfile::tempdir().internal()?;
    let listener = TcpListener::bind("127.0.0.1:0").await.internal()?;
    let mut child = start_mcp(connected(&listener, directory.path())?)?;
    send(&mut child, initialize()).await?;
    let mut first = pending_image(&mut child, &listener, json!("first"), "first.png").await?;
    let mut second = pending_image(&mut child, &listener, json!("second"), "second.png").await?;

    drop(child.stdin.take());
    assert_disconnect(&mut first).await?;
    assert_disconnect(&mut second).await?;
    let output = timeout(MCP_TIMEOUT, child.wait_with_output())
        .await
        .internal()?
        .internal()?;
    assert_eq!(result(&output, "init")?["protocolVersion"], "2025-11-25");
    assert_eq!(output.stdout.split(|byte| *byte == b'\n').count(), 2);
    assert_eq!(fs::read_dir(directory.path()).internal()?.count(), 0);
    Ok(())
}
