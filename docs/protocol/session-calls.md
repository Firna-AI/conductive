# Session calls

Status: the switch for turns that no person typed in the session calls is not built yet. [The Worker milestone](../../plans/antigravity-agent.md#milestone-6-the-worker) builds it.

This doc holds the requirements and the decisions in force for the
session calls of the workspace tools. With these calls, an agent starts a
session, lists the sessions of a workspace, sends a message to a session,
and reads a session. [Session management](session-management.md) states
the calls that get, rename, close, and stop a session, and get a message.
[Session watches](session-watches.md) states the call that watches one
turn of a session.
This doc belongs to [Agent tools](agent-tools.md), which covers the
workspace tools, their other calls, and Mac commands. The terms are those
of the [architecture doc](../architecture.md#terms). A decision number
names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. An
Antigravity decision number names a decision of the change that adds the
Antigravity agent, as [Antigravity sign-in](antigravity-sign-in.md) says.
The [mockup catalogue](../mockups/catalogue.md) draws a message of these calls
at `app/workspace-links/sent-by`.

## Terms

- The calling workspace, the calling turn, the sender, a read, and a write
  are the terms of [Agent tool access](agent-tool-access.md#terms).
- **Tool message:** a message that `send_message` sends, or the first
  message of a `create_session` call or of a `create_workspace` call.
- **Live workspace:** a workspace that is not archived.

## The calls

| Call | MCP tool | CLI command | Route | Needs |
| --- | --- | --- | --- | --- |
| List the sessions of a workspace | `list_sessions` | `conductive sessions list` | `GET /v1/tools/workspaces/{workspaceId}/sessions` | The workspace token |
| Read a session | `read_session` | `conductive sessions read` | `GET /v1/tools/workspaces/{workspaceId}/sessions/{sessionId}/transcript` | The workspace token |
| Start a session | `create_session` | `conductive sessions create` | `POST /v1/tools/workspaces/{workspaceId}/sessions` | An active turn |
| Send a message | `send_message` | `conductive sessions send` | `POST /v1/tools/workspaces/{workspaceId}/sessions/{sessionId}/messages` | An active turn |
| Get a session | `get_session` | `conductive sessions get` | `GET /v1/tools/workspaces/{workspaceId}/sessions/{sessionId}` | The workspace token |
| Get a message | `get_message` | `conductive messages get` | `GET /v1/tools/workspaces/{workspaceId}/sessions/{sessionId}/messages/{messageId}` | The workspace token |
| Rename a session | `rename_session` | `conductive sessions rename` | `POST /v1/tools/workspaces/{workspaceId}/sessions/{sessionId}/rename` | An active turn |
| Close a session | `close_session` | `conductive sessions close` | `POST /v1/tools/workspaces/{workspaceId}/sessions/{sessionId}/close` | An active turn |
| Stop a session | `stop_session` | `conductive sessions stop` | `POST /v1/tools/workspaces/{workspaceId}/sessions/{sessionId}/stop` | An active turn |
| Watch a session | `watch_session` | `conductive sessions watch` | `POST /v1/tools/workspaces/{workspaceId}/sessions/{sessionId}/watch` | An active turn |

- Both workspace tools give the ten calls. Their routes are on
  `api.conductive.build`, as the routes of the other calls are.
- Each call takes a workspace ID. A call without one names the calling
  workspace.
- Each call except `list_sessions` and `create_session` also takes a
  session ID. A [session link](agents-and-sessions.md#session-links) holds
  both IDs.
- Reason: a `Sent by:` line gives a session link, and the lists give the
  IDs.
- An unknown session, or a session of another workspace, gets HTTP 404
  with the error code `session_not_found`.
- Each reply gives the session link of each session that it names, as the
  workspace replies give workspace links. Reason: an agent can then point
  to a session that it started.
- The reads also reach an archived workspace, also a
  [removed one](workspace-life.md#removed-workspaces), and a closed
  session, as a copy of a transcript does. Each write refuses an archived
  workspace with HTTP 409 and the error code `workspace_archived`.
  Reason: the chat of an archived workspace is read-only.
- `create_session` and `send_message` take an optional request ID. A
  repeat of such a write with the same request ID gives the result of the
  first write, as a repeated message of the app does.
- The accepted session, message, choice, and turn stay the same on a
  repeat. The workspace state and the start information describe the
  current request. Reason: a retry can then follow a start without adding
  another message.
- Without a request ID, the tool makes one. Reason: a retry after a lost
  reply then adds no second session and no second message.

## Reach

- Each session call reaches each workspace of the org of the calling
  workspace, and no workspace of another org (decision 257).
  [Reach](agent-tool-access.md#reach) states this rule for every call of
  the workspace tools, with the smaller reaches that were rejected.

## Tokens and turns

- The reads need only the workspace token. The writes need an active
  turn, as a create call does (decision 257).
  [Tokens and turns](agent-tool-access.md#tokens-and-turns) states the
  rule and its error.

## The sender

- A write acts for the sender of the calling turn. That member starts each
  new session and sends each tool message.
  [The sender](agent-tool-access.md#the-sender) states how the Worker
  finds and checks that member.
- When a tool message starts a new turn, the GitHub token and the Mac
  requests of that turn belong to that member.
- A tool message that joins a running turn keeps the stored sender of that
  turn. So it changes neither the GitHub token nor the Mac of that turn, as
  [Access](message-lines.md#access) says for each message that joins
  a turn.
- An approval of each tool message by a member was rejected, because the
  delegated work would then stop while no member answers.

## List the sessions

- `list_sessions` gives each session of one workspace, also each closed
  session.
- Each entry gives these facts of its session:
  - the session ID and the session link
  - the title
  - the agent, the model, the effort, and fast mode
  - the starter
  - the state
  - whether the session is closed
- The state is one of these:
  - `running`: the session has a turn that runs or waits, also a turn that
    waits for the cloud computer
  - `failed`: the newest turn of the session failed
  - `idle`: every other case, such as after a turn that Stop ended
- The reply also gives the state of the workspace, as a workspace list
  call gives it.
- Reason: every member already sees these facts, and the state of the
  workspace shows a stop.
- A list whose entries also give the newest answer of each session was
  rejected (decision 258). Each list would read the history of each
  session, and the entries would get long.
- The list gives the sessions in the order of their start, the oldest
  first.
- The list can take a limit of 1 to 100, and an offset, as
  [List the workspaces](workspace-calls.md#list-the-workspaces) says for
  the workspace list. A reply with a limit says whether more sessions
  follow. Without a limit or an offset, the list gives every session.
  Reason: existing callers keep working.

## Read a session

- `read_session` gives the text of one session that a copy from its tab
  menu gives (decision 258).
  [Reads by agents](transcript-routes.md#reads-by-agents) states the
  text, its two kinds, and the part of a long text that a read gives.
- Reason: an agent that hands out work needs the answer to go on, and a
  copy already gives the chat of a session as text.
- These ways were rejected:
  - No read. A person would then copy each answer back to the agent.
  - A send that waits for the end of its turn, and a read that waits for
    the end of a turn. A turn longer than the wait still needs another way
    to get its answer.
  - A rule that an agent sends its result back to the session of a
    `Sent by:` line. The result then depends on that agent, and two agents
    can answer each other without end.

## Start a session

- `create_session` takes the workspace, an optional model with its effort
  and its [fast mode](fast-mode.md), an optional title, an optional first
  message, and an optional request ID.
- The model chooses the agent of the session, as in a create call.
- Without a model or an effort, the call uses the saved default of the
  sender. Without a saved default, it uses the default choice of the app.
- Reason: the sender is the starter of the new session, and "+" also uses
  the own choice of the member.
- Fast mode is off unless the call turns it on, also with the saved
  default. Reason: an agent then spends a login at the higher price of fast
  mode only when its call asks for it.
- The sender is the starter of the new session (decision 105). So the new
  session takes the default login of the sender, as
  [The default login](org-logins.md#the-default-login) says.
- On a Gemini model, the first message runs on the Google sign-in of the
  sender only while the switch for turns that no person typed of that
  sign-in is on (Antigravity decision 10 D). Otherwise the call gets a
  refusal. Without a model, a Gemini default then gives way to the default
  choice of the app.
  [While the switch is off](antigravity-unattended-turns.md#while-the-switch-is-off)
  states both.
- The title follows the name rule of a create call, as
  [Names from the workspace tools](tool-names.md) says. A title that is
  blank after the rule counts as no title.
- A first message follows the rules of [Send a message](#send-a-message).
- A call without a first message makes an empty session, as "+" does. It
  starts no turn and no cloud computer. Reason: an empty session carries
  no work.
- The reply gives the new session with its link. With a first message, it
  also gives that message and its turn.

## Send a message

- `send_message` takes the workspace, the session, the text, an optional
  model with its effort, an optional fast mode, and an optional request ID.
- Without a model, the message keeps the current model and effort of the
  session. A model of the other agent gets the refusal of the session
  route, because a session keeps its agent.
- Without fast mode in the call, the message keeps the fast mode of the
  session. A model without fast mode turns it off, as in the model menu.
- A tool message carries no files, so its text must hold more than white
  space. Reason: a file needs an upload from a device.
- A tool message follows the rules of
  [Messages](messages-and-attachments.md#messages), as a message of its
  sender does. So it joins a running turn. It opens a new session when the
  sender cannot use the login of the session.
- A tool message to another session that would run on a Google sign-in
  gets a refusal while the switch for turns that no person typed of that
  sign-in is off, as
  [While the switch is off](antigravity-unattended-turns.md#while-the-switch-is-off)
  says (Antigravity decision 10 D).
- A closed session gets HTTP 409 with the error code `session_closed`.
- The reply gives the message, its turn, and the session that took it,
  with the link of that session.
- The reply comes at once. A tool message to a workspace that does not run
  waits there for its cloud computer, as each message does. It also starts
  that cloud computer, as
  [Stop and resume](workspace-life.md#stop-and-resume) says (decision
  260).
- Reason: a start can take minutes, and the workspace already keeps the
  message.
- When a start check fails after acceptance, the reply keeps the accepted
  message. It also gives the workspace state and the existing error code
  and message of that check. A repeat keeps that acceptance and can try
  the start again under the same rules as an open.

## Watch a session

[Session watches](session-watches.md) states the call that watches one
turn of a session, and the wake that tells the calling session of its end.

## The `Sent by:` line

[The `Sent by:` line](sent-by-line.md) states the line that ends the
text of each tool message, with the session link of the calling turn.

## No limit

- The app sets no limit of its own on the sessions and the tool messages
  that agents make (decision 262). A member stops a loop with Stop.
- Reason: an agent does not answer without end unless an instruction tells
  it to. The app sets no limit on the workspaces that agents create either
  (decision 8).
- A limit on the length of a chain of tool messages was rejected. A limit
  on the tool messages of a workspace in an hour was rejected too. Each
  adds a stored count and a refusal.
- Risk: two agents that answer each other spend the logins of their
  sessions until a member stops one. They also spend the starts that the
  orgs of their provider account share.

## Tool descriptions

- The help of the CLI and the descriptions of the MCP tools say these
  things:
  - A session link holds the workspace ID and the session ID.
  - A call without a workspace ID names the calling workspace.
  - Each write needs an active turn.
  - A session link in an answer shows as a session chip.
  - A `Sent by:` line names the session that sent its message.
  - An agent does not answer a tool message only to confirm it (decision
    262).
- [Tool descriptions and guidance](session-watches.md#tool-descriptions-and-guidance)
  states the text of the watch call.
