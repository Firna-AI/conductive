//! Parse confirmation, move targets, and entry counts for merge queue writes.

use serde_json::{Map, Value};

use cnd_runner_interface::tools::merge_queue::{ReorderMergeQueue, RequestQueueMerge};
use cnd_runner_interface::tools::merge_queue_calls::AgentRemoveQueueEntryRequest;

use crate::error::{Error, InputError, Result};

use super::parse::whole_number;

/// Read the optional choice that permits removal of upper entries.
pub(super) fn remove(fields: &Map<String, Value>) -> Result<AgentRemoveQueueEntryRequest> {
    let remove_entries_above = match fields.get("removeEntriesAbove") {
        None => None,
        Some(Value::Bool(flag)) => Some(*flag),
        _ => return Err(Error::Input(InputError::QueueRemove)),
    };
    Ok(AgentRemoveQueueEntryRequest {
        remove_entries_above,
    })
}

/// Read the required target or an explicit null for the end of the queue.
pub(super) fn reorder(fields: &Map<String, Value>) -> Result<ReorderMergeQueue> {
    let before_workspace_id = match fields.get("beforeWorkspaceId") {
        Some(Value::Null) => None,
        Some(Value::String(id)) if !id.trim().is_empty() => Some(id.clone()),
        _ => return Err(Error::Input(InputError::QueueMove)),
    };
    Ok(ReorderMergeQueue {
        before_workspace_id,
    })
}

/// Require a nonnegative, safe-integer count of earlier entries.
pub(super) fn merge(fields: &Map<String, Value>) -> Result<RequestQueueMerge> {
    let ahead = fields
        .get("ahead")
        .and_then(whole_number)
        .and_then(|number| u64::try_from(number).ok())
        .ok_or(Error::Input(InputError::QueueAhead))?;
    Ok(RequestQueueMerge { ahead })
}
