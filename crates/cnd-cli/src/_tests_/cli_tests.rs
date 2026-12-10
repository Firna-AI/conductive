//! Command parsing for the implemented relay and runner.

use clap::Parser;
use cnd_cli::runner_reload::relaunch::PROCESS_START_ID_OPTION;

use crate::cli::Cli;
use crate::command::{Command, RunnerArgs, RunnerCommand};

#[test]
fn runner_takes_the_memory_resume_command_or_the_id_that_its_relaunch_keeps() {
    let service = Cli::try_parse_from(["conductive", "runner"]);
    assert!(
        matches!(
            service.map(|cli| cli.command),
            Ok(Command::Runner(RunnerArgs {
                command: None,
                process_start_id: None,
            }))
        ),
        "service start"
    );
    let resume = Cli::try_parse_from(["conductive", "runner", "memory-resume"]);
    assert!(
        matches!(
            resume.map(|cli| cli.command),
            Ok(Command::Runner(RunnerArgs {
                command: Some(RunnerCommand::MemoryResume),
                process_start_id: None,
            }))
        ),
        "memory-resume"
    );
    let relaunch = Cli::try_parse_from(["conductive", "runner", PROCESS_START_ID_OPTION, "kept"]);
    assert!(
        matches!(
            relaunch.map(|cli| cli.command),
            Ok(Command::Runner(RunnerArgs {
                command: None,
                process_start_id: Some(id),
            })) if id == "kept"
        ),
        "relaunch"
    );
}

#[test]
fn relay_uses_the_private_socket_without_address_options() {
    let cli = Cli::try_parse_from(["conductive", "relay"]);
    assert!(cli.is_ok());
    let error = Cli::try_parse_from(["conductive", "relay", "--port", "7682"]).err();
    assert_eq!(
        error.map(|value| value.kind()),
        Some(clap::error::ErrorKind::UnknownArgument)
    );
}
