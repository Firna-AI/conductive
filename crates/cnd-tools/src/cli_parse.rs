//! CLI option decoding, including values that start with a dash.

use serde_json::{Map, Value};

use crate::call::Name;
use crate::cli_secrets;
use crate::cli_values::{self, field, number};
use crate::error::{Error, InputError, Result};
use crate::services;

pub(crate) struct Arguments {
    pub(crate) name: Name,
    pub(crate) fields: Map<String, Value>,
    pub(crate) message_path: Option<String>,
    pub(crate) command: Option<Vec<String>>,
}

pub(crate) fn help(args: &[String]) -> bool {
    if args.is_empty() {
        return true;
    }
    if matches!(args[0].as_str(), "images" | "secrets") {
        return cli_values::help(args);
    }
    if args[0] == "services" {
        return services::cli::help(args);
    }
    if args.first().is_none_or(|value| value != "sessions") {
        return args.iter().any(|value| value == "--help");
    }
    let mut i = 2;
    while i < args.len() {
        if args[i] == "--help" {
            return true;
        }
        i += if args[i] == "--stop-running-turn" || args[i].contains('=') {
            1
        } else {
            2
        };
    }
    false
}

fn name(group: &str, verb: &str) -> Result<Name> {
    Ok(match (group, verb) {
        ("workspaces", "list") => Name::ListWorkspaces,
        ("workspaces", "get") => Name::GetWorkspace,
        ("workspaces", "create") => Name::CreateWorkspace,
        ("workspaces", "rename") => Name::RenameWorkspace,
        ("workspaces", "move") => Name::MoveWorkspace,
        ("workspaces", "archive") => Name::ArchiveWorkspace,
        ("repositories", "list") => Name::ListRepositories,
        ("sections", "list") => Name::ListSections,
        ("sections", "create") => Name::CreateSection,
        ("sections", "delete") => Name::DeleteSection,
        ("models", "list") => Name::ListModels,
        ("sessions", "list") => Name::ListSessions,
        ("sessions", "get") => Name::GetSession,
        ("sessions", "read") => Name::ReadSession,
        ("sessions", "create") => Name::CreateSession,
        ("sessions", "send") => Name::SendMessage,
        ("sessions", "rename") => Name::RenameSession,
        ("sessions", "close") => Name::CloseSession,
        ("sessions", "stop") => Name::StopSession,
        ("sessions", "watch") => Name::WatchSession,
        ("messages", "get") => Name::GetMessage,
        ("previews", "list") => Name::ListPreviews,
        ("previews", "open") => Name::OpenPreview,
        ("previews", "close") => Name::ClosePreview,
        ("mac", "run") => Name::RunMacCommand,
        ("images", "generate") => Name::GenerateImage,
        ("workspaces", _) => return Err(Error::Input(InputError::WorkspaceCommand)),
        ("sessions", _) => return Err(Error::Input(InputError::SessionCommand)),
        ("mac", _) => return Err(Error::Input(InputError::MacCommand)),
        ("images", _) => return Err(Error::Input(InputError::ImageOptions)),
        _ => return Err(Error::Input(InputError::Unknown)),
    })
}

fn options(name: Name) -> Vec<&'static str> {
    let options = match name {
        Name::ListSecrets | Name::RunWithSecrets => "",
        Name::GenerateImage => "prompt model size quality reference out",
        Name::CreateWorkspace => {
            "repository message message-file agent model effort fast section parent name first-session-title request-id start-branch base-branch"
        }
        Name::ListWorkspaces => {
            "owner parent state repository query updated-since archived removed limit offset"
        }
        Name::GetWorkspace | Name::ArchiveWorkspace | Name::ListPreviews => "workspace",
        Name::RenameWorkspace => "workspace name",
        Name::MoveWorkspace => "workspace section parent top-level",
        Name::ListSessions => "workspace limit offset",
        Name::ReadSession => "workspace session detail start-line start-offset",
        Name::CreateSession => {
            "workspace message message-file title agent model effort fast request-id"
        }
        Name::SendMessage => {
            "workspace session message message-file agent model effort fast request-id"
        }
        Name::GetSession | Name::StopSession => "workspace session",
        Name::WatchSession => "workspace session turn-id",
        Name::RenameSession => "workspace session title",
        Name::CloseSession => "workspace session stop-running-turn",
        Name::GetMessage => "workspace session message-id",
        Name::CreateSection => "name",
        Name::DeleteSection => "section",
        Name::OpenPreview => "workspace port",
        Name::ClosePreview => "workspace preview",
        Name::RunMacCommand => {
            "command folder reason timeout-seconds longer-timeout-reason request-id"
        }
        Name::ListRepositories | Name::ListSections | Name::ListModels => "",
    };
    options.split_whitespace().collect()
}

