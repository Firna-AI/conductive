# Chat and events

This doc holds the requirements and the decisions in force for the chat of
a workspace. It covers the messages, what the chat shows, and the events
that reach the browser. Linked pages cover
[the agents and the sessions](agents-and-sessions.md),
[the workspace links in chat](workspace-links.md),
[the copy of a session transcript](session-transcripts.md), and
[the agent runner](agent-runner.md) in the sandbox. The terms are those of
the [architecture doc](../architecture.md#terms). A decision number names
a dated record, as [Decision numbers](../architecture.md#decision-numbers)
says. A background work decision number names a decision of the change
that keeps a turn open for background work, as
[Agent runner](agent-runner.md) says. Retarget decision numbers name the
[decisions on target branches](base-branches.md).

## Agents

- [Agents](agents-and-sessions.md#agents) says which agents the app
  offers, where they run, and whose agent login each session uses.
- [Agent instructions](agent-instructions.md) states the text that each
  session gets apart from the messages.
  [Message lines](message-lines.md) states the sender line of each
  message.

## Names in the product

- [Names in the product](agents-and-sessions.md#names-in-the-product) says
  how user-facing text names the agents.

## Sessions

- [Sessions](agents-and-sessions.md#sessions) says how the sessions of a
  workspace show as tabs, take their titles, and close.

### The tab row

- [The tab row](agents-and-sessions.md#the-tab-row) says how the tabs of
  the centre column keep their order, move, and open their tab menu.

## Workspace and session names

- [Workspace and session names](agents-and-sessions.md#workspace-and-session-names)
  says when the app names a workspace or a session.

## Messages

[Messages and attachments](messages-and-attachments.md) holds the composer, turns, retries, and attached files.

### Messages from the bar

[Messages from the bar](messages-and-attachments.md#messages-from-the-bar)
holds how an agent action of the pull request bar sends its fixed prompt.

## Workspace links

- [Workspace links](workspace-links.md) says how chat text and the message
  field of each composer show a link to a workspace of the org, as a chip.

## File mentions

- [File mentions](file-mentions.md) says how the composer of a workspace
  chat lists the files and folders of the workspace after `@`, and how a
  message shows them as chips.

## What the chat shows

- The chat history shows also while the sandbox is stopped or starting.
- An archived workspace shows its chat read-only (decision 16).
- The chat shows a starting state until the agent runner reports that the
  agent can take a message.
- While the agent thinks and has no text yet, the chat shows a thinking
  state.
- Agent text reaches the open tabs while the agent writes it, not only at
  the end of the turn.
- While a turn runs, the chat shows the time since the turn started, and
  Stop sits beside Send.
- A Claude turn that waits for its
  [background work](agent-runner.md#background-work) shows as any running
  turn. The output of the agent after each notification joins that turn.
- The chat shows no line and no workspace state for the wait (background
  work decision 3). A line in the running turn that names the work, and a
  workspace state such as "waiting", were not chosen.
- A finished turn ends with its duration and the files that it changed.
- The end shows at most 8 files on desktop and 5 on a phone. A
  "Show N more" button after them shows all the listed files. The count of
  files that the runner left out shows only after that button.
- Reason: a turn that changes many files pushed its reply out of view
  (Cal, 12 November 2026). A list of all files without a button was
  rejected for that reason.
- A turn that ended at the time limit of background work shows
  "Background work stopped at the time limit" in its end, above its
  duration and its files (background work decision 3). The
  [mockup catalogue](../mockups/catalogue.md) draws it at
  `app/chat/background-limit`.
- The line names no length of the limit. Reason: the member cannot change
  the limit.
- A toast at the limit was rejected, because an automation run has no open tab.
- When the runner cannot tell which files a turn changed, its end shows
  "Changed files unavailable" in place of the files (decision 109). The
  turn still shows as finished or stopped, not as failed.
- The chat never says that such a turn changed no files.
- Reason: the agent finished its work, and only the list of its files is
  missing. An empty list was rejected, because it says that the turn
  changed no files. A failed turn was rejected, because it shows a failure
  for finished work.
- When a turn with fast mode on ran at standard speed, its end shows
  "Standard speed" and the cause, as
  [The speed of a turn](fast-mode.md#the-speed-of-a-turn) says. The turn
  still shows as finished or stopped.
- A tool detail and a turn file list give a count of data that their limits omit.
- A refused runner event shows one chat line that names the lost data, unless
  it is a [lost workspace update](agent-runner.md#lost-workspace-updates).
  Such a line among the work of a turn folds with that work (decision 151).
- After [Continue](continue.md), each session shows one note at its place,
  with the member who pressed Continue, the new branch, and its base. To
  that member it says "You". The note reaches no agent.
- After a [repository change](repository-change.md), each session shows
  one note at its place, with the member who changed the repository, the
  new repository, and the new branch. To that member it says "You". The
  note reaches no agent.
- Each session keeps one note when Conductive stores a new
  [workspace target](base-branches.md) after an agent's call or a new base
  of an open pull request on GitHub (retarget decision 5 B). A base change
  that the merge queue handles gives no such note.
- A call shows "{member} changed the target branch to {branch} in", then
  the calling session's chip. To that member it says "You". The chip also
  shows in the calling session, after the call. The note stays visible
  when the turn's work folds.
- A change on GitHub shows "The target branch changed to {branch} on pull
  request #{number}". The pull request number links to GitHub.
- The note uses the masked label of the target branch when available.
  Each member transcript copy includes the note, with the session link
  in place of the chip. Retarget decision 5 B reserves the note for members.
  [Agent transcript reads](transcript-reads.md#reads-by-agents) omit it.
- The chat keeps the source of each change available in every session.
  A temporary message under the pull request bar would need a rule for
  when to hide it.
- A change of the capabilities shows a change note in the sessions whose
  facts it changes, as [In the chat](capabilities-agents.md#in-the-chat) says.
- A wake of a watch shows as one line of the app at its place. It gives
  the end of the watched turn and the session chip of the watched session,
  as [The wake line](session-watch-lines.md#the-wake-line) says. It shows no
  message of a member.
- While a watch waits, the chat of the session that set it shows a waiting
  line below its last item. The line gives "Waiting for a turn in" and the
  session chip of the watched session, as
  [The waiting line](session-watch-lines.md#the-waiting-line) says. At the
  wake, the wake line takes its place.
- The waiting line is live state, not history. So it never folds, and a
  copy and `read_session` give no text for it.
- Only a watch gets a waiting line. A turn that waits for its background
  work still shows no line for that wait (background work decision 3).
- The chat hides the messages that the SDK adds on its own, such as
  "[Request interrupted by user]".
- Each result of the agent shows with the messages that it answers. One
  result can answer more than one message.

### The scroll of the chat

[The scroll of the chat](chat-scroll.md) states the part that stays in
view, the scroll after a send, and the place that each tab keeps.

### The work of a turn

- While a turn runs, each agent message shows in full. Each run of tool
  calls gets its own line that folds it, such as "3 tool calls".
- While a turn runs, only its newest run of tool calls shows its calls. That
  run stays open between two calls and after a message that follows it,
  until a newer run starts or the turn ends. Each earlier run of the turn is
  folded.
- Reason: the user watches the newest work, and the earlier work stays
  short. A run that folds when its calls are done was rejected, because it
  closed and opened again at each call. A run that folds when a message
  follows it, and every run open until the turn ends, were rejected too.
- A click opens or closes a run of tool calls, and the run keeps that
  choice while the chat shows it.
- When a turn ends, also when it stops or fails, the work before its answer
  folds into one line (decision 150).
- Reason: the answer of a long turn stays easy to find. A fold while the
  turn runs was rejected, because the user watches the agent work.
- The work of a turn is its agent messages and its tool calls. The results
  of its [Mac commands](agent-tools.md#mac-commands) and the lines of its
  refused events are part of that work, at their place (decision 151).
  So are the results of its
  [runs with secrets](secret-requests.md#what-the-chat-shows).
- Reason: the turn stays as short as in Conductor. A command result or a
  line of a refused event that stays in view between two folds was rejected.
- A late secret request is not part of that work, and it never folds.
  Reason: it still waits for a member, as
  [Late requests](secret-requests.md#late-requests) says.
- A message that a member sends during a turn stays in view. It starts a
  new part of the turn, with its own answer and its own fold.
- A wake line stays in view too, and it never folds. It starts a new part
  of its turn, as such a message does.
- The answer of a part is its last agent message, with the agent messages
  directly before it. A part with no agent message has no fold.
- The answer and the work after it stay in view, such as the tool calls
  that a stop cut off. The end of the turn stays in view too.
- The line of the fold counts the tool calls and the messages, such as
  "8 tool calls, 7 messages". It leaves out a zero count.
- As on the line of a run of tool calls, the line of the fold shows the kinds
  of tool. It also shows the total size of the output that the runner left
  out. Command results and lines of refused events add no count and no mark.
- The fold starts closed. A click opens or closes it, and the fold keeps
  that choice while the chat shows it.
- An open fold lists its steps in order, with one line for each tool call
  and each message. A click opens a message line to its full text.
- When the user opens or closes a fold or a run of tool calls, its line
  stays in place. Its list opens or closes below the line.
- The line of a tool call gives a verb for its kind, its target, and then
  its detail, such as "Ran `npm test`".
- The target of a call to a tool of an MCP server, such as the computer
  tools, is the name of that tool without its server, such as
  `get_window_state`. Its detail is the subject of the call, such as a
  query, a path, or an address.
- A call to a tool of no known kind has the verb "Used". Its target is
  the name of the tool, such as `WebFetch`. Its detail is the subject of
  the call, or else its description, such as "Used `WebFetch`
  https://example.com". The user chose this rule on 2026-11-23, over a
  list of such tools in the runner.
- The target of a call to the Claude `Skill` tool is `Skill`. Its detail
  is the name of the skill, such as "Used `Skill` brainstorming". A call
  that names no skill has no detail. Its other arguments never replace
  the target or the detail.
- Reason: a subject alone, such as `menu`, does not say which tool ran,
  and a full name, such as `mcp__computer__get_window_state`, is hard to
  read. Words of the app for each computer tool were rejected, because
  they need a list of tool names that the provider can change.

## Session transcripts

- [Session transcripts](session-transcripts.md) says how a member copies
  the chat of a session as Markdown, concise or full, and what each copy
  holds.

## Events

[Workspace events](workspace-events.md) states the events that reach each tab, the reads that give a new tab the state of a workspace, and what a tab keeps.

## The agent runner

[The agent runner](agent-runner.md) states its connection, events, limits, turns, the background work of Claude turns, and report repairs.
