//! Typed queue replies and the token-only read.

use serde_json::{Map, Value, json};
use unimock::{MockFn, Unimock, matching};

use crate::call::Name;
use crate::client::Dispatch;
use crate::error::{Error, ErrorResultExt, InputError, Result};
use crate::input;
use crate::ports::{HttpMock, HttpResponse};

use super::fixtures::{TOKEN, client, configured, response, route};

fn queue() -> Value {
    json!({
        "repository": {"id":"repo", "fullName":"example/repo", "defaultBranch":"main"},
        "entries": [{
            "place":1, "unitId":"unit", "state":"waiting", "pullNumber":7,
            "workspace": {
                "id":"work", "number":3, "name":null,
                "link":"https://app.conductive.test/org/work", "branch":"member/work"
            },
            "wait":"checks", "removal":{"base":"main", "above":[]}
        }]
    })
}

#[tokio::test]
async fn lists_merge_queues_without_a_turn_and_keeps_only_wire_fields() -> Result<()> {
    let expected = json!({"queues":[queue()]});
    let mut raw = expected.clone();
    raw["queues"][0]["entries"][0]["queuerToken"] = json!("private-token");
    let http = Unimock::new(
        HttpMock::send
            .some_call(
                matching!((request) if request.url == route(&["merge-queues"])
                && request.body.is_none() && request.token == TOKEN && request.turn_id.is_none()),
            )
            .returns(Ok(response(raw))),
    );
    let call = input::parse(Name::ListMergeQueues, &Map::new(), "unused")?;
    let reply = configured(http, Unimock::new(()), None)?
        .execute(call)
        .await?;
    assert_eq!(serde_json::to_value(reply).internal()?, expected);
    Ok(())
}

#[tokio::test]
async fn returns_the_accepted_merge_queue_without_waiting() -> Result<()> {
    let mut expected = queue();
    expected["entries"][0]["state"] = json!("merging");
    expected["entries"][0]
        .as_object_mut()
        .ok_or(Error::Input(InputError::Object))?
        .remove("wait");
    let call = input::parse(
        Name::MergeQueueEntry,
        &Map::from_iter([("ahead".into(), json!(0))]),
        "unused",
    )?;
    let reply = client(Ok(HttpResponse {
        status: 202,
        body: expected.to_string(),
    }))?
    .execute(call)
    .await?;
    assert_eq!(serde_json::to_value(reply).internal()?, expected);
    Ok(())
}
