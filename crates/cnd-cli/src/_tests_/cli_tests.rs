//! Top-level command help and dispatch.

use clap::{CommandFactory, Parser};

use crate::cli::Cli;
use crate::tool_command;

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

#[test]
fn advertises_and_dispatches_merge_queue_command_groups() {
    let help = Cli::command().render_help().to_string();
    for (group, verb) in [("merge-queues", "list"), ("queue-entries", "move")] {
        assert!(
            tool_command::selected(&[group.into(), verb.into()]),
            "{group} did not reach the workspace tools"
        );
        assert!(
            help.lines()
                .any(|line| line.split_whitespace().next() == Some(group)),
            "{group} is missing from top-level help"
        );
    }
}
