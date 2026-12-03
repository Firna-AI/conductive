//! MCP tool discovery and protocol error contracts.

use serde_json::{Value, json};

use crate::error::{Error, InputError, Result};

use super::{call, initialize, initialized, request, serve};

#[tokio::test]
async fn separates_protocol_errors_from_tool_errors_and_ignores_notifications() -> Result<()> {
    let (status, replies, errors) = serve(
        vec![
            "{".into(),
            request(json!(1), "tools/list", json!({})),
            initialize(),
            initialized(),
            request(json!(2), "unknown-method", json!({})),
            call("unknown", "unknown-tool", json!({})),
            call("array", "create_workspace", json!([])),
            call("missing", "create_workspace", json!({})),
            request(json!(7.0), "tools/list", json!("bad")),
            json!({"jsonrpc":"2.0","method":"tools/call","params":{"name":"list_workspaces"}})
                .to_string(),
            request(json!("discovery"), "tools/list", json!({})),
            call("list", "list_workspaces", json!({})),
            call("removed", "list_workspaces", json!({"removed":"true"})),
        ],
        false,
    )
    .await?;
    assert_eq!(status, 0);
    assert_eq!(errors, Vec::<String>::new());
    assert_eq!(replies.len(), 11);
    let by_id = |id: Value| {
        replies
            .iter()
            .find(|reply| reply["id"] == id)
            .ok_or(Error::Reply { mac: false })
    };
    for (id, code) in [
        (Value::Null, -32700),
        (json!(1), -32600),
        (json!(2), -32601),
        (json!("unknown"), -32602),
        (json!("array"), -32602),
        (json!(7.0), -32602),
    ] {
        assert_eq!(by_id(id)?["error"]["code"], code);
    }
    let tools = by_id(json!("discovery"))?["result"]["tools"]
        .as_array()
        .ok_or(Error::Input(InputError::Object))?;
    assert_eq!(tools.len(), 37);
    for name in ["create_workspace", "create_session", "send_message"] {
        let tool = tools
            .iter()
            .find(|tool| tool["name"] == name)
            .ok_or(Error::Reply { mac: false })?;
        assert_eq!(tool["inputSchema"]["properties"]["fast"]["type"], "boolean");
    }
    let create = tools
        .iter()
        .find(|tool| tool["name"] == "create_workspace")
        .ok_or(Error::Reply { mac: false })?;
    for field in ["startBranch", "baseBranch"] {
        assert_eq!(create["inputSchema"]["properties"][field]["type"], "string");
        assert_eq!(
            create["inputSchema"]["properties"][field]["minLength"],
            Value::Null
        );
    }
    assert_eq!(
        create["inputSchema"]["required"],
        json!(["repositoryId", "firstMessage"])
    );
    let list = tools
        .iter()
        .find(|tool| tool["name"] == "list_workspaces")
        .ok_or(Error::Reply { mac: false })?;
    assert_eq!(
        list["inputSchema"]["properties"]["removed"]["type"],
        "boolean"
    );
    let mac = tools
        .iter()
        .find(|tool| tool["name"] == "run_mac_command")
        .ok_or(Error::Reply { mac: false })?;
    assert_eq!(
        mac["inputSchema"]["required"],
        json!(["command", "folder", "reason"])
    );
    assert_eq!(
        mac["annotations"],
        json!({"readOnlyHint":false,"destructiveHint":true,"idempotentHint":false})
    );
    assert_eq!(
        by_id(json!("init"))?["result"]["protocolVersion"],
        "2025-11-25"
    );
    assert_eq!(
        by_id(json!("missing"))?["result"],
        json!({"isError":true,"content":[{"type":"text","text":"Complete the required workspace fields."}]})
    );
    assert_eq!(
        by_id(json!("list"))?["result"],
        json!({"isError":false,"structuredContent":{"workspaces":[]},"content":[{"type":"text","text":"{\"workspaces\":[]}"}]})
    );
    assert_eq!(
        by_id(json!("removed"))?["result"],
        json!({"isError":true,"content":[{"type":"text","text":"Choose true or false for removed workspaces."}]})
    );
    let move_entry = tools
        .iter()
        .find(|tool| tool["name"] == "move_queue_entry")
        .ok_or(Error::Reply { mac: false })?;
    assert_eq!(
        move_entry["inputSchema"]["required"],
        json!(["beforeWorkspaceId"])
    );
    assert_eq!(
        move_entry["inputSchema"]["properties"]["beforeWorkspaceId"]["type"],
        json!(["string", "null"])
    );
    Ok(())
}
