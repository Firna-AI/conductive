//! Parse commands without reading runtime credentials.

use clap::Parser;

use crate::command::{Command, RunnerCommand};
use crate::disk_command;
use crate::error::{Error, Result};
use crate::release;
use crate::resume_command;
use crate::runner_command;
use crate::sandbox_command;
use crate::service_command;
use crate::update_command;

/// Arguments for the Conductive program.
#[derive(Debug, Parser)]
#[command(
    name = "conductive",
    version = release::VERSION,
    about = "Conductive cloud computer commands",
    after_long_help = cnd_tools::cli::HELP
)]
pub(crate) struct Cli {
    #[command(subcommand)]
    command: Command,
}

impl Cli {
    /// Run supported commands and report unavailable command families.
    pub(crate) async fn execute(self) -> Result<()> {
        let _parts = release::parts()?;
        if let Command::Update(arguments) = self.command {
            return update_command::execute(arguments).await;
        }
        if let Command::Disk(arguments) = self.command {
            return disk_command::execute(arguments);
        }
        if let Command::Runner(arguments) = self.command {
            return match arguments.command {
                Some(RunnerCommand::MemoryResume) => resume_command::execute().await,
                None => runner_command::execute(arguments.process_start_id).await,
            };
        }
        if let Command::ServiceExec { record } = self.command {
            return service_command::execute(record).await;
        }
        if let Command::Relay = self.command {
            return sandbox_command::relay().await;
        }
        Err(Error::NotAvailable {
            command: self.command,
        })
    }
}

#[cfg(test)]
#[path = "_tests_/cli_tests.rs"]
mod cli_tests;
