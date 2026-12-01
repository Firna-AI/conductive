//! TLS WebSocket transport with independent send and receive halves.

use std::sync::Arc;

use async_trait::async_trait;
use cnd_runner_interface::runner_handshake::{RunnerToWorkspace, WorkspaceToRunner};
use futures_util::stream::{SplitSink, SplitStream};
use futures_util::{SinkExt, StreamExt};
use tokio::io::{AsyncRead, AsyncWrite};
use tokio::net::TcpStream;
use tokio::sync::Mutex;
use tokio_tungstenite::tungstenite::client::IntoClientRequest;
use tokio_tungstenite::tungstenite::error::UrlError;
use tokio_tungstenite::tungstenite::handshake::client::Request;
use tokio_tungstenite::tungstenite::http::header::{AUTHORIZATION, HeaderValue};
use tokio_tungstenite::tungstenite::protocol::{CloseFrame, Message, frame::coding::CloseCode};
use tokio_tungstenite::{WebSocketStream, client_async_tls_with_config};
use url::Url;

use crate::config::ConnectionRequest;
use crate::error::{Error, ErrorResultExt, Result};
use crate::json::codec;
use crate::json::commands::workspace_message;

/// A frame received from the workspace on an open WebSocket.
#[derive(Debug, PartialEq)]
pub enum Inbound {
    /// One decoded workspace message.
    Message(WorkspaceToRunner),
    /// A WebSocket Ping or Pong control frame.
    Heartbeat,
}

/// One established runner connection, consumed through a trait object.
#[cfg_attr(test, unimock::unimock(api = SocketMock))]
#[async_trait]
pub trait Socket: Send + Sync {
    /// Send one complete compact JSON message.
    async fn send(&self, message: &RunnerToWorkspace) -> Result<()>;
    /// Send an empty WebSocket Ping control frame.
    async fn ping(&self) -> Result<()>;
    /// Receive a typed frame. None means a closed connection.
    async fn receive(&self) -> Result<Option<Inbound>>;
    /// Close the connection. Disconnected event state remains saved.
    async fn close(&self) -> Result<()>;
}

/// Creates an authenticated outbound socket.
#[cfg_attr(test, unimock::unimock(api = ConnectorMock))]
#[async_trait]
pub trait Connector: Send + Sync {
    /// Connect using the workspace bearer token without logging it.
    async fn connect(&self, request: &ConnectionRequest) -> Result<Arc<dyn Socket>>;
}

/// Rustls client with public WebPKI roots. It needs no OpenSSL library.
pub struct WebSocketConnector;

/// Allow 90,000 milliseconds for TCP data to be acknowledged.
#[cfg(any(target_os = "linux", target_os = "android"))]
const TCP_USER_TIMEOUT_MS: u32 = 90_000;

struct WebSocket<S> {
    sender: Mutex<SplitSink<WebSocketStream<S>, Message>>,
    receiver: Mutex<SplitStream<WebSocketStream<S>>>,
}

#[async_trait]
impl Connector for WebSocketConnector {
    async fn connect(&self, request: &ConnectionRequest) -> Result<Arc<dyn Socket>> {
        let mut url = Url::parse(&request.url).internal()?;
        if !matches!(url.scheme(), "https" | "wss") {
            return Err(Error::TlsRequired);
        }
        if url.scheme() == "https" && url.set_scheme("wss").is_err() {
            return Err(Error::TlsRequired);
        }
        let mut upgrade = url.as_str().into_client_request().internal()?;
        let mut token =
            HeaderValue::from_str(&format!("Bearer {}", request.workspace_token)).internal()?;
        token.set_sensitive(true);
        upgrade.headers_mut().insert(AUTHORIZATION, token);
        let stream = connect_tcp(&upgrade).await?;
        let (socket, _) = client_async_tls_with_config(upgrade, stream, None, None)
            .await
            .internal()?;
        Ok(WebSocket::split(socket))
    }
}

async fn connect_tcp(request: &Request) -> Result<TcpStream> {
    let uri = request.uri();
    let host = uri.host().ok_or(UrlError::NoHostName).internal()?;
    let host = host
        .strip_prefix('[')
        .and_then(|host| host.strip_suffix(']'))
        .unwrap_or(host);
    let port = uri.port_u16().unwrap_or(443);
    let stream = TcpStream::connect((host, port)).await.internal()?;
    #[cfg(any(target_os = "linux", target_os = "android"))]
    if let Err(error) = rustix::net::sockopt::set_tcp_user_timeout(&stream, TCP_USER_TIMEOUT_MS) {
        tracing::warn!(%error, "The runner could not set the TCP user timeout.");
    }
    Ok(stream)
}

#[async_trait]
impl<S: AsyncRead + AsyncWrite + Unpin + Send + 'static> Socket for WebSocket<S> {
    async fn send(&self, message: &RunnerToWorkspace) -> Result<()> {
        let bytes = codec::encode(message)?;
        let text = String::from_utf8(bytes).internal()?;
        self.sender
            .lock()
            .await
            .send(Message::Text(text.into()))
            .await
            .internal()
    }

    async fn ping(&self) -> Result<()> {
        self.sender
            .lock()
            .await
            .send(Message::Ping(Default::default()))
            .await
            .internal()
    }

    async fn receive(&self) -> Result<Option<Inbound>> {
        let mut receiver = self.receiver.lock().await;
        while let Some(frame) = receiver.next().await {
            match frame.internal()? {
                Message::Text(text) => return self.parse(text.as_bytes()).await,
                Message::Binary(bytes) => return self.parse(&bytes).await,
                Message::Close(_) => return Ok(None),
                Message::Ping(_) => {
                    self.sender.lock().await.flush().await.internal()?;
                    return Ok(Some(Inbound::Heartbeat));
                }
                Message::Pong(_) => return Ok(Some(Inbound::Heartbeat)),
                _ => {}
            }
        }
        Ok(None)
    }

    async fn close(&self) -> Result<()> {
        self.sender.lock().await.close().await.internal()
    }
}

impl<S: AsyncRead + AsyncWrite + Unpin + Send + 'static> WebSocket<S> {
    fn split(socket: WebSocketStream<S>) -> Arc<dyn Socket> {
        let (sender, receiver) = socket.split();
        Arc::new(Self {
            sender: Mutex::new(sender),
            receiver: Mutex::new(receiver),
        })
    }

    async fn parse(&self, bytes: &[u8]) -> Result<Option<Inbound>> {
        match workspace_message(bytes) {
            Ok(message) => Ok(Some(Inbound::Message(message))),
            Err(error) => {
                let frame = CloseFrame {
                    code: CloseCode::Protocol,
                    reason: "Invalid runner message".into(),
                };
                let _ = self
                    .sender
                    .lock()
                    .await
                    .send(Message::Close(Some(frame)))
                    .await;
                Err(error)
            }
        }
    }
}

#[cfg(test)]
#[path = "_tests_/socket_tests.rs"]
mod socket_tests;