pub(crate) fn parse(args: &[String]) -> Result<Arguments> {
    if args.first().is_some_and(|group| group == "secrets") {
        return cli_secrets::parse(args);
    }
    let invalid = match args.first().map(String::as_str) {
        Some("sessions") => InputError::SessionOptions,
        Some("images") => InputError::ImageOptions,
        _ => InputError::Command,
    };
    if args.len() < 2 {
        return Err(Error::Input(invalid));
    }
    let parsed_name = name(&args[0], &args[1]);
    let name = parsed_name
        .as_ref()
        .copied()
        .unwrap_or(match args[0].as_str() {
            "workspaces" => Name::GetWorkspace,
            "sessions" | "messages" => Name::GetSession,
            "previews" => Name::ListPreviews,
            "mac" => Name::RunMacCommand,
            _ => Name::ListModels,
        });
    let allowed = options(name);
    let mut fields = Map::new();
    let mut reference = Vec::new();
    let mut i = 2;
    while i < args.len() {
        let Some(option) = args[i].strip_prefix("--") else {
            return Err(Error::Input(invalid));
        };
        let (key, inline) = match option.split_once('=') {
            Some((key, value)) => (key, Some(value)),
            None => (option, None),
        };
        if !allowed.contains(&key) {
            return Err(Error::Input(invalid));
        }
        if key == "stop-running-turn" || key == "top-level" {
            if inline.is_some() {
                return Err(Error::Input(invalid));
            }
            fields.insert(field(key), Value::Bool(true));
            i += 1;
            continue;
        }
        let value = if let Some(value) = inline {
            value
        } else {
            i += 1;
            args.get(i).ok_or(Error::Input(invalid))?
        };
        let value = Value::String(value.into());
        if key == "reference" {
            reference.push(value);
        } else {
            fields.insert(field(key), value);
        }
        i += 1;
    }
    if !reference.is_empty() {
        fields.insert("reference".into(), Value::Array(reference));
    }
    let name = parsed_name?;
    let message_path = fields
        .remove("messageFile")
        .and_then(|value| value.as_str().map(String::from));
    if message_path.is_some() && fields.contains_key("message") {
        return Err(Error::Input(InputError::MessageConflict));
    }
    if message_path
        .as_ref()
        .is_some_and(|path| path.trim().is_empty())
    {
        return Err(Error::Input(InputError::Required));
    }
    if let Some(value) = fields.remove("message") {
        fields.insert(
            if name == Name::SendMessage {
                "text"
            } else {
                "firstMessage"
            }
            .into(),
            value,
        );
    }
    if name != Name::GenerateImage && (fields.contains_key("agent") || fields.contains_key("model"))
    {
        let mut model = Map::new();
        if let Some(value) = fields.remove("agent") {
            model.insert("agent".into(), value);
        }
        if let Some(value) = fields.remove("model") {
            model.insert("model".into(), value);
        }
        fields.insert("model".into(), Value::Object(model));
    }
    for key in [
        "limit",
        "offset",
        "updatedSince",
        "startLine",
        "startOffset",
        "port",
        "timeoutSeconds",
    ] {
        if let Some(Value::String(value)) = fields.get(key) {
            let number = number(value);
            fields.insert(key.into(), number);
        }
    }
    if let Some(Value::String(value)) = fields.get("fast") {
        let value = match value.as_str() {
            "true" => true,
            "false" => false,
            _ => return Err(Error::Input(InputError::Fast)),
        };
        fields.insert("fast".into(), Value::Bool(value));
    }
    for (key, error) in [
        ("archived", InputError::Archived),
        ("removed", InputError::Removed),
    ] {
        if let Some(Value::String(value)) = fields.get(key) {
            let value = match value.as_str() {
                "true" => true,
                "false" => false,
                _ => return Err(Error::Input(error)),
            };
            fields.insert(key.into(), Value::Bool(value));
        }
    }
    if name == Name::CloseSession && !fields.contains_key("stopRunningTurn") {
        fields.insert("stopRunningTurn".into(), Value::Bool(false));
    }
    Ok(Arguments {
        name,
        fields,
        message_path,
        command: None,
    })
}
