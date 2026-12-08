# Workspace lifecycle: key code

This page belongs to the [workspace lifecycle](README.md). It lists the
entry points of the lifecycle code, and the guides that give the entry
points of each part.

- [Routes and input activity](routes.md#key-code): the browser routes, the
  git credential route, and the input activity owner, with its durable
  input time and its D1 and provider update.
- [`workspaces.ts`](workspaces.ts): `createWorkspace`, which records a
  workspace on its current org account and queues its start. `replayCreation`
  finds a saved create by its first-message ID and joins its claim, plan,
  and admission without the current defaults. The
  [agent workspace tools](../tools/workspaces.md#creation-replay-and-first-title)
  use it for a repeated create.
- [`creation-attempt-data.ts`](creation-attempt-data.ts) keeps the public failure code and message after a failed create.
  [`start-failure.ts`](start-failure.ts) writes that cause and reports a run failure.
  Accepted first starts keep the workspace in its error state for Try again.
  The saved attempt cause repairs a run outcome after an interrupted report.
- [`creation-claims.ts`](creation-claims.ts): `claimCreation`, which records
  the claim, its start plan, and its image lease in one D1 batch. Its
  statements live in [`creation-plan-statements.ts`](creation-plan-statements.ts).
  [`published-image-data.ts`](published-image-data.ts) reads the published image.
  Its `imageAdmissionError` gives a waiting repository the next-build message.
  The browser create and the agent tools share that message.
  Its `currentImageRepositoryReadiness` reads, in one query, whether the
  current provider account of the org has a published image, and the
  repositories of that image. The
  [repository replies](../app-api/README.md#rules) take their `imageReady`
  and `ready` from it.
- [`image-leases.ts`](image-leases.ts): `leasedCreationImage` reads the reserved image's name and branch.
- [`start-allocation.ts`](start-allocation.ts): `allocateWorkspace` writes the workspace runner version from the saved allocation's image snapshot.
  It saves the encrypted request in the start job before one outside call makes the create and its D1 writes.
- [`workspace-data.ts`](workspace-data.ts): the D1 reads and writes of the
  workspace record. `workspaceRecord` gives an origin-free saved snapshot.
  The snapshot holds the stored GitHub summary of the row.
  `workspaceView` adds the canonical web link for an explicit app origin.
  In the `records` phase of a create, `insertWorkspace`
  writes the new row and its runtime record in one D1 batch. The new row
  lists first in its section, as
  [List order](../app-api/README.md#list-order) says.
  The D1 allocation trigger assigns the next org number inside that insert transaction.
  Cleanup keeps the org counter. A read after the insert gets the assigned number.
- [`archive-workspace.ts`](archive-workspace.ts): the guarded Archive without a Git check.
- [`archive-state.ts`](archive-state.ts): `WorkspaceArchive`, the durable owner of interrupted starts, stop confirmation, retention, deletion, and publication.
  Its `resolve` phase recovers the saved allocation of an Archive with `recoverArchivedAllocation` of [`archive-allocation.ts`](archive-allocation.ts).
  That helper reads the saved account and request, and uses the cleanup provider mode of that account.
  It calls `recoverResourceForCleanup` with the workspace purpose and the creator or labelled user as owner.
  A certified absence gives retained state without an allocation. An unknown result stays pending:
  the phase keeps the saved request and its retry alarm, also after the Restore window.
  `WorkspaceArchive` writes a recovered ID to the workspace row before it clears the request and releases the image lease.
  [`archive-maintenance.ts`](archive-maintenance.ts) resumes archived disks with no env values or startup command.
  It takes `requiresDiskRestart` for each advance and due time. An account of the kind `boat` keeps the disk restart. An `e2b` account gets only the expiry schedule.
  [`archive-data.ts`](archive-data.ts) fences disk writes and Restore by archive identity and provider account.
  [`archive-missing.ts`](archive-missing.ts) detaches a confirmed missing disk and keeps other provider failures pending.
  [`archive-retry.ts`](archive-retry.ts) waits longer after each failed Archive step, and moves the D1 repair time with the alarm.
  `WorkspaceArchive.advance` makes no provider call before the saved retry time, also when another run wakes it early.
  `WorkspaceArchive.repair` moves that time to now and keeps the failure count.
  So an owner change or a suspension lift still gets one attempt at once, as
  [Starts, stops, and builds](../../docs/protocol/suspension-workspaces.md#starts-stops-and-builds)
  and [Lift a suspension](../../docs/protocol/operator-actions.md#lift-a-suspension) require.
  `WorkspaceArchive.finishStop`, the stop that Restore needs, does not wait.
- [`archive-begin.ts`](archive-begin.ts): `beginWorkspaceArchive` writes the first Archive state and tells `WorkspaceArchive.begin` to run only the initialization while a start job exists or a queue task is outside the chat queue.
- [`restore-workspace.ts`](restore-workspace.ts): the member Restore route action with an explicit app origin and the fixed expiry check.
- [`workspace-response.ts`](workspace-response.ts): `presentProvisionedWorkspace` adds the immutable number and request link to older saved create admissions without replacing their saved fields.
  An older admission without a GitHub summary gives null.
- [`workspace-resume.ts`](workspace-resume.ts): `resumeWorkspace`, which
  answers once the start is queued.
- [`workspace-state-projection.ts`](workspace-state-projection.ts):
  `WorkspaceStateProjection`, the one writer of the shown state and of the
  repaired name, as
  [The shown state](recovery-and-shown-state.md#the-shown-state) says.
- [`workspace-controller.ts`](workspace-controller.ts):
  `createWorkspaceController`, the lifecycle methods of the workspace
  object. [`lifecycle-admission.ts`](lifecycle-admission.ts) checks a create
  and calls the admission hook inside `blockConcurrencyWhile` of the
  platform. A refused admission ends the start as a normal failed start.
- [`workspace-platform.ts`](workspace-platform.ts): `nativeWorkspacePlatform`,
  the platform of the workspace object. A throw inside the runtime's
  `blockConcurrencyWhile` resets the object. So the platform keeps the
  error of each callback and throws it after the runtime call returns. Run
  each blocking callback through the platform. A caller that needs the
  reset calls the object state directly.
- [`start-coordinator.ts`](start-coordinator.ts): `WorkspaceStartCoordinator`,
  the durable start. Its admission and each advance run in the queue task
  of their caller. [`start-storage.ts`](start-storage.ts) keeps its
  phases, admission, process IDs, output offsets, retry state, deadline, and results.
  Its `begin` refuses while a start job exists. Its `complete` ends only
  the job of the given attempt.
- [`start-advance.ts`](start-advance.ts): `advanceStartPhases` runs the code of the saved phase for one advance, in each phase after `records`.
- [`start-guard.ts`](start-guard.ts): `startGuard` gives the `StartCall` that runs each call group of a start outside the chat queue and throws `StartSuperseded` when a check fails.
- [`creation-fetch-label.ts`](creation-fetch-label.ts) names the pull request or base branch in the fetch step from saved run facts.
- [`start-progress.ts`](start-progress.ts): the command steps, the
  terminal setup and its password read, and the move into the saved runner
  readiness phase.
  [`start-command-execution.ts`](start-command-execution.ts) starts each
  step command detached, also the setup command of the
  [terminal backend](../terminal/README.md), and polls its saved process.
  Its `prepareStartTerminal` checks the start time limit before and after
  the password read.
- [`start-completion.ts`](start-completion.ts): restores runner-step progress
  and prepares successful starts through the lifecycle writer.
  `prepareStartSuccess` reads the runner connection again after its user check.
  When the runner is not connected, the start job stays.
- [`creation-publication.ts`](creation-publication.ts): `publishCreationResult`
  writes the stored result of a create to D1, with its own due time, as
  [Creates and resumes](workspace-object.md#creates-and-resumes) says.
- [`start-runner.ts`](start-runner.ts): readiness admission, the original
  deadline, and the active owner and requester checks for runner reports.
- [`job-time-limit.ts`](job-time-limit.ts): the build and start time limits
  and their public failure messages.
- [`start-allocation-cleanup.ts`](start-allocation-cleanup.ts):
  `retryAllocationCleanup` recovers a timed-out allocation from its saved
  encrypted request, then deletes the sandbox. Its separate durable job
  keeps cleanup ownership after the start publishes its failure.
- [`start-job-codec.ts`](start-job-codec.ts): `serializeStartJob` and
  `readStartJob`, which convert the start job for storage and internal RPC.
- [`start-logs.ts`](start-logs.ts): `releasedStartLog`, which masks the
  decrypted log as a [`MaskedStartLog`](masked-start-log.ts).
- [`start-log-storage.ts`](start-log-storage.ts): `readStartLog` and `readEncryptedStartLog` read the saved start log under the `START_LOG_PREFIX` keys.
- [`org-environment.ts`](org-environment.ts): parses stored env values and
  secret marks. It treats older plain values as secret. `environmentSecrets`
  selects marked values without a length rule.
- [`output-secrets.ts`](output-secrets.ts): reads the actual start capture,
  and the kept captures of each earlier start since the last cold boot, for
  the workspace event filter and the display labels of paths and branches.
- [`memory-data.ts`](memory-data.ts), [`memory-stop.ts`](memory-stop.ts),
  [`memory-resume.ts`](memory-resume.ts), [`resume-mode.ts`](resume-mode.ts),
  and [`startup-unit.ts`](startup-unit.ts): the stops that keep memory and
  their resume, as [Memory stops](memory-stops.md) says.
- [`computer-restart.ts`](computer-restart.ts) and
  [`restart-stop.ts`](restart-stop.ts): Restart in the header, a cold stop
  and a cold resume of the cloud computer, as [Restart](routes.md#restart)
  says.
- [`workspace-transport.ts`](workspace-transport.ts): the encrypted log
  transport, and `workspaceLifecycleEndpoint`, which masks each received log.
  It also exposes the trusted `checkTurnToken` RPC through `workspaceRuntime`.
- [`credential-sender.ts`](credential-sender.ts): the git credential sender lookup, including creation-time access and active stored turns.
- [`retry-creation.ts`](retry-creation.ts): `retryFailedCreation` reuses the
  first-message admission and workspace identity after a failed first start.
  [`retry-creation-data.ts`](retry-creation-data.ts) pins the replacement image.
- [`start-admission.ts`](start-admission.ts): `enqueueWorkspaceStart` admits
  initial starts, replacements, and resumes in the queue task of its caller.
  [`start-after-stop.ts`](start-after-stop.ts) holds a resume or a Try again
  that comes during a pending stop, and queues it when that stop ends.
- [`durable.ts`](durable.ts): `DurableLifecycle`, the state and timers of a
  workspace. [`durable-types.ts`](durable-types.ts) holds the times.
- [`durable-turns.ts`](durable-turns.ts): `applyLifecycleTurn`, the turn
  update, and `recoverLifecycleTurns`, which rebuilds the running sessions.
  Both take the turn part of the idle time only from the committed chat.
  The [turn recovery](recovery-and-shown-state.md#turn-recovery) gives the
  rules.
- [`durable-start-stop.ts`](durable-start-stop.ts): the saved stop owner of
  failed and cancelled resumes.
- [`durable-alarm.ts`](durable-alarm.ts): `advanceLifecycleAlarm`, the
  lifecycle step of the alarm. It advances stop cleanup before normal
  lifecycle work. It runs the turn repair before its deadline and idle
  decisions. When the restore watch is due, it runs the restore check in
  place of the provider state read.
- [`create-workspace-lifecycle.ts`](create-workspace-lifecycle.ts):
  `createWorkspaceLifecycle`, the lifecycle with its hooks and the shared
  state writer. Its `lastTurnEndedAt` and `recoverTurns` hooks read the
  committed chat through `readChatRecovery` of
  [`workspace-platform.ts`](workspace-platform.ts). Its `extendDeadline`
  hook is the deadline hook of [Input activity](routes.md#input-activity).
- [`confirmed-stop.ts`](confirmed-stop.ts): `isConfirmedStopped` shares the
  physical stop classification across lifecycle maintenance. A saved public
  error stays separate. `finishRetentionAttempt` clears an ended attempt
  and renews dates only when its owner supplies a stop-request time.
- [`workspace-actions.ts`](workspace-actions.ts): the stop, deadline,
  state read, and restore check actions on the sandbox.
  `checkWorkspaceRestore` reads `hydrated`, and it writes the restore
  marker of the [terminal backend](../terminal/README.md) when the restore
  ends, as the [restore watch](workspace-object.md#creates-and-resumes)
  says.
- [Provider resource entries](provider-accounts.md#resource-entry-points): allocation, ledger, persistent Stop tasks, and cleanup.
- [`disk-retention.ts`](disk-retention.ts): `keepWorkspaceDisk`, the
  maintenance resume, startup, and stop phases. Its D1 progress retains a
  failure while stop cleanup retries.
- [`retention-command.ts`](retention-command.ts): `advanceRetentionCommand`
  starts the maintenance script detached and polls its saved process.
  Its journal identity and output offsets survive reconstruction.
- [`retention-stop.ts`](retention-stop.ts): `stopRetention` saves the
  attempt's stop request before it contacts the provider. Later confirmation
  uses that time. An already stopped sandbox with no saved request keeps
  its earlier disk dates.
- [`disk-retention-state.ts`](disk-retention-state.ts):
  `advanceDiskRetentionState` saves the original maintenance deadline in
  native lifecycle state before the first provider call. It also saves the
  maintenance command identity and process. It keeps the failure after
  cleanup and caps active maintenance alarms at the deadline.
- [`retention-data.ts`](retention-data.ts): saved phase progress and the
  resource eligibility lookup used when a confirmed stopped workspace shows
  an error. The lookup reuses the shared owner, org, and archive predicate.
  Confirmed stop finalization clears the D1 progress with the native attempt.
- [`durable-scheduling.ts`](durable-scheduling.ts): `writeLifecycleState`,
  the shared lifecycle state write. `scheduleLifecycleState` sets the due
  time of the lifecycle state. `publishLifecycleState` runs the `changed`
  hook with its stored retry, as
  [The shown state](recovery-and-shown-state.md#the-shown-state) says.
- [`workspace-alarm.ts`](workspace-alarm.ts): `runWorkspaceAlarm`, the
  lifecycle part of each alarm run. It runs the lifecycle owners whose due
  time has come.
  [`workspace-task-alarms.ts`](workspace-task-alarms.ts):
  `taskWorkspaceStorage` gives each lifecycle owner its own due time in
  `WorkspaceAlarms` of [`alarms.ts`](../features/alarms.ts), as
  [The object alarm scheduler](alarm-scheduler.md) says.
- [`durable-journal.ts`](durable-journal.ts): `WorkspaceEventJournal`.
- [Provider switches](provider-switches.md#key-code): hidden builds, member waits, atomic account publication, and lifecycle wakes.
- [Image builds](image-builds.md#key-code): the entries of build admission,
  build jobs, failures and allocation recovery, refreshes, build logs and
  timers, the image coordinator, the image software and runtime, and the
  shared software images.
- [`saved-script.ts`](saved-script.ts): `SavedScript`, which hides the text
  of a saved install or startup script. Only `savedScriptCommand` turns it
  into a Bash command. [`lifecycleCommand`](command-intents.ts) runs each step once.
- [Repository layout](repository-layout.md#key-code): the repository entries.
- [The default branch at a create](default-branch.md#key-code): the fetch
  and branch commands of a create.
- [Continue](continue.md#key-code): the Continue entries, the shared
  local-work check, and the branch name of a create and of Continue.
- [Repository change](repository-change.md): the job of a repository
  change in `repository-change*.ts`, and `workspace-jobs.ts`, which owns
  both jobs. `recordedRepositoryLocations` and `heldRepositoryIds` in
  [`repository-location-data.ts`](repository-location-data.ts) read the
  folder record, or null for a workspace without one.
- [`tokens.ts`](tokens.ts): the encrypted workspace token and
  `authenticateWorkspaceToken`.
- [`runtime.ts`](runtime.ts): `LifecycleEnvironment`, `workspaceRuntime`,
  and `imageRuntime`.
- [`repair.ts`](repair.ts) and [`repair-data.ts`](repair-data.ts): bounded Cron repair with shared eligibility rules and persisted retry signals.
- [`worker/workspace.ts`](../workspace.ts): the composed `Workspace` class.
  [`worker/workspace-lifecycle.ts`](../workspace-lifecycle.ts) exposes its lifecycle methods.
- [Member receivers](../members/workspace-receiver.ts) install durable generations, drain active phases, and restore maintenance timers.
