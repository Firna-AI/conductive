//! Command names and the arguments reserved for their implementations.

use std::ffi::OsString;
use std::fmt;
use std::path::PathBuf;

use clap::{Args, Subcommand};

use crate::disk_command::DiskArgs;
use crate::update_command::UpdateArgs;

/// Command families served by the Conductive program.
#[derive(Debug, Subcommand)]
pub(crate) enum Command {
    /// Run agent sessions through the private SDK helper.
    Runner(RunnerArgs),
    /// Execute a private service record after the system manager changes user.
    #[command(hide = true)]
    ServiceExec {
        /// Private runtime launch record.
        record: PathBuf,
    },
    /// Relay port previews on the private socket.
    Relay,
    /// Serve workspace tools over MCP.
    Mcp(PendingArgs),
    /// Supply fresh GitHub credentials.
    GitCredential(PendingArgs),
    /// Stage or apply a sandbox software update.
    Update(UpdateArgs),
    /// Manage the disk hold and the runner's reserve. Requires root.
    Disk(DiskArgs),
    /// Manage workspaces.
    Workspaces(PendingArgs),
    /// Manage sessions.
    Sessions(PendingArgs),
    /// Read messages.
    Messages(PendingArgs),
    /// Manage sections.
    Sections(PendingArgs),
    /// List repositories.
    Repositories(PendingArgs),
    /// List models.
    Models(PendingArgs),
    /// Manage port previews.
    Previews(PendingArgs),
    /// Run a command on a connected Mac.
    Mac(PendingArgs),
    /// List secrets or run a command with approved secrets.
    Secrets(PendingArgs),
    /// Manage services on this cloud computer.
    Services(PendingArgs),
}

impl fmt::Display for Command {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        let name = match self {
            Self::Runner(_) => "runner",
            Self::ServiceExec { .. } => "service-exec",
            Self::Relay => "relay",
            Self::Mcp(_) => "mcp",
            Self::GitCredential(_) => "git-credential",
            Self::Update(_) => "update",
            Self::Disk(_) => "disk",
            Self::Workspaces(_) => "workspaces",
            Self::Sessions(_) => "sessions",
            Self::Messages(_) => "messages",
            Self::Sections(_) => "sections",
            Self::Repositories(_) => "repositories",
            Self::Models(_) => "models",
            Self::Previews(_) => "previews",
            Self::Mac(_) => "mac",
            Self::Secrets(_) => "secrets",
            Self::Services(_) => "services",
        };
        formatter.write_str(name)
    }
}

/// The runner itself, or one command for the running runner.
#[derive(Debug, Args)]
#[command(args_conflicts_with_subcommands = true)]
pub(crate) struct RunnerArgs {
    /// A command for the running runner. Without it, the runner itself runs.
    #[command(subcommand)]
    pub(crate) command: Option<RunnerCommand>,
    /// The process-start ID that a memory resume keeps. Only the runner's own relaunch sets it.
    #[arg(long, hide = true)]
    pub(crate) process_start_id: Option<String>,
}

/// Commands for the running runner of this cloud computer.
#[derive(Debug, Subcommand)]
pub(crate) enum RunnerCommand {
    /// Make the running runner read its settings again after a memory resume.
    ///
    /// The runner ends each live turn as stopped, reads the env file again in
    /// the same process, and connects again. Its service keeps running, so
    /// services and terminals keep running. The command fails when the runner
    /// cannot do this.
    MemoryResume,
}

/// Accept an unfinished command's arguments only to report its unavailability.
#[derive(Debug, Args)]
pub(crate) struct PendingArgs {
    #[arg(trailing_var_arg = true, allow_hyphen_values = true, hide = true)]
    arguments: Vec<OsString>,
}
