# Chat backend key code

This guide belongs to the [chat backend](README.md). It names the files,
the types, and the functions of the chat backend that a reader opens
first.

- `backend.ts`: `WorkspaceChat`, its gates, its trusted methods, the open
  tabs, and the one publisher of committed events.
- `backend-fetch.ts`: `fetchWorkspaceChat`, the HTTP dispatch of
  `WorkspaceChat.fetch`: the runner socket, the events socket, and the
  queued browser requests.
- `workspace-binding.ts`: `ChatWorkspaceBinding`, which binds chat to one workspace and checks the object identity.
- [../model-gateway/workspace.ts](../model-gateway/workspace.ts): `WorkspaceTurnTokens`, available through `WorkspaceChat.turnTokens`.
  It derives a running turn's token and checks its session's fixed login.
  A check with no Codex claim reads outside the chat queue first. Every refusal and every write comes from a check in the queue.
  Runner delivery gets the token of each `turn` command from `forRunningTurn`.
- `dependencies.ts`: the default seams of `WorkspaceChat`, which a feature
  owner can replace. The login resolver always wraps an override.
- `operation.ts`: `ChatOperation`, the reads and changes of one route, tab
  subscription, or dispatch, in the serial queue that its caller holds.
- `workspace-integration.ts`: `createWorkspaceIntegration`, which joins
  chat, the lifecycle, and the Mac devices in the workspace object. It
  sets the hooks, and gives the Mac devices the shared state writer.
  `fenced-dependencies.ts` gives its fetch, which needs an active receiver
  before and after each request.
- `workspace-operations.ts`: `WorkspaceOperations`, the queue-owned work of
  the lifecycle: the first message, the stop, the summary, and the
  lifecycle events. Its stop transaction clears the port report with
  `ports: null`, including when the workspace has no previews.
  It also runs the trusted tool session writes and the tool session
  management, each after its access callback.
- `first-message.ts`: the checks and the admission of the first message of
  a create.
- `session-titles.ts`: the empty-name rule for the first session's workspace
  title and each later session's first message with text. A text with only
  the mentions of its own attached files counts as no text. In a title, each
  such mention of an image goes out, and each other such mention becomes
  the original name of its file.
- `workspace-titles.ts`, `title-model.ts`, and `workspace-title.ts`: the
  background model request and the shared title storage and D1 projection.
  The shared writer checks the empty name and workspace access before it
  stores either a Worker title or a runner title.
- `workspace-summary.ts`: `WorkspaceSummaryProjection`, the summary that
  `readChatWorkspaceSummary` returns.
- `workspace-stop.ts` defines `stopDispatchedTurns`, which uses
  `TurnCompletion.stopped` to end running or stopping turns.
  `WorkspaceOperations.stop` runs it when the lifecycle state becomes
  stopped or error. `WorkspaceOperations.stopTurnsForRestart` runs it in
  the chat queue after the final access checks and the submission record.
  The automatic restart keeps each running turn with a pending `turn`
  command. It saves `restartKept` and keeps the pending messages with that
  turn. The Worker then sends the restart command outside the queue.
  With the `keepQueued` ID source, `stopDispatchedTurns`
  moves queued messages of ended turns to new turns. An automatic restart
  and its failure path both pass this source.
- `browser-authorization.ts`: `authorizeChatBrowser`, the browser gate of
  the object. With the body that the gate already read, it runs
  `gateAccess` in place of `gate`, and finds the workspace again.
  `browserRequest` uses this form in the queue for each browser write.
- `runner-authorization.ts`: `authorizeChatRunner`, the machine origin and
  token checks before the runner connection opens.
- `browser-subscription.ts`: `subscribeBrowser`, the start of a browser
  tab in the queue task that `BrowserConnections.subscribe` holds: the
  login refresh, the tab registration, the close after a failed start, and
  the grant check before the history.
- `browser-request.ts`: the queued browser writes and the transcript read
  that yields between history pages.
- `session-transcript.ts`: the transcript snapshot, metadata reads, and
  page loop through a fixed event cutoff.
