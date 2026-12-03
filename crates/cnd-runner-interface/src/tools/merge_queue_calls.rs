//! Workspace tool requests and replies for an org's merge queues.

use serde::{Deserialize, Serialize};
use ts_rs::TS;

use crate::wire::ReadonlyVec;

use super::merge_queue::{MergeQueueEntryState, MergeQueueLeavingLayer, MergeQueueWait};
use super::workspaces::AgentWorkspaceRepository;

/// The query of the merge queue list.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct AgentListMergeQueuesRequest {
    /// Filter by the repository ID that the repository list gives.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub repository_id: Option<String>,
}

/// The merge queue list of the calling workspace's org.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
pub struct AgentListMergeQueuesResponse {
    /// Queues with entries that match the query.
    #[ts(as = "ReadonlyVec<AgentMergeQueueResponse>")]
    pub queues: Vec<AgentMergeQueueResponse>,
}

/// The body of a request to add a workspace to the queue.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
pub struct AgentAddQueueEntryRequest {}

/// The body of a request to remove a workspace from the queue.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct AgentRemoveQueueEntryRequest {
    /// Set to true to allow removal of the upper entries in the same unit.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub remove_entries_above: Option<bool>,
}

/// A repository's queue in a list or after a queue change.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
pub struct AgentMergeQueueResponse {
    /// The repository ID, full name, and default branch.
    pub repository: AgentWorkspaceRepository,
    /// Entries in place order. Empty if the last entry left the queue.
    #[ts(as = "ReadonlyVec<AgentMergeQueueEntry>")]
    pub entries: Vec<AgentMergeQueueEntry>,
}

/// An entry in the workspace tools' merge queue reply.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct AgentMergeQueueEntry {
    /// The place of the entry, starting at 1.
    pub place: u64,
    /// The ID shared by entries that move together.
    pub unit_id: String,
    /// The current step of the entry.
    pub state: MergeQueueEntryState,
    /// The number of the queued pull request.
    pub pull_number: u64,
    /// The workspace whose pull request is queued.
    pub workspace: AgentMergeQueueWorkspace,
    /// The condition that holds the entry, when stored.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub wait: Option<MergeQueueWait>,
    /// The number of the pull request that blocks this entry, when stored.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub blocked_by_pull_number: Option<u64>,
    /// The removal plan for this entry, when available.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub removal: Option<AgentMergeQueueRemoval>,
}

/// The workspace fields returned for a queued pull request.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
pub struct AgentMergeQueueWorkspace {
    /// The workspace ID.
    pub id: String,
    /// The workspace number in its org.
    pub number: u64,
    /// The workspace name, or null when it has no name.
    pub name: Option<String>,
    /// The canonical app link of the workspace.
    pub link: String,
    /// The raw name of the workspace branch.
    pub branch: String,
}

/// The planned effect of removing an entry.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
pub struct AgentMergeQueueRemoval {
    /// The raw name of the base the selected pull request will target.
    pub base: String,
    /// The upper entries in the same unit that also leave.
    #[ts(as = "ReadonlyVec<MergeQueueLeavingLayer>")]
    pub above: Vec<MergeQueueLeavingLayer>,
}
