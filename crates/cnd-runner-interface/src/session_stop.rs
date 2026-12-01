//! Stop requests recorded by the Worker in the workspace event stream.

use serde::{Deserialize, Serialize};
use ts_rs::TS;

use crate::chat_events::TurnEventContext;
use crate::wire::ReadonlyVec;

/// The session that made a tool request to stop a turn.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
pub struct StopSessionReference {
    /// The calling workspace.
    pub workspace_id: String,
    /// The calling session.
    pub session_id: String,
}

/// Who explicitly requested that the turn stop.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[serde(untagged, rename_all_fields = "camelCase")]
pub enum TurnStopRequester {
    /// A member stopped the turn in chat.
    Member {
        /// The authenticated member's user ID.
        requested_by_id: String,
    },
    /// A running agent requested the stop through a tool.
    Session {
        /// The agent's workspace and session.
        requested_by_session: StopSessionReference,
    },
}

/// A Stop request, committed before the runner receives its interrupt.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[serde(tag = "type", rename_all_fields = "camelCase")]
pub enum TurnStopRequested {
    /// The existing stop request event in workspace chat.
    #[serde(rename = "turn.stop-requested")]
    Requested {
        /// The session and stopped turn.
        #[serde(flatten)]
        turn: TurnEventContext,
        /// The member or session that requested Stop.
        #[serde(flatten)]
        requester: TurnStopRequester,
        /// The pending wake-ups cancelled by this request, when any.
        #[serde(default, skip_serializing_if = "Option::is_none")]
        #[ts(optional, as = "Option<ReadonlyVec<String>>")]
        cancelled_wake_up_ids: Option<Vec<String>>,
    },
}
