//! Merge queue commands and validation through the shared input parser.

use serde_json::{Value, json};

use crate::call::Name;
use crate::error::{Error, ErrorResultExt, InputError, Result};
use crate::input;

use super::parse;

#[test]
fn cli_parses_all_merge_queue_commands_and_flags() -> Result<()> {
    for (args, tool, fields) in [
        (
            &["merge-queues", "list"][..],
            "list_merge_queues",
            json!({}),
        ),
        (
            &["merge-queues", "list", "--repository=repo"],
            "list_merge_queues",
            json!({"repositoryId":"repo"}),
        ),
        (
            &["queue-entries", "add", "--workspace", "ws"],
            "add_queue_entry",
            json!({"workspaceId":"ws"}),
        ),
        (
            &["queue-entries", "remove"],
            "remove_queue_entry",
            json!({}),
        ),
        (
            &[
                "queue-entries",
                "remove",
                "--remove-entries-above",
                "--workspace=ws",
            ],
            "remove_queue_entry",
            json!({"workspaceId":"ws", "removeEntriesAbove":true}),
        ),
        (
            &["queue-entries", "move", "--before", "-other"],
            "move_queue_entry",
            json!({"beforeWorkspaceId":"-other"}),
        ),
        (
            &["queue-entries", "move", "--end", "--workspace=ws"],
            "move_queue_entry",
            json!({"beforeWorkspaceId":null, "workspaceId":"ws"}),
        ),
        (
            &["queue-entries", "merge", "--ahead", "0"],
            "merge_queue_entry",
            json!({"ahead":0}),
        ),
    ] {
        let args: Vec<_> = args.iter().map(|value| String::from(*value)).collect();
        let parsed = parse(&args);
        assert!(parsed.is_ok(), "{args:?}: {:?}", parsed.err());
        let parsed = parsed?;
        let call = input::parse(parsed.name, &parsed.fields, "unused")?;
        assert_eq!(
            serde_json::to_value(call.name()).internal()?,
            tool,
            "{args:?}"
        );
        assert_eq!(Value::Object(parsed.fields), fields, "{args:?}");
    }
    Ok(())
}

#[test]
fn cli_rejects_missing_conflicting_and_malformed_merge_queue_options() {
    for (args, message) in [
        (
            &["remove", "--remove-entries-above=true"][..],
            "Check the command options. Use --help for details.",
        ),
        (
            &["move"],
            "Choose a workspace to move before or the end of the queue.",
        ),
        (
            &["move", "--before", "ws", "--end"],
            "Choose a workspace to move before or the end of the queue.",
        ),
        (
            &["move", "--before", "--end"],
            "Check the command options. Use --help for details.",
        ),
        (
            &["merge"],
            "Give the number of entries ahead as a nonnegative whole number.",
        ),
        (
            &["merge", "--ahead="],
            "Give the number of entries ahead as a nonnegative whole number.",
        ),
        (
            &["merge", "--ahead", "abc"],
            "Give the number of entries ahead as a nonnegative whole number.",
        ),
    ] {
        let args: Vec<_> = ["queue-entries"]
            .into_iter()
            .chain(args.iter().copied())
            .map(String::from)
            .collect();
        let result =
            parse(&args).and_then(|parsed| input::parse(parsed.name, &parsed.fields, "unused"));
        assert_eq!(
            result.err().map(|error| error.message()).as_deref(),
            Some(message),
            "{args:?}"
        );
    }
}

fn mcp_input(name: &str, fields: &Value) -> Result<()> {
    let name: Name = serde_json::from_value(json!(name)).internal()?;
    let fields = fields.as_object().ok_or(Error::Input(InputError::Object))?;
    input::parse(name, fields, "unused")?;
    Ok(())
}

#[test]
fn mcp_rejects_missing_and_malformed_merge_queue_fields() {
    for (tool, fields, message) in [
        (
            "list_merge_queues",
            json!({"repositoryId":" "}),
            "Complete the required workspace fields.",
        ),
        (
            "add_queue_entry",
            json!({"workspaceId":7}),
            "Complete the required workspace fields.",
        ),
        (
            "remove_queue_entry",
            json!({"removeEntriesAbove":"true"}),
            "Use true or false for removing the entries above.",
        ),
        (
            "move_queue_entry",
            json!({}),
            "Choose a workspace to move before or the end of the queue.",
        ),
        (
            "move_queue_entry",
            json!({"beforeWorkspaceId":" "}),
            "Choose a workspace to move before or the end of the queue.",
        ),
        (
            "merge_queue_entry",
            json!({"ahead":-1}),
            "Give the number of entries ahead as a nonnegative whole number.",
        ),
        (
            "merge_queue_entry",
            json!({"ahead":1.5}),
            "Give the number of entries ahead as a nonnegative whole number.",
        ),
        (
            "merge_queue_entry",
            json!({"ahead":9_007_199_254_740_992_u64}),
            "Give the number of entries ahead as a nonnegative whole number.",
        ),
    ] {
        let result = mcp_input(tool, &fields);
        assert_eq!(
            result.err().map(|error| error.message()).as_deref(),
            Some(message),
            "{tool}: {fields}"
        );
    }
}
