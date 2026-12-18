# Agent runner: the shared runner

Status: the shared runner in the program `conductive` is not built yet. [Milestone 8](../../plans/shared-agent-runner.md#milestone-8-worker-receiver-on-the-new-route) builds the receiver rules in the workspace. [Milestone 9](../../plans/shared-agent-runner.md#milestone-9-worker-turns-events-and-commands) builds the gateway address of each turn, the subagent lines, and the drop of the stats. [Milestone 10](../../plans/shared-agent-runner.md#milestone-10-the-shared-runtime-in-conductive-runner) builds the runner and the parts that stay the own parts of Conductive. [Milestone 11](../../plans/shared-agent-runner.md#milestone-11-services-on-the-new-connection) builds the services on its connection. [Milestone 12](../../plans/shared-agent-runner.md#milestone-12-release-parts-and-removal-of-the-old-runner) builds the release part of the agent programs.

This doc holds the requirements and the decisions in force for the shared
runner that the [agent runner](agent-runner.md) runs, and for the parts
that stay the own parts of Conductive. It belongs to
[Agent runner](agent-runner.md). The terms are those of the
[architecture doc](../architecture.md#terms). A shared runner decision
number, such as shared runner decision 1, names a decision of the change
that moves the runner to the shared runner of `Firna-AI/agent-runner`.

## What runs

- The runner of each release runs the shared runner of
  [`Firna-AI/agent-runner`](https://github.com/Firna-AI/agent-runner/blob/28ad3d809769ef96014f0bc1c6177854af1fd808/README.md)
  inside the program `conductive` (shared runner decision 1 C). It speaks
  the shared protocol, which
  [Runner protocol](https://github.com/Firna-AI/agent-runner/blob/28ad3d809769ef96014f0bc1c6177854af1fd808/docs/protocol.md)
  of that repository states.
- Reason: Conductive and Mokly then keep one runner and one protocol, so
  each fix and each new agent version needs one change.
- These ways were rejected:
  - The shared agent drivers alone, inside the Conductive runner. Only the
    drivers are then shared, and Conductive keeps its own runner and
    protocol.
  - The shared runner with a bridge in the sandbox that speaks version 2.
    Each event then passes two saved stages, and the bridge stays for good.
  - The receiver library of the shared runner as WebAssembly in the
    Worker. It needs an upstream rewrite and a Rust build in the Worker.
  - A receiver service in a container. It adds a service to run, and a
    second hop for each event.
- On `/v1/agent-runner`, the workspace applies the receiver rules of the
  shared protocol: the handshake, the confirms, the deduplication, a close
  of the connection at a gap, the command budget, the Stop admission, and
  the stream rotation.
- Each release runs one runner in every workspace. The Worker keeps no
  runner choice for each workspace (shared runner decision 2 A). A
  rollback is a newer release of the earlier code.
- Reason: this way has the smallest effort. One build with both runners
  and a choice for each workspace, and the new runner only in org images
  built after a set date, were rejected.
- The runner starts the agent programs `claude` and `codex` itself, as
  [Agents](agents-and-sessions.md#agents) says. A release part holds both
  programs.
- Each turn names the gateway address of its agent, as
  [Addresses](model-gateway.md#addresses) says.
- The workspace stores no machine stats that the runner sends, such as its
  CPU, memory, and disk use. Reason: no feature shows them, so the app
  keeps no new personal data.
- The chat shows each subagent thread of the shared runner only as the
  call line and the progress line of its parent call, as
  [Subagents and background commands](subagents-and-background-commands.md)
  says.

## What stays the own parts of Conductive

These parts run beside the shared runner:

- The [file server](file-server.md), the preview relay, and the
  [services](services.md). Reason: they need the repository folder, not
  the turns.
- On `/v1/agent-runner`, the service messages also travel on the runner
  connection outside the numbered events, as
  [Service reports](service-reports.md) says.
- The updater of the [sandbox software](sandbox-software.md#updates).
  The updater of the shared runner stays off. Reason: an older runner
  can reach a new runner only through the updater of Conductive.
- The Git credential helper, which gives Git and the GitHub CLI a GitHub
  token, also outside a turn. The runner gives its agents no Git helper
  of the shared runner. Reason: the GitHub CLI must work outside turns,
  and that helper gives no token outside a turn.
- Commands with secrets, through the agent tools and the Worker routes,
  as [Secret requests](secret-requests.md) says. The runner offers its
  agents no secret tool of its own, and no secret value crosses the
  runner connection. Reason: the secret runs of the shared runner send
  each value over that connection, and they need a cgroup setup that the
  sandboxes may lack.
- The workspace MCP server of the [agent tools](agent-tools.md), which
  each turn gives its agent with the context of that turn.
