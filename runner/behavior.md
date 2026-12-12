# Runner behavior

These facts belong to this implementation, not to the protocol docs.

- Claude runs through the Claude Agent SDK, with the `claude` program from
  the platform package of the SDK. The SDK version in `sdk-helper/package.json` pins
  that program. The runner turns off its automatic updates. It starts the
  program through the SDK option `spawnClaudeCodeProcess`, so the helper
  owns the child process.
- The Claude Agent SDK has no `ultra` effort. `sdk-helper/src/providers/claude-effort.ts`
  starts and changes Ultra as the `max` level with the `ultracode` flag
  setting on. Each other effort sends `ultracode: false`. Codex takes each
  effort under its own name.
- Codex uses the pinned Codex App Server, through `@openai/codex-sdk`.
  API keys use its private login request. ChatGPT sign-ins use a temporary
  login file with a turn token and public account identity.
  [Agent logins](agent-logins.md#codex) gives both routes through the gateway.
  [Conversation continuation](codex-logins.md#conversation-continuation)
  gives the resume and fork sequence after a login kind change.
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
  run of the pinned Codex, 0.170.0, with a local fake model showed these
  items and this order on 2026-12-08. Check them again after each Codex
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
- The steps of a later run add to the steps of the earlier runs. While the
  pinned `claude` program keeps a task, it counts a later run on from the
  earlier run. After it dropped the task, it counts the later run from
  zero. So a new run whose first count is not higher than the last count
  adds that count.
- Probes of the pinned `claude` program 2.1.339, from Claude Agent SDK
  0.3.339, through the SDK `query()`, showed the program facts of the item
  above and of the next four items. 2.1.318 gave the same results. Check
  these facts again after each SDK update, as
  [Update the Claude Agent SDK](sdk-helper/README.md#update-the-claude-agent-sdk)
  says.
- The pinned `claude` program keeps a parked subagent until it wakes. It
  drops a finished subagent that ran in the background about 30 seconds
  after its end. A later run 2 seconds after the end counted on, and a
  later run 40 seconds after the end counted from zero. A later run of a
  subagent whose first run ran in the foreground counted from zero, also
  2 seconds after the end.
- The pinned `claude` program sends `task_started` before the result of
  its call. The code of 2.1.318 writes each task message when the task
  changes, so `task_started` can also come before the whole message of
  that call. No probe showed that case. The adapter then keeps the
  progress of the call when that message comes.
- The pinned `claude` program sends one `task_progress` for each message
  of a subagent that calls a tool. While a reply streams, each tool call
  of the reply comes as a message of its own. Its `usage.tool_uses` counts
  the tool calls of that subagent alone, without the calls of a subagent
  that it starts.
- The pinned `claude` program sends the task messages of each task in the
  order of its runs, so the call line needs no check for late messages.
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
- Claude takes `fastMode` in its start settings and in `applyFlagSettings`.
  Codex takes `serviceTierForTurn` on each `turn/start`: `priority` for fast
  and `default` for standard. No thread setting keeps a tier across turns.
- After each update of an agent SDK, check which models send the fast
  fields. Check that Claude still turns on fast mode without its account
  check under `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1`. The runner sets
  no `CLAUDE_CODE_SKIP_FAST_MODE_ORG_CHECK`. Use a local capture endpoint,
  as [Fast mode](../docs/protocol/fast-mode.md#the-requests-of-the-agents)
  describes the request requirements.
- Both agents request no approvals and the service user's rights. ChatGPT
  workspace rules can replace these Codex settings on a ChatGPT turn.
- The runner configures the `conductive` MCP server for both agents, and
  the sandbox's `computer` MCP server when it exists. The
  [agent tools guide](agent-tools.md) gives their settings, runtime
  context, and process lifetime.
- The helper sets `CONDUCTIVE_IMAGE_TOOL=1` when the original turn carries
  `imageTool: true`. Each agent start takes the flag from that turn.
- Codex runs with `features.image_generation=false` for each login kind.
  Its `conductive` MCP calls get a 10-minute timeout.
  Claude gives its `conductive` MCP calls a 30-minute timeout.
- No command carries an agent login or a GitHub token. Each `turn` command
  carries a turn token for the model gateway, as [Agent logins](agent-logins.md)
  says. [GitHub tokens](../docs/protocol/github-tokens.md)
  states how a sandbox gets GitHub access.
- `cnd-runner::json::workspace_message` reads the optional `promptCacheTtl: '1h'` of a turn credential.
  It ignores unknown cache values and keeps the credential's existing kind.
  `sdk-helper/src/providers/claude.ts` sets `CLAUDE_CODE_PROMPT_CACHE_TTL=1h` for that value or a gateway subscription token.
  An API-key credential without the field keeps the default cache.
- Each agent process gets the commit author of its turn as `GIT_AUTHOR_NAME`,
  `GIT_AUTHOR_EMAIL`, `GIT_COMMITTER_NAME`, and `GIT_COMMITTER_EMAIL`.
  A message during the turn keeps that author, also when a new agent process
  takes deferred input. Without an author, Git uses the workspace owner's
  author from the Git system settings of the sandbox. A malformed author
  gives a local warning, and Git uses those settings. The turn continues.
  An automatic release update gives an existing workspace this behavior.
- The [agent input guide](agent-input.md) describes the context folder,
  the instructions that each session keeps with their branches, the sender
  line and the branch line of each message, and attached files.
- When the running agent cannot take the model or the effort of a message
  at once, that message waits for the result of the agent. A new agent
  process then takes the waiting input on the same conversation and turn
  token. If that process fails, the turn fails. Its retry names the first
  message of that process, and the input that still waits does not run.
- To close an agent process, the helper sends `SIGTERM` and waits until the
  process exits. A process that still runs 5 seconds after `SIGTERM` gets
  `SIGKILL`. The end of a turn goes out only after its agent process exits,
  also when Stop or a shutdown cancels the start of that process.
  The runner also waits for the helper process to exit.
- Each session owns its agent start, requests, scans, and shutdown. Stop
  closes the agent process of that session, discards its unread input, and
  cancels its pending work. Other sessions keep streaming and can stop. A
  stopped running turn sends one end event, after its `turn.started`.
- After the agent process of a stopped turn exits, the runner reads the
  changed files of the turn for its end. This holds for Stop and for a
  shutdown. A Stop during the file read at the end of a turn cancels that
  read, and the stopped end reads the files again. A read that takes more
  than 10 seconds marks the files as unavailable, so the end still goes out.
- Stop for a pending turn sends one stopped `turn.completed` at once. It
  cancels the start. No `turn.started` follows, also after a held save
  returns. A second Stop sends nothing. A saved end suppresses another end.
  An unknown turn gets a stopped completion.
- The workspace Durable Object creates the turn IDs and owns the waiting
  input. Only a `turn` command starts a turn. A `message` command reaches
  only the running turn that it names. Others get only a local warning. An
  idle `model` command only saves the choice, and the next turn applies it.
- The shared output filter stays in the runner, before saved and sent events.
  It replaces each whole copy of the workspace token and of the turn
  tokens in displayed text with `[redacted]`, at any length. It also
  replaces each run of at least 21 consecutive characters of such a token,
  from any place in the token. It counts Unicode scalar values, not bytes.
  A run of 20 or fewer characters stays, unless it is a whole token or
  lies in a longer masked run. The filter does not check whether a run is
  secret.
- Across answer events, the filter holds the end of the text that can
  still grow into a whole token or such a run. After a completion or a
  turn end, it keeps the shown end of each answer that can still grow into
  one. Later text of that answer then masks the part that, with that end,
  makes a whole token or a run of at least 21 characters.
- The filter keeps real file paths and base branches for operations, and
  masks their separate display labels. The workspace object filters marked
  org env values before it stores or sends events. The runner receives no
  private list of org env values. Its local state can therefore hold those
  values, as agent sessions can.
- Claude text joins across SDK frames and text blocks until `message_stop`,
  or else the next `message_start`, a tool result, or the result. So a split
  token stays in one filtered message, and partial text still streams live.
- The Claude adapter holds new input while 64 sent messages wait for a
  result that lists them. Each result frees only the messages that it
  lists. Closing discards held input. The engine matches result lists exactly.
- A Claude SDK result with the origin `task-notification` belongs to a
  background task, such as a background command or subagent. When such a
  result lists sent messages that still wait, it answers them as usual. So
  each result stays with the
  [messages that it answers](../docs/protocol/chat-and-events.md#what-the-chat-shows).
- Such a result that lists no waiting message ends a wake-up reply during
  a [background wait](background-work.md#the-wait). That reply stays in the
  same turn. Outside a wait, the adapter ignores the result. An ignored
  result does not take the message list of an earlier SDK frame. It does
  not end the active turn, and it frees no sent message.
- After a drop, the Claude adapter sends the agent one continue message in
  place of a failure, as
  [Dropped answers](../docs/protocol/dropped-answers.md)
  says. A drop is a model answer stream that ends early. The adapter finds
  it from either signal: the drop text of the `claude` program in a failed
  result, or a failed result after a main answer that started and never
  stopped.
- The adapter maps the continue message to the member messages of the
  request that dropped. So its result frees the same held input, and the
  runner ends the turn only when the agent finishes. A drop in a wake-up
  reply during a background wait also gets a continue message. Its result
  then counts as a wake-up reply, like the reply that dropped, unless the
  reply also takes in a member message. Then its result answers that
  message.
- Each agent process gets at most one continue message. A second drop
  fails the turn. A Stop before or during the continue message ends the
  turn as stopped. An automatic release update gives an existing
  workspace this behavior.
- Codex gets no continue message. It reconnects a dropped answer stream by
  itself, with the default of its `stream_max_retries` setting.
- The runner saves the events of all sessions in one state file, in order,
  before it sends them. The state file holds the stream ID, its event
  counter, the unconfirmed events, the tree and changes revisions, and
  `turns` records of accepted turns. It holds the conversation reference and
  the agent instructions of each session, with their branches. It also
  holds the last `start.updated` and `workspace.title` events, and the ID of
  each answered [report request](reports.md). It holds no other command
  data, no login, and no turn token. The runner saves a turn record before
  the session save. The saves of `turn.started` and its end update that
  record.
  A turn stopped before its start also has a saved end record.
  The confirm of the end removes the record.
- A failed save rejects only its own call, and later saves and events
  continue. Each save writes the whole state from memory, so a later save
  includes the change of the failed call. A send and a resend use only saved
  events, so the event of a failed save goes out only after a later save
  works. One event can leave the output filter as several events, because
  the filter first releases its held text. The runner tries to save each of
  them, also after an earlier one fails.
  The turn text buffer tries each buffered message, the next agent event,
  and each final tool update in order. It never appends the same text again.
- A failed save of agent output, which is `turn.thinking`, `assistant.delta`,
  `assistant.completed`, or `tool.updated`, gets one more save of the
  pending state. Then the runner warns "The agent output save failed. The
  turn will continue." The turn goes on, also when that save fails. A later
  save that works sends the output once.
- A failed turn-end, ready, or unavailable-tree event save gets one more
  save of the pending state. That save sends the same numbered event. A
  failed `turn.started` save or start step ends the turn with its cause.
- At a normal shutdown, the runner sends one stopped end for each running
  turn, before it closes the connection. A memory resume ends each running
  turn in the same way, before the runner reads its settings again and
  connects again, as the [runner service guide](service/README.md) says.
  Each end lists the changed files
  when the runner can read them in time. Otherwise, it marks them as
  unavailable. After a restart, a turn with a saved end never runs again. An
  unfinished turn, such as after a crash, gets one stopped end, and no agent
  starts for it. A recovered started turn marks its changed files as
  unavailable. The state file holds no record of its initial files.
  A changed-file read failure also keeps the turn's completed state and
  marks its files as unavailable.
- The [file reports guide](file-reports.md) gives the base of each
  comparison, the counts of each changes report, the report limits, and
  the limits of file reads and diffs.
- Before it connects, the runner removes stale agent credentials and starts
  its file watches. Each agent start loads its own program.
- After a start from a saved snapshot on Boat, the provider restores the
  disk in the background. When the restore ends, a running program keeps
  an old view of the disk at another path, such as
  `/var/lib/ascii-lazy/retired/home/code/<name>`. A repository watch made
  before that end then misses every later edit, so the file lists stop.
  The runner checks once a second for the
  [terminal's restore marker](../worker/terminal/README.md), which the
  Worker writes when the provider reports the end of the restore. E2B
  reports no background restore, so the Worker writes the marker as soon as
  the sandbox reports ready. When the
  marker appears, the runner watches the live folder again and scans the
  repository once. A marker that exists when the watch starts changes
  nothing, because that watch already sees the live folder. Each Git
  command already resolves the folder path again, so only the watch moves.


This guide belongs to the [agent runner](README.md).
