//! Socket work that belongs to one connection generation.

use std::future::Future;
use std::sync::Arc;

use tokio_util::sync::CancellationToken;

use crate::socket::Socket;

/// One socket and the signal that ends its pending work.
pub(super) struct ActiveSocket {
    /// Generation that owns this socket.
    pub(super) generation: u64,
    /// Transport for this generation.
    pub(super) socket: Arc<dyn Socket>,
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

    /// Stop pending socket IO when this generation ends.
    pub(super) async fn until_closed<T>(&self, operation: impl Future<Output = T>) -> Option<T> {
        tokio::select! {
            biased;
            _ = self.ended.cancelled() => None,
            result = operation => Some(result),
        }
    }
}
