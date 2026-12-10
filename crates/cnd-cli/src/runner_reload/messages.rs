//! One JSON line each way on the local runner socket. No message leaves the sandbox.

use serde::{Deserialize, Serialize};

/// The socket of the running runner, beside the private service socket.
pub const RUNNER_SOCKET: &str = "/run/conductive/runner/control.sock";

/// The largest request line that the runner reads.
pub const REQUEST_LIMIT: u64 = 4_096;

/// One request to the running runner.
#[derive(Clone, Debug, Deserialize, Eq, PartialEq, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum RunnerRequest {
    /// End the live turns, read the settings again in place, and connect again.
    MemoryResume,
    /// Name this process image, and say whether it got its first welcome.
    Status,
}

/// One reply of the running runner.
#[derive(Clone, Debug, Deserialize, Eq, PartialEq, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum RunnerReply {
    /// This process image ends its round and runs the launcher again.
    Accepted {
        /// Random ID of the process image that accepted the request.
        image: String,
    },
    /// The runner cannot read its settings in place, or it does not know the request.
    Unsupported,
    /// The state of the process image that answers.
    Status {
        /// Random ID of this process image.
        image: String,
        /// True after the first welcome of this process image.
        connected: bool,
    },
}
