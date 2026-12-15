//! One request on each new connection to the local runner socket, with a limit on each call.

use std::path::PathBuf;
use std::time::Duration;

use async_trait::async_trait;
use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
use tokio::net::UnixStream;

use super::error::{ErrorResultExt, Result};
use super::messages::{RunnerReply, RunnerRequest};

/// The longest time of one call, so that a runner that hangs cannot hold the command.
const CALL_LIMIT: Duration = Duration::from_secs(5);

/// Transport to the running runner of this cloud computer.
#[cfg_attr(test, unimock::unimock(api = RunnerClientMock))]
#[async_trait]
pub trait RunnerClient: Send + Sync {
    /// Send one request on a new connection, and read its one reply.
    async fn call(&self, request: RunnerRequest) -> Result<RunnerReply>;
}

/// Native client of the socket of the running runner.
pub struct UnixRunnerClient {
    /// Socket path, normally `RUNNER_SOCKET`.
    pub path: PathBuf,
}

#[async_trait]
impl RunnerClient for UnixRunnerClient {
    async fn call(&self, request: RunnerRequest) -> Result<RunnerReply> {
        tokio::time::timeout(CALL_LIMIT, self.exchange(request))
            .await
            .internal()?
    }
}

impl UnixRunnerClient {
    async fn exchange(&self, request: RunnerRequest) -> Result<RunnerReply> {
        let mut stream = UnixStream::connect(&self.path).await.internal()?;
        let mut bytes = serde_json::to_vec(&request).internal()?;
        bytes.push(b'\n');
        stream.write_all(&bytes).await.internal()?;
        let mut line = Vec::new();
        BufReader::new(stream)
            .read_until(b'\n', &mut line)
            .await
            .internal()?;
        serde_json::from_slice(&line).internal()
    }
}
