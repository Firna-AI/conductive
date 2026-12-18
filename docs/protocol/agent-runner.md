# Agent runner

Status: the route `/v1/agent-runner` is not built yet. [Milestone 8](../../plans/shared-agent-runner.md#milestone-8-worker-receiver-on-the-new-route) builds the route in the workspace. [Milestone 9](../../plans/shared-agent-runner.md#milestone-9-worker-turns-events-and-commands) builds its turns, events, and commands. [Milestone 10](../../plans/shared-agent-runner.md#milestone-10-the-shared-runtime-in-conductive-runner) builds the runner that connects on it.

This doc holds the requirements and the decisions in force for the agent
runner, our program in each sandbox. It covers the connection of the
runner, its turns, the shared runner, what an out-of-memory kill ends, the
background work of Claude turns, its reports of the listening ports and of
the skills, its reads of one skill, the repair of lost workspace updates,
and the warnings of the Worker about the runner.
[Agent runner: events and refusals](runner-events.md) gives its events
and their limits. It
belongs to
[Chat and events](chat-and-events.md), which covers the agents, the
sessions, what the chat shows, and the events. The terms are those of the
[architecture doc](../architecture.md#terms). A decision number names a
dated record, as [Decision numbers](../architecture.md#decision-numbers)
says. A gateway decision number names a decision of the change that adds
the [model gateway](model-gateway.md), as that doc says. A background work
decision number, such as background work decision 1, names a decision of
the change that keeps a turn open for background work.
[Services](services.md) gives the named programs that run outside every
turn, in units of their own.

## The agent runner

- The runner starts with the sandbox, and starts again at each cold boot.
  A memory stop keeps it running, and it reads its settings again at the
  resume, as [A memory resume](startup-script-and-env-vars.md#a-memory-resume)
  says.
- The runner opens one outbound WebSocket to the Durable Object of its
  workspace, on `api.conductive.build`, the hostname for machines. It
  proves itself with the workspace token.
- A runner of the shared protocol connects at `/v1/agent-runner`. A
  runner of runner protocol version 2 connects at `/v1/runner`.
- Each rule of this doc holds on both routes, unless the rule names one
  route.
- The runner connection carries a protocol version.
  [Runner versions](version-pins.md#runner-versions) states which versions
  each route accepts, and what a refused runner and its turns get.
  [The version pin](version-pins.md#the-version-pin) states the lowest
  version that each workspace accepts on the version 2 route.
- Each hello of the runner also carries the process-start ID of its
  runner start, for the warnings of the Worker, as
  [Process starts](runner-warnings.md#process-starts) says.
- The `hello` fields below, and each `hello` field of version 2 that
  another doc names, belong to the `/v1/runner` route. On
  `/v1/agent-runner`, the runner offers each such feature as a capability
  of the shared protocol or as an extension of Conductive. The workspace
  uses such a feature only when its `welcome` accepts it.
- Each hello of a runner whose
  [file server](file-server.md) listens also carries
  `fileServer: true`. Any other hello announces no file server, also the
  hello of an older runner, which sends no such field. A `fileServer`
  value of another type does not refuse the hello.
- The field needs no new protocol version, so the runner protocol version
  stays 2. Reason: the hello already announces the login kinds that the
  runner supports.
- Each hello of a runner that gives
  [change notes](capabilities-agents.md#where-the-note-goes) to its agents
  also carries `capabilityNotices: true`. Any other hello announces no
  change notes, also the hello of an older runner. A value of another type
  does not refuse the hello. This field needs no new protocol version
  either.
- The Worker sends change notes only to a runner that announces them.
- Each hello of a runner that answers `skill.read` also carries
  `skillReads: true`, as [Skill reads](skill-tabs.md#skill-reads) says.
  Any other hello announces no skill reads, also the hello of an older
  runner. A value of another type does not refuse the hello. This field
  needs no new protocol version either.
- A hello and a welcome can also agree on changes deltas, each with
  `changesDeltas: true`, as [The agreement](changes-deltas.md#the-agreement)
  says. This field needs no new protocol version either.
- Each build of the org image installs the newest runner. Each sandbox then
  updates its runner itself, at a later start or when its workspace is
  idle, as [Updates](sandbox-software.md#updates) says. Reason: a fix of
  the runner then reaches each sandbox with no new workspace.
- A sandbox runs its older runner until its update applies. A stopped
  sandbox can also resume weeks later with an old runner.
- A connection to the runner through a Boat port address was rejected,
  because it ties the runner to Boat.
- The runner numbers each event, and keeps it until the Durable Object
  confirms it.
- A dropped connection loses no event. A resent event shows once.
- [Agent runner: events and refusals](runner-events.md) states the
  limits of each event, the data of a turn end, and the refusal of an
  event.
- The Durable Object forwards each message, each message during a turn,
  each interrupt, and each change of the model, the effort, or the fast
  mode to the runner.
- Each turn also brings a turn token for the login of its session, as
  [The turn token](model-gateway.md#the-turn-token) says.
  No command carries the agent login itself, as
  [Agent logins in a sandbox](isolation.md#agent-logins-in-a-sandbox)
  says.
- A turn on a Claude own endpoint login also asks the runner for a prompt
  cache of 1 hour, as
  [How the agents reach the gateway](model-gateway.md#how-the-agents-reach-the-gateway)
  says. A runner that does not support this request ignores it. Claude
  then asks for the default cache of about 5 minutes.
- Each turn also asks the runner for the fast mode of its choice. A runner
  that does not support fast mode ignores it, and the turn runs at standard
  speed, as [Fast mode](fast-mode.md#the-requests-of-the-agents) says.
- Each turn also brings the capabilities of its session, for the agent
  instructions of a new session, as
  [The capabilities](agent-instructions-changes.md#the-capabilities) says.
- Each turn that the runner accepts gets exactly one end: `turn.completed`
  or `turn.failed`. This holds also when Stop, a shutdown, or a crash of
  the runner comes before the agent starts.
- The runner keeps a record of each accepted turn across a crash and a
  restart, until the workspace confirms the end of the turn. The workspace
  sends no turn or message command for a turn after it stores the end of
  that turn.
- After a failed file transfer or file check ends a running turn, the
  workspace can still send Stop for that turn, to cancel the agent. That
  turn still shows as failed. Reason: the failure in
  [The transfer](attachment-transfers.md#the-transfer) ends the turn at
  once, with no new wait for the agent.
- At a shutdown, the runner sends a stopped end for each accepted turn that
  has no end. After a restart, it does the same for each turn that it
  accepted before the restart. It starts no agent for such a turn.
- A resent turn command or Stop that finds the record of its turn starts
  nothing and sends no second end.
- A Stop of a turn that the runner does not know gets one stopped end. The
  runner keeps a record of that turn too.
- Reason: work that Stop or a shutdown ended must not run later. A list of
  waiting turns only in memory was rejected, because a crash loses it, and
  the resent turn then runs.
- When a read of the repository or a save by the runner fails during a
  step, the runner still ends that step (decision 109):
  - A turn that cannot start ends with `turn.failed` and its cause.
  - A turn whose changed files the runner cannot read ends with
    `filesUnavailable: true`.
  - After a connect, a failed scan of the repository does not stop
    `runner.ready`. The runner sends `files.unavailable` first, as
    [Files and changes](workspace-tools.md#files-and-changes)
    says. It then accepts commands.
- Reason: one failed read must not leave a turn running with no agent, or
  the chat in its starting state. An exit of the runner after such a
  failure was rejected, because it loses each running turn, and a lasting
  failure repeats the exit.
- The runner also reports the file tree and the changes of its workspace,
  within the limits that [File reports](file-reports.md#report-limits)
  states, and reads files and diffs on request, as
  [Files and changes](workspace-tools.md#files-and-changes) says.
  File results are not part of the chat history.

## The shared runner

[Agent runner: the shared runner](shared-runner.md) states the shared
runner of `Firna-AI/agent-runner` that the runner runs, and the parts
that stay the own parts of Conductive.

## Out of memory

[Out of memory](out-of-memory.md) states what an out-of-memory kill in
the sandbox ends, and its risks.

## Background work

[Background work](background-work.md#background-work) states when a Claude
turn stays open for background work, and when it ends.

### The note

[The note](background-work.md#the-note) states the note that the agent
gets about its live work.

### The time limit

[The time limit](background-work.md#the-time-limit) states the limit of
the wait of a turn, and its end at the limit.

## Listening ports

The [listening-port requirements](listening-ports.md) give the scanner,
its labels, its limits, and its full reports.

## Skills report

[The skills report](skill-mentions.md#the-skills-report) gives the skill
folders of each agent, the limits of the report, the filter of
credentials, and when the runner sends the report.

## Skill reads

[Skill reads](skill-tabs.md#skill-reads) gives the `skill.read` command
that reads the text of one skill for a skill tab, its result
`skill.read.result`, and its errors.

## Lost workspace updates

The [lost-update requirements](lost-workspace-updates.md) give the reports
that belong to no session, the repair request after a refused update, and
the notice of a failed repair.

## Runner warnings

The [runner warning requirements](runner-warnings.md) give the warnings of
the Worker for each runner connection, for its end, and for each turn end
with no Stop request. They also give the process-start ID that the runner
sends for these warnings.
