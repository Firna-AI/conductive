//! Tool command groups and allowed CLI options.

use crate::call::Name;
use crate::error::{Error, InputError, Result};

/// Resolve the public CLI spelling of a tool.
pub(crate) fn name(group: &str, verb: &str) -> Result<Name> {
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
        ("merge-queues", "list") => Name::ListMergeQueues,
        ("queue-entries", "add") => Name::AddQueueEntry,
        ("queue-entries", "remove") => Name::RemoveQueueEntry,
        ("queue-entries", "move") => Name::MoveQueueEntry,
        ("queue-entries", "merge") => Name::MergeQueueEntry,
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
        ("workspaces", _) => return Err(Error::Input(InputError::WorkspaceCommand)),
        ("sessions", _) => return Err(Error::Input(InputError::SessionCommand)),
        ("mac", _) => return Err(Error::Input(InputError::MacCommand)),
        _ => return Err(Error::Input(InputError::Unknown)),
    })
}

/// List the option names accepted by the tool's CLI command.
pub(crate) fn options(name: Name) -> Vec<&'static str> {
    let options = match name {
        Name::ListSecrets | Name::RunWithSecrets => "",
        Name::CreateWorkspace => {
            "repository message message-file agent model effort fast section parent name first-session-title request-id start-branch base-branch"
        }
        Name::ListWorkspaces => {
            "owner parent state repository query updated-since archived removed limit offset"
        }
        Name::GetWorkspace | Name::ArchiveWorkspace | Name::ListPreviews | Name::AddQueueEntry => {
            "workspace"
        }
        Name::RenameWorkspace => "workspace name",
        Name::MoveWorkspace => "workspace section parent top-level",
        Name::ListMergeQueues => "repository",
        Name::RemoveQueueEntry => "workspace remove-entries-above",
        Name::MoveQueueEntry => "workspace before end",
        Name::MergeQueueEntry => "workspace ahead",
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
