//! Socket work that belongs to one connection generation.

use std::future::Future;
use std::sync::Arc;

use cnd_runner_interface::runner_handshake::RunnerToWorkspace;
use tokio_util::sync::CancellationToken;

use crate::error::Result;
use crate::socket::{Inbound, Socket};

/// One socket and the signal that ends its pending work.
pub(super) struct ActiveSocket {
    /// Generation that owns this socket.
    pub(super) generation: u64,
    socket: Arc<dyn Socket>,
    ended: CancellationToken,
}

impl ActiveSocket {
    /// Attach a socket to its connection generation.
    pub(super) fn new(generation: u64, socket: Arc<dyn Socket>) -> Self {
        Self {
            generation,
            socket,
            ended: CancellationToken::new(),
        }
    }

    /// End all pending work on this socket.
    pub(super) fn cancel(&self) {
        self.ended.cancel();
    }

    /// Send a message. None means this generation ended.
    pub(super) async fn send(&self, message: &RunnerToWorkspace) -> Option<Result<()>> {
        self.until_closed(self.socket.send(message)).await
    }

    /// Send a Ping. None means this generation ended.
    pub(super) async fn ping(&self) -> Option<Result<()>> {
        self.until_closed(self.socket.ping()).await
    }

    /// Receive a frame. `None` means this generation ended. `Some(Ok(None))` means peer closure.
    pub(super) async fn receive(&self) -> Option<Result<Option<Inbound>>> {
        self.until_closed(self.socket.receive()).await
    }

    /// Send the close frame even after this generation ends.
    pub(super) async fn close(&self) -> Result<()> {
        self.socket.close().await
    }

    async fn until_closed<T>(&self, operation: impl Future<Output = T>) -> Option<T> {
        tokio::select! {
            biased;
            _ = self.ended.cancelled() => None,
            result = operation => Some(result),
        }
    }
}
