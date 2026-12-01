//! The production socket exposes WebSocket heartbeat and application frames.

#![allow(clippy::unwrap_used)]

use std::task::Poll;

use cnd_runner_interface::runner_handshake::{RunnerConfirm, WorkspaceToRunner};
use futures_util::{SinkExt, StreamExt, poll};
use tokio::io::duplex;
use tokio_tungstenite::WebSocketStream;
use tokio_tungstenite::tungstenite::protocol::{Message, Role};

use super::{Inbound, WebSocket};

#[tokio::test]
async fn sends_ping_and_receives_heartbeat_frames_and_text() {
    let (client, server) = duplex(4096);
    let client =
        WebSocket::split(WebSocketStream::from_raw_socket(client, Role::Client, None).await);
    let mut server = WebSocketStream::from_raw_socket(server, Role::Server, None).await;

    client.ping().await.unwrap();
    assert!(
        matches!(poll!(server.next()), Poll::Ready(Some(Ok(Message::Ping(bytes)))) if bytes.is_empty()),
        "the server must receive an empty Ping"
    );
    server.flush().await.unwrap();

    let message = WorkspaceToRunner::RunnerConfirm(RunnerConfirm::Confirm {
        stream_id: "stream".into(),
        through_event_number: 3,
    });
    server
        .send(Message::Text(
            serde_json::to_string(&message).unwrap().into(),
        ))
        .await
        .unwrap();
    assert_eq!(
        client.receive().await.unwrap(),
        Some(Inbound::Heartbeat),
        "the automatic Pong must count as a frame"
    );
    assert_eq!(
        client.receive().await.unwrap(),
        Some(Inbound::Message(message))
    );

    server.send(Message::Ping(vec![1].into())).await.unwrap();
    assert!(matches!(
        poll!(client.receive()),
        Poll::Ready(Ok(Some(Inbound::Heartbeat)))
    ));
    assert!(matches!(
        poll!(server.next()),
        Poll::Ready(Some(Ok(Message::Pong(bytes)))) if bytes.as_ref() == [1]
    ));
}
