//! Progress of the work that a tool call starts, such as a sub-agent.

use serde::{Deserialize, Serialize};
use ts_rs::TS;

use crate::api::Timestamp;

/// Steps, current step, and times of the work that a tool call started.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct ToolProgress {
    /// Tool calls of the work and of each sub-agent that it starts.
    /// A non-negative safe integer.
    #[ts(type = "number")]
    pub steps: u64,
    /// The current step from the agent program, such as "Reading src/app.ts".
    /// After its filters, the workspace keeps the longest prefix that fits
    /// TOOL_ACTIVITY_MAX_BYTES, normalized and measured as the detail. Without
    /// complete tool details, the runner first keeps the prefix that fits
    /// TOOL_DETAIL_MAX_BYTES. A cut gives no omission count or notice.
    /// Null means no current step.
    pub activity: Option<String>,
    /// Start of the work.
    pub started_at: Timestamp,
    /// End of the work. Null while it runs.
    pub ended_at: Option<Timestamp>,
}

/// Maximum UTF-8 bytes of a non-null activity, as JSON with its quotes and
/// escapes, that the workspace keeps after its filters. One line needs no more.
pub const TOOL_ACTIVITY_MAX_BYTES: u64 = 256;
