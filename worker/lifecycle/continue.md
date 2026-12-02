# Continue

Continue moves a workspace to a new branch after its pull request merged.
It starts from the latest commit of the pull request's current base when
GitHub still has that branch. Otherwise, it uses the repository default.
The workspace keeps its
owner, name, sandbox, installed software, files, and sessions. The old
branch stays in the sandbox and on GitHub.
[Continue](../../docs/protocol/continue.md) and
[GitHub tokens](../../docs/protocol/github-tokens.md#continue) state the
requirements. This guide gives the durable job and the publication of this
code. [Continue commands](continue-commands.md) gives the local-work check,
the fetch, and the move. [Continue routes](continue-routes.md) gives the
routes and the errors. [Continue failures](continue-failures.md) gives the
failures, the recovery, and the stop causes.

## Routes

[Continue routes](continue-routes.md#routes) gives the two routes, their
requests and replies, and who may read a job.

## Admission

`reserveContinue` in [`continue-admission.ts`](continue-admission.ts)
admits a request in the chat queue:

- The object must be the object of that workspace, or the reply is 404
  `workspace_not_found`. Its member receiver must be active.
- `readMergeWorkspace` must find the workspace open to the member: an
  active member of an active org, a workspace that is not archived, and an
  installation that is not suspended. Every such member may continue.
- The workspace owner must be active, and the workspace must have a saved
  sandbox, because Continue can resume it.
- The job saves that sandbox and the provider account of the workspace
  record. Its commands use that saved account. Its resume and its check of
  local work go through the workspace record, and each phase checks that
  the record still names the saved account, as
  [Provider accounts](provider-accounts.md#routing) says.
- `expectedBranch` must be the current branch, or the reply is 409
  `workspace_branch_changed`.
- No turn may run or stop in the committed chat, or the reply is 409
  `workspace_turn_running`.
- Only one Continue runs at a time. A repeat by the same member from the
  same branch joins the running job. Any other request gets 409
  `workspace_continuing`.
- The new branch takes its name from `workspaceBranch` in
  [`workspace-branch.ts`](workspace-branch.ts), with the owner's current
  GitHub login, the workspace name, and the next task number. The publish
  write adds 1 to `workspaces.task_number`. It matches the earlier branch,
  so a repeated write changes nothing.
- An admitted Continue counts as activity of the workspace.

## The reservation

The active job is the reservation of the workspace, under
`lifecycle:continue`. A poll reads the saved reply under
`continue:job:<id>`. Continue writes this reply at admission and completion.
It contains `id`, `binding`, `member`, `outcome`, `publication`,
`stopCause`, and `failure`. `continue:branch:<old branch>` names the job
whose reply serves a repeated request. While the reservation exists:

- `turnDispatching` in
  [`workspace-integration.ts`](../chat/workspace-integration.ts) holds each
  turn in the chat queue, so no turn overlaps the branch change. Messages
  are still accepted, as normal chat rules allow.
- `Workspace.archiveWorkspace` in [`workspace.ts`](../workspace.ts) refuses
  Archive with 409 `workspace_continuing` while a Continue job is pending.
  The check runs in the same serialized run as the Archive.
- The lifecycle steps of the alarm run only to advance a queued start,
  such as the resume of Continue. A Resume of a member joins that start, or
  reads the running state.

When the job ends, the reservation ends, and the waiting runner commands
go out with the current branches.

## Phases

Each alarm run of the workspace object first runs the `continue` alarm
source, through `runWorkspaceAlarms` in
[`workspace-alarms.ts`](../workspace-alarms.ts). It advances the job, as
[The advance loop](#the-advance-loop) says. A provider wait never holds
the chat queue. Each phase first checks, with `authorizeContinue` in
[`continue-data.ts`](continue-data.ts), that the member still has access,
that the repository, installation, and branch are unchanged, that the
owner is active, and that the sandbox and its provider account are the
same.

1. `verify` refreshes the GitHub state as the member, and needs a merged
   pull request, or the job ends with 409 `workspace_not_merged`. It reads
   the current default branch separately from the pull request's real base.
   `continueBase` in [`continue-base.ts`](continue-base.ts) checks that base
   with the member's fresh GitHub user token. Only a missing branch falls
   back to the default. A failed GitHub read ends the job before any move.
2. `resume` starts a stopped computer through the normal resume as the
   member. That resume renews a revoked workspace token and runs the normal
   startup and readiness steps. Continue waits outside the chat queue until
   the sandbox runs, and queues the resume again while it stays stopped.
3. `check` runs the [local-work check](continue-commands.md#local-work). It
   also reads the [local commits](continue-commands.md#local-commits) for
   the fetch. Local work without `allowLocalWork` ends the job with
   `confirmation-required`, and no fetch or move has run. Continue anyway
   sends a new request with `allowLocalWork: true`, and the check runs
   again.
4. `fetch` runs the [staged fetch](continue-commands.md#the-fetch).
5. `move` runs the [branch move](continue-commands.md#the-move).
6. `publish` stores and publishes the new branch, as
   [Publication](#publication) says.

### The advance loop

One alarm run can advance the job more than once. An advance is one call
of `advanceContinue` in [`continue-progress.ts`](continue-progress.ts),
such as one poll of a running command. It returns the wait before the next
advance.

- The next advance is due at once when a phase changes, a command starts,
  or a command ends.
- A running fetch or move gives a wait of 250 milliseconds during its
  first 5 seconds. The job saves the command start time before it sends
  the start request. After 5 seconds, or if that time is missing, it
  waits 1 second.
- While the cloud computer starts, the next advance is due in 1 second.
- [A step that retries](continue-failures.md#failures-and-recovery) gives
  a wait of 1 second.

`WorkspaceContinue.advanceOwned` in [`continue.ts`](continue.ts) reads
the saved job after each advance. If the same job can advance at once,
the run advances it again. As in [The start loop](start-loop.md), one run
makes at most 6 advances. It starts no further advance once 5 seconds
have passed since its first advance began. The next alarm is due after
the last wait. If a limit stops the loop and the job can advance at once,
the next alarm is due at once.

## Local work

[Continue commands](continue-commands.md#local-work) gives the local-work
check of Continue.

## The fetch

[Continue commands](continue-commands.md#the-fetch) gives the staged fetch
and the reuse of the [local commits](continue-commands.md#local-commits).

## The move

[Continue commands](continue-commands.md#the-move) gives the branch move
and its exit statuses.

## Publication

`publishContinue` in [`continue-publication.ts`](continue-publication.ts)
runs after a good move. It never runs Git again.

- `storeContinuedBranch` writes the new branch to D1 only while the row
  still names the old branch, the same sandbox, and the same provider
  account, in an active org and a workspace that is not archived. The
  selected branch becomes the base branch of the workspace. A base equal
  to the live default is stored as null. It records only the live default
  branch on the repository.
- One chat transaction then commits `workspace.updated`, one
  `workspace.continued` note for each stored session, open or closed, the
  saved `continued` reply with the range of its event numbers, and the
  marker of the old branch. It also saves the outcome in the active job.
- A repeat of the publication finds the saved reply. It publishes the saved
  events again with their original numbers, and adds no event.
- After the first transaction returns, publication starts the D1 send
  from the committed job. A repeat starts the send from the active job
  that it read. The send runs in the background in both cases.
- Publication then schedules a fresh GitHub read of the new binding through
  the retry alarm of [the GitHub backend](../github/README.md#refresh-behavior).
  It clears the reservation if the same job still holds it.

## Labels

The job and each stored `workspace.continued` note keep the real names.
Git and each request use them. The Worker adds a masked label beside each
name that a screen shows, as
[Secrets that users enter](../../docs/protocol/tokens-and-secrets.md#secrets-that-users-enter)
requires.

- `publishContinue` writes each new note with its real names only. It
  replays a saved note through the `publish` of its authorized operation.
- The chat backend adds `displayBranch` and `displayBaseBranch` with fresh
  values at the write and at each replay, as
  [Branch and path labels](../chat/integration/README.md#branch-and-path-labels)
  says. It labels a note again when a tab, a page of the session history,
  or a transcript gets it. `filterContinued` of
  [the output fields](../../src/shared/output-fields.ts) fills the labels,
  and leaves out a label that equals its real name.
- So a tab that opened before a new start gets the labels of that start. A
  note from before these labels gets labels too, also in the transcript
  copy and the agent reads.
- The routes label the question. They hide each secret value in the stop
  message of `workspace_continue_failed`, as
  [Continue routes](continue-routes.md#labels) says.

## Failures and recovery

[Continue failures](continue-failures.md#failures-and-recovery) gives the
failures of a job, its recovery, and its stop causes.

## Step records

Each Continue job writes the job step records of
[Step timing](../../docs/protocol/step-timing.md#job-step-records), with
its own job ID. [Job step records](README.md#job-step-records) gives the D1
statements.

- Each phase of the job is one step. The `verify` step begins at the
  admission of the job, so it holds the wait for the first alarm.
- Each phase change ends the old step and begins the new step. The end of
  the job ends the open step: `done` when the job continued or asked about
  local work, and `failed` otherwise.
- Each phase change saves the step times in the active job. The active
  job also holds the start time of the current command. After the job
  saves its outcome, it sends all its step records to D1 in one batch.
- A stored job without step times, such as a job that an older Worker
  admitted, gets no records.
- A failed send logs a warning and drops the records. It never fails the
  job.
- Continue writes no run records.

## After Continue

- GitHub webhooks follow the new branch, because they read the branch of
  the D1 row.
- A refresh that captured the old branch fails its binding check and
  publishes nothing.
- Each later runner command carries the new branch, as
  [History and event order](../chat/history.md) says.

## Errors

[Continue routes](continue-routes.md#errors) gives the error of each
refusal.

## Key code

- [`continue.ts`](continue.ts) starts and polls Continue. It runs the
  advance loop and schedules the next alarm. It manages the fetch grant
  and handles cancellation. It saves phase timing and logs the safe
  warning when a job fails.
- [`continue-admission.ts`](continue-admission.ts): `reserveContinue`, the
  stored admission checks, and the name of the new branch.
- [`continue-progress.ts`](continue-progress.ts) advances the job by one
  step and returns the wait. It starts and polls commands and saves stop
  causes.
- [`continue-check.ts`](continue-check.ts) builds the local-work check
  and the isolated read of local commits. It reads both results from one
  command reply.
- [`continue-records.ts`](continue-records.ts) tracks the phase times and
  sends the D1 batch after the job saves its outcome.
- [`continue-failure.ts`](continue-failure.ts): `continueFailed`, the safe
  error `workspace_continue_failed`, with text from the stop cause and phase.
- [`continue-commands.ts`](continue-commands.ts): the fetch and move
  commands, and `continueBranchCommand`, the read of the actual branch,
  which also repairs `origin/HEAD` and the `gh-merge-base` setting on the
  new branch. The move and the read end with the reserved exit statuses,
  and write no Git text.
- [`base-change-commands.ts`](base-change-commands.ts) builds the shared
  commands for the staged fetch and the branch move. Continue can reuse
  local objects and falls back to a full fetch if reuse fails.
- [`continue-stop-causes.ts`](continue-stop-causes.ts): `ContinueStopCause`,
  the closed list of stop causes, and `CONTINUE_EXIT_CODES`, the reserved
  exit statuses. `readContinueStopCause` reads a stored cause.
  `continueCommandStopCause` gives the cause of an ended command.
- [`continue-data.ts`](continue-data.ts): `authorizeContinue`, the access
  check of each phase, and `storeContinuedBranch`, the guarded D1 branch
  write with its read-back check.
- [`continue-publication.ts`](continue-publication.ts) writes and replays
  each note with its real names. The chat backend adds the [labels](#labels).
  Publication starts the step-record send before it schedules the refresh.
- [`continue-output.ts`](continue-output.ts): `labelContinueResult`, which
  labels the question and the stop error of the routes.
- [`continue-types.ts`](continue-types.ts) defines the active job and the
  saved reply. `saveContinueReply` copies the fields that the reply needs.
  `readContinueJob` reads an older job without a provider account as the
  `boat` account. Its saved base supplies a missing default branch.
  A missing or unrecognized stop cause gives `unknown`.
- [`local-work.ts`](local-work.ts): the local-work command and its reader
  of NUL-separated records.
- [`workspace-branch.ts`](workspace-branch.ts): the branch name of a
  create and of Continue.
- [`continue.ts` route](../app-api/continue.ts): `continueRoute`.
- [`worker/workspace.ts`](../workspace.ts): composes Continue with Archive,
  GitHub, and the alarms, and gives its safe feature RPCs.
- [`worker/warning-continue.ts`](../warning-continue.ts): the fields of the
  safe warning of a stopped job: only fixed fields, and the normalized stop
  cause and phase.

## Tests

[Continue tests](continue-tests.md) gives the tests of Continue and their
fixtures.
