//! Wire cases for the workspace merge queue calls.

use cnd_runner_interface::tools::merge_queue::{ReorderMergeQueue, RequestQueueMerge};
use cnd_runner_interface::tools::merge_queue_calls::{
    AgentAddQueueEntryRequest, AgentListMergeQueuesRequest, AgentListMergeQueuesResponse,
    AgentMergeQueueResponse, AgentRemoveQueueEntryRequest,
};
use serde::{Serialize, de::DeserializeOwned};
use serde_json::{Value, json};

#[test]
fn list_query_round_trips_with_or_without_a_repository() -> Result<(), serde_json::Error> {
    assert_round_trip::<AgentListMergeQueuesRequest>(json!({}))?;
    assert_round_trip::<AgentListMergeQueuesRequest>(json!({"repositoryId": "repo-1"}))
}

#[test]
fn queue_write_requests_round_trip_their_body_fields() -> Result<(), serde_json::Error> {
    assert_round_trip::<AgentAddQueueEntryRequest>(json!({}))?;
    assert_round_trip::<AgentRemoveQueueEntryRequest>(json!({}))?;
    assert_round_trip::<AgentRemoveQueueEntryRequest>(json!({"removeEntriesAbove": false}))?;
    assert_round_trip::<AgentRemoveQueueEntryRequest>(json!({"removeEntriesAbove": true}))?;
    assert_round_trip::<ReorderMergeQueue>(json!({"beforeWorkspaceId": "workspace-2"}))?;
    assert_round_trip::<ReorderMergeQueue>(json!({"beforeWorkspaceId": null}))?;
    assert_round_trip::<RequestQueueMerge>(json!({"ahead": 2}))
}

#[test]
fn queue_list_keeps_entry_details_and_place_order() -> Result<(), serde_json::Error> {
    assert_round_trip::<AgentListMergeQueuesResponse>(json!({"queues": []}))?;
    assert_round_trip::<AgentListMergeQueuesResponse>(json!({
        "queues": [{
            "repository": {
                "id": "repo-1", "fullName": "octocat/storefront", "defaultBranch": "release/stable"
            },
            "entries": [
                {
                    "place": 1, "unitId": "unit-1", "state": "queued", "pullNumber": 41,
                    "workspace": {
                        "id": "workspace-1", "number": 101, "name": null,
                        "link": "https://app.conductive.test/orgs/org-1/workspaces/workspace-1",
                        "branch": "feature/first"
                    }
                },
                {
                    "place": 2, "unitId": "unit-2", "state": "waiting", "pullNumber": 42,
                    "workspace": {
                        "id": "workspace-2", "number": 102, "name": "Update checkout",
                        "link": "https://app.conductive.test/orgs/org-1/workspaces/workspace-2",
                        "branch": "feature/checkout"
                    },
                    "wait": "lower-layer", "blockedByPullNumber": 41,
                    "removal": {
                        "base": "release/stable",
                        "above": [{"workspaceId": "workspace-3", "pullNumber": 43}]
                    }
                },
                {
                    "place": 3, "unitId": "unit-2", "state": "queued", "pullNumber": 43,
                    "workspace": {
                        "id": "workspace-3", "number": 103, "name": "Update receipts",
                        "link": "https://app.conductive.test/orgs/org-1/workspaces/workspace-3",
                        "branch": "feature/receipts"
                    }
                }
            ]
        }]
    }))
}

#[test]
fn write_reply_keeps_the_repository_when_its_queue_is_empty() -> Result<(), serde_json::Error> {
    assert_round_trip::<AgentMergeQueueResponse>(json!({
        "repository": {
            "id": "repo-1", "fullName": "octocat/storefront", "defaultBranch": "release/stable"
        },
        "entries": []
    }))
}

fn assert_round_trip<T: DeserializeOwned + Serialize>(
    wire: Value,
) -> Result<(), serde_json::Error> {
    let parsed: T = serde_json::from_value(wire.clone())?;
    assert_eq!(serde_json::to_value(parsed)?, wire);
    Ok(())
}
