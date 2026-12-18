# Runner subagents

Status: the shared runner replaces the SDK helper code of the subagents on this page, and the Worker folds its subagent threads into the progress line. [Milestone 10](../plans/shared-agent-runner.md#milestone-10-the-shared-runtime-in-conductive-runner) builds the runner, [Milestone 9](../plans/shared-agent-runner.md#milestone-9-worker-turns-events-and-commands) builds the fold, and [Milestone 12](../plans/shared-agent-runner.md#milestone-12-release-parts-and-removal-of-the-old-runner) removes the helper.

These facts belong to this implementation, not to the protocol docs.
[Subagents and background commands](../docs/protocol/subagents-and-background-commands.md)
states the call line and its progress.

- Codex runs each subagent in its own thread. The App Server sends the
  notifications of all threads on one connection. A subagent turn does not
  change the turn that a message steers. It also does not end the session's
  turn or add an answer to the chat.
- The Codex adapter gives each call that starts a subagent an `Agent` call
  line. The multi-agent tools of current models send a `subAgentActivity`
  item of the kind `started` in the thread of the agent that calls them. Its
  detail is the task name of the subagent, the end of its `agentPath`. The
  older tools send a `collabAgentToolCall` item of `spawnAgent`. Its detail
  is the prompt, and the thread of the subagent comes only when that call
  completes. Another collaboration call, such as a wait or a message to a
  subagent, gets no line.
- The line stays running while the turn of the subagent's thread runs. Its
  steps count the items of that thread, and of the thread of each subagent
  that it starts, that the chat shows as a tool line for the main agent. The
  start of a nested subagent is a step too. The current step is the newest
  such item, with the verb and the target of its chat line, such as
  "Running npm test". An item that the adapter cannot read is no step.
- The end of the turn of the thread ends the line: `completed` gives done,
  `failed` gives failed, and `interrupted` gives stopped. A later turn of
  that thread, such as for a follow-up task, runs the line again, as a later
  run of a Claude task does. The turn of a nested subagent ends no line.
- A Codex turn does not wait for its subagents. The agent can end its turn
  while a subagent still runs. Only its wait tool holds the turn. At the end
  of the session's turn, the adapter ends each running subagent line as
  stopped, and later notifications of that subagent change no line. The
  runner then closes the agent process, which ends the subagents. A one-time
  run of the pinned Codex, 0.177.3, with a local fake model showed these
  items and this order on 2026-12-12. Check them again after each Codex
  update.
- The Claude adapter links each subagent task to its `Agent` call through
  the `tool_use_id` of `task_started`. It keeps that call running until the
  `task_notification` of the task, and fills its progress from
  `task_progress`. The steps of a nested subagent count into the call of
  its top-level subagent, through `parent_task_id`. A background command
  call also stays running until its task ends, with no progress.
- Only a task in the background keeps its call running: `is_backgrounded`
  of `task_started`, or a later `task_updated` that moves the task to the
  background. A call whose task runs in the foreground ends at its result,
  as any call. Its progress then ends at the `task_notification`.
- The end of the task gives the end of the call: `completed` gives done,
  `failed` gives failed, and `stopped` gives stopped. Another status
  changes no line.
- The current step is the activity text of `task_progress`. When that text
  is only the text of the task, the program had no activity text for the
  step, so the current step is the name of the last tool, as the chat
  names a tool. Otherwise the call has no current step.
- An ambient task, and a task of no running call of the main agent, change
  no line. A later run of a task, such as a resumed subagent, keeps the call
  of its first run.
- A later run of a task runs the line of its call again, such as when a
  parked subagent wakes. The line keeps its start and its steps. Its
  progress loses its end and its current step, and the line goes out at
  once. The later run then ends the line at its own `task_notification`.
- The next five items give facts of the pinned `claude` program. Each
  fact names its source. A probe of 2.1.339 started the program through
  the SDK `query()` of Claude Agent SDK 0.3.339. Each such probe gave the
  same result on 2.1.318. Check these facts again after each SDK update,
  as
  [Update the Claude Agent SDK](sdk-helper/sdk-update.md)
  says.
- The steps of a later run add to the steps of the earlier runs. While the
  pinned `claude` program keeps a task, it counts a later run on from the
  earlier run. After it dropped the task, it counts the later run from
  zero. Probes of 2.1.339 showed both counts. So a new run whose first
  count is not higher than the last count adds that count.
- Probes of 2.1.339 showed that the pinned `claude` program kept a parked
  subagent for at least 45 seconds. A later run after that time counted
  on. The program drops a finished subagent that ran in the background
  some time after its end. Probes of 2.1.339 put the drop between 2 and
  40 seconds after the end. A later run 2 seconds after the end counted
  on, and a later run 40 seconds after the end counted from zero. The code
  of 2.1.318 drops such a task 30 seconds after its end. Probes of 2.1.339
  showed that a later run of a subagent whose first run ran in the
  foreground counted from zero, also 2 seconds after the end.
- Probes of 2.1.339 showed that the pinned `claude` program sends
  `task_started` before the result of its call. The code of 2.1.318 writes
  each task message when the task changes, so `task_started` can also come
  before the whole message of that call. No probe showed that case. The
  adapter then keeps the progress of the call when that message comes.
- The pinned `claude` program sends one `task_progress` for each message
  of a subagent that calls a tool. While a reply streams, each tool call
  of the reply comes as a message of its own. Its `usage.tool_uses` counts
  the tool calls of that subagent alone, without the calls of a subagent
  that it starts. Probes of 2.1.339 showed each fact of this item.
- The pinned `claude` program sends the task messages of each task in the
  order of its runs. Probes of 2.1.339 showed this order. So the call line
  needs no check for late messages.
- Neither adapter adds the text or the tool calls of a subagent to the
  chat. Each adapter sends at most one progress update for each subagent
  in 10 seconds, apart from its start and its end. A change in those
  10 seconds waits. The newest progress then goes out at the end of the
  10 seconds, or with the end of the call.
  [Subagents and background commands](../docs/protocol/subagents-and-background-commands.md)
  states the call line and its progress.
- Before an adapter reports a failure of its agent, it ends each call whose
  work still runs as stopped: the call of a Claude task, or the line of a
  Codex subagent. A failure ends the turn, and the close of the agent
  process ends that work.
- When a turn or its agent process ends, the runner ends each call that
  still runs. At a helper handoff, where a new agent process takes the
  waiting input of the turn, and at the time limit of the background work,
  every running call ends as stopped. At another end of the turn, a call
  with progress, and a call that still ran when the turn started to wait
  for its background work, end as stopped. Each other call takes the end
  of the turn: stopped after a Stop, failed after a failure, and otherwise
  done. A progress with no end time gets the time of that end.
- A progress update is not a new tool call, so it does not interrupt the
  agent for input that waits for a new agent process.

This guide belongs to the [agent runner](README.md).
