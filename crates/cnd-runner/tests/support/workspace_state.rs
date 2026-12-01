//! Recorded workspace traffic and controls for the in-memory endpoint.

use std::collections::{BTreeMap, BTreeSet};

use cnd_runner::error::Result;
use cnd_runner_interface::runner_handshake::{RunnerEventEnvelope, RunnerToWorkspace};
use tokio::sync::oneshot;

/// The runner message to hold when it reaches the socket sender.
#[derive(Clone, Copy)]
pub(crate) enum SendKind {
    /// The initial runner hello.
    Hello,
    /// One numbered event envelope.
    Event,
}

/// Traffic and controls shared by the workspace endpoint and its sockets.
pub(crate) struct State {
    /// Messages received on all sockets.
    pub received: Vec<RunnerToWorkspace>,
    /// Events accepted into the workspace stream.
    pub events: Vec<RunnerEventEnvelope>,
    /// Event numbers refused by the workspace.
    pub refusals: Vec<u64>,
    /// Send a confirmation after processing an event.
    pub confirm: bool,
    /// Answer each hello with a welcome.
    pub welcome: bool,
    /// Tool-detail capability sent in welcome.
    pub complete_tool_details: Option<bool>,
    /// Service capability sent in welcome.
    pub services: Option<bool>,
    /// Discard the next event before updating the cursor.
    pub drop_next: bool,
    /// Event numbers to refuse.
    pub refuse: BTreeSet<u64>,
    /// Number of calls to the workspace connector.
    pub connect_attempts: usize,
    /// Fail the next connect before opening a socket.
    pub fail_next_connect: bool,
    /// Pause the next call to the connector until the test supplies its result.
    pub hold_next_connect: Option<oneshot::Receiver<Result<()>>>,
    /// Number of socket closes that finished.
    pub closed_sockets: usize,
    /// Whether the endpoint answers each Ping with a Pong.
    pub answer_pings: bool,
    /// Number of Pings written to the endpoint.
    pub pings: usize,
    /// Pause the next send of this kind while it holds the socket sender.
    pub hold_next_send: Option<(SendKind, oneshot::Receiver<Result<()>>)>,
    /// Number of move refusals that tried to acquire a socket sender.
    pub move_refusal_attempts: usize,
    /// Number of closes that reached the socket sender.
    pub close_attempts: usize,
    /// Keep the next socket close pending.
    pub stall_next_close: bool,
    /// Latest event accepted in each runner stream.
    pub(super) cursors: BTreeMap<String, u64>,
}

impl Default for State {
    fn default() -> Self {
        Self {
            received: vec![],
            events: vec![],
            refusals: vec![],
            confirm: false,
            welcome: true,
            complete_tool_details: None,
            services: None,
            drop_next: false,
            refuse: BTreeSet::new(),
            connect_attempts: 0,
            fail_next_connect: false,
            hold_next_connect: None,
            closed_sockets: 0,
            answer_pings: true,
            pings: 0,
            hold_next_send: None,
            move_refusal_attempts: 0,
            close_attempts: 0,
            stall_next_close: false,
            cursors: BTreeMap::new(),
        }
    }
}

impl State {
    /// Take the control only for a send of the chosen kind.
    pub(super) fn take_held_send(
        &mut self,
        message: &RunnerToWorkspace,
    ) -> Option<oneshot::Receiver<Result<()>>> {
        let (kind, _) = self.hold_next_send.as_ref()?;
        if matches!(
            (kind, message),
            (SendKind::Hello, RunnerToWorkspace::RunnerHello(_))
                | (SendKind::Event, RunnerToWorkspace::RunnerEventEnvelope(_))
        ) {
            self.hold_next_send.take().map(|(_, held)| held)
        } else {
            None
        }
    }
}
