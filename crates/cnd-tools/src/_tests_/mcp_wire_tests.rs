//! MCP wire encoding for request IDs and arguments.

use serde_json::json;

use crate::error::Result;

use super::{call, initialize, initialized, serve_raw};

#[tokio::test]
async fn accepts_lone_surrogates_in_mcp_arguments_and_preserves_the_request_id() -> Result<()> {
    let (status, replies, errors) = serve_raw(
        vec![
            initialize(),
            initialized(),
            call("control", "list_workspaces", json!({})),
            r#"{"jsonrpc":"2.0","id":"surrogate","method":"tools/call","params":{"name":"list_workspaces","arguments":{"query":"before\ud800after"}}}"#.into(),
            r#"{"jsonrpc":"2.0","\ud800":null,"id":"discarded","i\u0064":"req-\ud800","method":"tools/call","params":{"name":"list_workspaces","arguments":{"query":"before\ud800after"}}}"#.into(),
            r#"{"jsonrpc":"2.0","id":"req-\ud801","method":"tools/call","params":{"name":"list_workspaces","arguments":{"query":"before\ud801after"}}}"#.into(),
            r#"{"jsonrpc":"1.0","id":"req-\ud800","method":"ping"}"#.into(),
            r#"{"jsonrpc":"2.0","id":"req-\ud801","method":"unknown-method"}"#.into(),
        ],
        false,
    )
    .await?;
    assert_eq!(status, 0);
    assert_eq!(errors, Vec::<String>::new());
    assert_eq!(replies.len(), 7);
    let result = r#"{"content":[{"type":"text","text":"{\"workspaces\":[]}"}],"structuredContent":{"workspaces":[]},"isError":false}"#;
    let mut expected = [
        r#""control""#,
        r#""surrogate""#,
        r#""req-\ud800""#,
        r#""req-\ud801""#,
    ]
    .map(|id| format!("{{\"jsonrpc\":\"2.0\",\"id\":{id},\"result\":{result}}}\n"))
    .to_vec();
    expected.extend([
        r#"{"jsonrpc":"2.0","id":"req-\ud800","error":{"code":-32600,"message":"Invalid JSON-RPC request."}}"#,
        r#"{"jsonrpc":"2.0","id":"req-\ud801","error":{"code":-32601,"message":"Method not found."}}"#,
    ].map(|line| format!("{line}\n")));
    let mut replies: Vec<_> = replies.into_iter().skip(1).collect();
    replies.sort();
    expected.sort();
    assert_eq!(replies, expected);
    Ok(())
}