- [session-markdown.ts](../../src/shared/transcript/session-markdown.ts):
  `SessionMarkdown`, the pure shared builder of concise and full copies.
  `TranscriptDocument.linkContext` gives it the app origin and the org for
  session links.
- `http-routes.ts`, `send-message.ts`, `messages.ts`, and `sessions.ts`: the
  routes, Send and Retry with linked sessions, the turns, and session state.
  The Stop and close routes pass the authenticated member as the stopper.
- `session-management.ts`: `renameSession`, which the browser route and the
  tools share, and `stopManagedSession`, a tool stop with its idle reply.
- `stop-request.ts`: `recordStopRequest`, which keeps the first requester in
  `StoredTurn.stopRequest`, reads it from history only for an older record
  without that field, and emits `turn.stop-requested`.
- `tool-session-management.ts`: `manageToolSession`, the tool rename, close,
  and stop in one transaction, with the calling session as the stop source.
  `WorkspaceChat.manageToolSession` runs it in the queue.
- `model-changes.ts`: client session IDs, the creation records that repeated
  requests match, and ID conflicts.
- `store.ts` and `history-storage.ts`: `ChatStore` and `ChatTransaction`,
  the records, the event numbers, the GitHub view of a transaction, and the
  chunks of large file reports and tree deltas. `ChatTransaction.newestHistory`
  serves the browser's session history. `history` keeps the forward read
  for the events socket, workspace summary, Continue, and transcript copy.
- `workspace-event-labels.ts`, `workspace-labels.ts`, and
  `workspace-labels-data.ts`: the masked labels of events, as
  [Branch and path labels](integration/README.md#branch-and-path-labels)
  says. `eventLabeler` gives the labels of `github.updated`,
  `workspace.continued`, and `workspace.repository-changed` events.
  `WorkspaceEventLabels` labels with the values of one read.
  `WorkspaceEventLabelPreparation` makes that read at most once. Its
  `event` and `history` make it only for such an event.
  `ChatStore.eventLabels` gives one preparation, through
  `storedWorkspaceEventLabels`, which finds the org of the workspace in D1.
  `prepareWorkspaceEventLabels` gives one for a route that knows the org.
- `queue-turn.ts`: `ChatQueue`, the serial queue of `ChatStore.run`, and
  `QueueTurn`, the handle whose `outside(call)` runs one call outside the
  queue. `hasOutsideTurns` tells Archive that a queue task is outside.
- `queue-generation.ts`: `QueueGenerations`, which keeps the member
  receiver generation of each queue task for the guarded storage, the
  provider fetch check, and the start guard.
- `lifecycle-queue.ts`: `runWorkspaceLifecycle`, which runs one lifecycle
  change in a queue task with its receiver generation, then calls
  `flushRunner`.
- `history-pages.ts`: `HistoryPages`, the pages of the stored history and
  the index of replaced answers and tool states. `read` reads forward
  through storage lists of four events or session keys, until the cutoff,
  4 MiB of shown events, the connection budget, or 2,048 stored steps.
  `readNewest` uses `HISTORY_PAGE_LIMITS` for the browser: up to 2,048
  session events or 4 MiB of them.
- `history-forward-pages.ts`: `readForwardHistory`, the one forward page
  reader of the workspace history and the session index, and
  `HISTORY_PAGE_LIMITS`. `history-page-event.ts` counts the bytes of a
  shown event, from its stored text when it was stored as chunks.
- `history-newest-pages.ts` and `history-session-records.ts`: the reverse
  and forward reads of the session keys, the byte and scan limits, and the
  exclusive cursor of the next earlier page.
- `history-session-index.ts`: `SessionHistoryIndex`, the key of each event
  of a session, and its frontier. `prepareSessionHistory` in
  `history-session-preparation.ts` builds it, and yields between batches.
- `automation-run.ts`: reports an automation's stored first-turn result after a chat transaction commits.
- `workspace-store.ts`: creates the chat store with lifecycle turn-end reports and [prompt watch delivery](key-code-session-watches.md) at each committed end. It also recovers automation outcomes after each change.
- `runner-channel.ts`, `runner-receipt.ts`, and `runner-refusal.ts`: the
  runner connection, the stream cursors, the file commands, and the receipt
  or refusal marker of each runner event. An accepted connection has the
  protocol version `RUNNER_PROTOCOL_VERSION`, and its `welcome` repeats
  that version. It also keeps `hello.loginKinds` for the connection's
  dispatch checks, `hello.processStartId` for its warnings, and
  `hello.repositoryFolder` for the folder check. Its `welcome` accepts
  `hello.completeToolDetails` when the `hello` offers it.
- [runner-hello.ts](runner-hello.ts): `acceptRunnerHello` keeps the saved-ready check, optional service negotiation, welcome, and ready callbacks in their hello order.
- [../services/runtime.ts](../services/runtime.ts): `WorkspaceServices` receives private service parts before numbered receipt work, and owns the service-aware disconnect and stop hooks.
- `runner-repository-move.ts`: `RepositoryMoves` compares the runner folder
  with the record folder from `branch-data.ts`. It sends one
  `repository.move` to each capable connection in the stored folder of
  another repository, and holds turns until the folders match. A
  refused move fails the held turns. `RunnerChannel.checkRepository` runs
  the same check for the connected runner with no turn, after a
  [repository change](../lifecycle/repository-change.md#publication).
- `runner-connections.ts` and `runner-connection-store.ts`:
  `RunnerConnections`, the native acceptance, restore, close, and idle
  alarm of the current runner, and the chunked durable record of a
  physical runner socket. `persist` saves the whole `ActiveRunner.state`,
  and `activate` restores the whole value at a wake, as
  [The runner](access.md#the-runner) says. The one reader of the store
  accepts older records. A record without login kinds keeps that list
  absent, as its `hello` did. A restore retires a record of an
  unsupported version, or with a stream and no version.
- `runner-connection-state.ts`: `RunnerConnectionState`, the whole value
  of a runner connection that native storage saves and a wake restores.
  `ActiveRunner` in `types.ts` holds it as `state`, beside the
  memory-only `peer`. Optional `services` and `serviceBinding` fields retain
  service negotiation and its exact sandbox identity. Older saved records
  omit them.
- `runner-output.ts` and `runner-output-state.ts`: the filter from the
  actual start capture, and its encrypted state. Each runner stream keeps
  its held answer text. Each answer record keeps the shown ends of its
  answer that can still start a secret, so a new stream cannot complete such a
  secret. That state, the filtered events, and the raw cursor of the
  stream commit in one transaction. The shared field policy keeps
  operational paths and masks display labels. It masks each complete port
  name and folder before the workspace display excerpt and the second parse.
- `output-answer-records.ts` and `output-answer-key.ts`: the answer records,
  as [Key code: answer records](key-code-answer-records.md) says.
- `output-filter-records.ts`, `output-filter-state.ts`, and
  `output-filter-snapshot.ts`: the saved answer state. `readOutputSnapshot`
  reads both formats. A symbolic record keeps the value list field, always
  empty. A rollback still needs a Worker that reads both formats, as the
  [rollout](../../docs/protocol/answer-text-secrets.md#rollout) says. Each
  receipt that reaches the answer filter and each cleanup runs
  `prepareOutputState` first. It reads `CONDUCTIVE_SYMBOLIC_ANSWER_STATE`,
  which `wrangler.jsonc` sets to
  `"true"`. Only `"true"` turns it on. While it is off, no new or saved
  answer becomes symbolic, and a symbolic answer stays symbolic. While it
  is on, each answer becomes symbolic at its next write, and loses its lists.
- `output-filter-identity.ts`: `outputCandidates` gives each value an
  HMAC-SHA-256 identity under the app key, with the purpose, the workspace,
  and the salt of the answer in its input. The salt and the identities stay
  encrypted, and each write keeps only those of active values. The rollout
  also gives the limit of records in the earlier format.
- `tool-detail-*.ts` and `RunnerOutputState.saveTool`: the private tool
  details, as [Key code: tool details](key-code-tool-details.md) says.
- `authenticated-runner.ts`: `AuthenticatedRunner`, the token check of the
  runner connection before each message. `RunnerConnections.alarm` runs it
  while the connection is idle.
- [`runner-version-data.ts`](runner-version-data.ts): `readRunnerProtocolVersion`, the workspace pin read before a runner's welcome or commands.
  [`runner-handshake.ts`](runner-handshake.ts): `prepareRunnerHello` checks the `hello`, closes an unsupported version or a runner below that pin, and starts the stream before the `welcome`. That start drops the tool-detail assembly of every other stream.
  It also returns the saved ready flag of the stream. `RunnerChannel` counts
  that flag only when the optional `ChatDependencies.requiresFreshRunnerReady`
  does not return true. So after an automatic restart submits its command,
  the connection waits for its own `runner.ready`.
- `runner-event-identity.ts`: `readRunnerEventIdentity` returns the readable
  fields in `RunnerEventIdentity` for refusal, repair, and turn-context checks.
  A private tool-detail part reads as `tool.updated`. Only its first part
  carries a turn context.
- `runner-delivery.ts`: the sends of pending commands, with the login
  and runner support checks and the current branches that `branch-data.ts`
  reads. Each `turn` command gets a turn token, after the running state
  commits. A `message` command gets no credential.
  `gatewayRunnerCommand` in `runner-gateway-command.ts` builds each
  command. Delivery skips a command whose `deliveredTo` names
  the current connection. Internal `PreparedCommand` holds the full login and
  relative attachment paths. `ResolvedCommand` holds the live absolute paths.
  `runnerSupportsLogin` in the shared runner contract owns the rule for
  each login kind. An explicit `loginKinds` list names the support of its
  runner. An absent list supports each login kind except a Codex ChatGPT
  sign-in. An unsupported turn or message gets one failed end before any
  turn token reaches the runner.
  [The agent runner](integration/runner/README.md#the-agent-runner) gives
  the rules of the connection.
- `runner-login-failure.ts` defines `failCommandLogin`. It shares
  `canFailTurnBeforeStart` with `failRepositoryTurn`. A permanent refusal
  fails a queued turn with its cause. It also fails a running turn with a
  pending start command and queues an interrupt for that turn.
- `attachment-paths.ts`: the captured repository folder lookup and the
  absolute attachment paths of each runner send.
- [`src/shared/attachment-paths.ts`](../../src/shared/attachment-paths.ts):
  `attachmentPath`, the relative copy path of a file from its ID and its
  name. The upload reply, admission, the copy, and the proof check use it.
  The development fakes share it.
- `ordered-dispatch.ts`: `dispatchInOrder` and `commandDispatchState`, the
  send, wait, or skip check of each pending command in stored order.
- `report-repairs.ts`, `repair-refusal.ts`, and `repair-delivery.ts`: the
  report repair of each kind, its start or failure at a refusal, and its
  sends before the confirm.
- `delivery-state.ts`: dispatch state before sending, queued-state restoration, and the `deliveredTo` receipt of a sent command.
- `port-reports.ts`: the listener-list parser, final port-label excerpts, and
  displayed-label checks. Private labels stay complete for the output filter.
  Runner reports require a sorted unique array. Only a workspace stop
  publishes a null list.
  A string `serviceId` survives parsing and filtering as an optional port field.
- `skill-reports.ts`: the skills-report parser, the description cut to 300
  characters after the final filter, the check of the cut, and the browser
  form `SkillsUpdated`. The parser leaves out a name that no skill text can
  hold and a repeated name. `runner-event-limits.ts` refuses a list of more
  than 200 skills, or a description of more than 4096 characters, as too
  large.
- `skill-state.ts`: `WorkspaceSkills` on `ChatTransaction.skills`. It
  stores each filtered report as a `skills.updated` event. It publishes
  `skills: null` once when a runner sends `runner.ready` with no skills
  report since its connect, or when the repair of a refused report fails.
- `runner-input.ts`, `runner-event-limits.ts`, `agent-events.ts`, and
  `other-events.ts`: the checks and the caps of runner messages.
  `parseRunnerEnvelope` applies the byte limits to the raw message.
  `parseRunnerOutputEnvelope` checks each filtered event again. It skips
  the byte limits only for file events, because masked labels can make
  them larger.
- `turn-lifecycle.ts`, `turn-events.ts`, `turn-context.ts`, and
  `continuation.ts`: active and waiting turns, the dispatch rule of each
  command, the retry message of a turn end, safe turn context, late data,
  terminal events, and unanswered messages.
  `TurnLifecycle.runnerEnded` handles the end that the runner sends.
  `fail` handles an end after a failure in the Worker.
  `stopDispatchedTurns` handles the end at a workspace stop, a lifecycle
  error, or an automatic restart. `TurnLifecycle.stop` ends a queued turn
  at once with `workspaceStopped`.
  `TurnLifecycle.stop` takes an optional requester and records it before it
  changes the turn state. `close` passes its requester to `stop`.
  `fail` ends a queued turn at once. Runner compatibility failures use its
  immediate mode for both queued and running turns. A running failure
  keeps an interrupt for the prior process after the turn ends.
  A failed token or gateway check calls it for a running turn.
  Then `fail` keeps its Stop and cause until a runner end or workspace stop.
  `TurnCompletion.finish` in `turn-completion.ts` commits each end,
  updates the session, and advances waiting work. It records the turn ID
  of the end in `ChatTransaction.endedTurns`.
  A stopped, failed, or refused end of a `restartKept` turn moves its
  still-queued later messages to a following turn if the session stays open.
  `continueUnanswered` removes each source command when it saves the new
  command, in the same transaction as the end.
- `turn-end-reports.ts`: `TurnEndReports` keeps the recorded ends of each
  committed transaction. `ChatStore.reportTurnEnds` gives each end to the
  `turnEnded` hook. It runs after the runner confirm, before each dispatch,
  before a task steps outside the queue, and at the end of each queue task.
  So the workspace lifecycle gets each end by its turn ID, from one path,
  whatever ended the turn.
- `sockets.ts`: the WebSocket upgrades of tabs and the runner.
- `browser-connections.ts` and `browser-registration.ts`:
  `BrowserConnections`, the native acceptance, restore, and close of tab
  sockets, and the read of a saved registration. It labels each message
  that it sends a tab, as
  [Branch and path labels](integration/README.md#branch-and-path-labels)
  says.
- `browser-tabs.ts`: open tabs, their grants, the batch refresh, the
  `browser` alarm deadlines of physical tab sockets, and the grant check
  before each send. By default,
  `WorkspaceChat` gives it `readConnectionAccess` from
  [`worker/security/connection-access.ts`](../security/connection-access.ts).
- `router.ts`: `routeChat`, `routeRunner`, and `forwardWorkspaceRequest`,
  which forward the browser chat routes and the runner socket from the
  outer Worker to the object.
- `queries.ts`: the D1 reads of workspaces, tokens, members, and logins,
  and the title update of a workspace.
- `login-access.ts`, `login-availability.ts`, and `login-kind.ts`:
  `readLogin` and the access checks, the metadata query
  `readLoginMetadata`, and the valid login kinds.
- `login-access-data.ts`: `readLoginAccess`, the common access query for
  personal and org owners, senders, and optional runner tokens.
- `default-login.ts`: `defaultLogin`, the sole ordering rule, and
  `resolveDefaultLogin`, its member lookup for a workspace or org.
- `login-owner.ts`: `publicLoginOwner`, the shared owner projection for
  empty-session metadata and automation replies, with no credential or endpoint.
- `session-login.ts` and `session-storage.ts`: the two login paths of
  `SessionLogins`, credential-aware default resolution, and older session defaults.
- `session-record.ts`: `sessionFor`, the read of one session record.
- [`pending-command.ts`](pending-command.ts): `PendingCommand`, the internal stored runner command union.
- `types.ts`: `ChatDependencies`, `ChatCallbackPublisher`, `ChatStorage`,
  `PreparedCommand`, `ResolvedCommand`, and the peer types.
  `StoredTurn.stopRequest` is optional, because older records lack it. A
  new record holds `null` until the first Stop request.
