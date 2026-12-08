# Sub-agent progress in the chat

Status: Active. On branch `calummoore/sub-agent-no-activity-8j1p`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

A member who watches a turn cannot see what a sub-agent does. A sub-agent
is an agent that the main agent starts with the Claude `Agent` tool, or
with the Codex collaboration tools. The runner drops every message of a
sub-agent (`runner/sdk-helper/src/providers/claude-events.ts:123`, and the
child threads in `codex.ts`). In the pinned Claude SDK, the `Agent` tool
runs in the background by default, so its line says "Used Agent" at once.
Background work decision 3 then hides the wait. Cal reported a turn that
showed only "Working 27m 28s" (2026-12-08).

The change keeps the `Agent` line running while its sub-agent works. A new
optional `progress` field on the tool call carries the step count, the
current step, and the start and end times. The app draws a muted second
line with a clock that moves. A background command line also stays running
until the command ends. A closed run of tool calls that holds a running
call shows a spinner on its line. Codex sub-agents get the same line.

Out of scope: the full transcript of a sub-agent, a separate tasks panel,
and older runners, which keep today's behaviour until they update.

## Decisions

All answered by Cal on 2026-12-08, after a brainstorm. The notes are in
`.context/sub-agent-activity/brainstorm.md`.

1. **How does a member see what a sub-agent does?** B: a progress field on
   the `Agent` line, drawn by the app. Rejected: A, progress text in the
   line's detail, because the clock cannot move and the runner then owns
   user-facing words. C, a live line that is not history, because it needs
   a new runner message and leaves nothing after the turn. D, the
   sub-agent's own tool calls nested under the line, because it stores 2 to
   3 events for each step and adds the most clutter. Also left out: change
   nothing, foreground-only sub-agents, a heartbeat from the model gateway,
   a transcript pulled on a click, and a tasks panel. This changes
   background work decision 3 for sub-agents.
2. **Do background commands also show that they still run?** B: a
   background command line stays "Running" with a spinner until the
   command ends. It gets no progress text. Rejected: A, sub-agents only.
3. **Do Codex sub-agents get the same view?** B: yes, in this change.
   Rejected: A, Claude only with a follow-up item.
4. **Model-written progress summaries?** A: off. The progress text is the
   step count and the SDK's activity text. Rejected: B, on, because it
   spends extra model requests on the member's login.
5. **A running sub-agent inside a closed run?** B: the line of the closed
   run shows a spinner while a call in it runs. Rejected: A, keep the fold
   rules as they are.

## Design calls

My calls, 2026-12-08:

- The helper sends at most one progress update for each sub-agent every
  10 seconds, plus the start and the end. Reason: it limits stored events.
- The steps of a nested sub-agent count into the line of its top-level
  `Agent` call, through `parent_task_id`. Reason: one line for each call.
- After the end, the line keeps the step count and the duration, and the
  usual Failed or Stopped ending. Reason: a finished line still says what
  happened.
- Copies and `read_session` keep today's text of a tool line, without the
  progress. Reason: transcripts stay short and stable.
- Old runners keep today's behaviour until they update. Reason: no
  migration is needed. An older Worker drops the unknown field, because it
  copies only known fields (`worker/chat/agent-events.ts:54-83`).
- The current step text is capped and goes through the runner's text
  filter and the workspace secret filters, as the tool detail does.
- During the build, check whether a Codex turn can end while its
  sub-agent still runs.
- The clock uses the format of the Working clock of the turn, such as
  "12m 3s" (`formatDuration`), not "12m 03s". Reason: the two clocks sit
  in the same turn. Tabular figures keep the width of the clock steady.
  (Mockups, 2026-12-08.)
- Before the first step, the progress line shows only the clock. A zero
  count is left out, as on the line of a fold. After the end, the line
  drops the last step. Reason: the sub-agent no longer does it.
  (Mockups, 2026-12-08.)
- An `Agent` call keeps the icon of a tool of no known kind, the wrench.
  Reason: the app picks the icon by the kind of the call. (Mockups,
  2026-12-08.)
- When a stop or the background time limit ends a turn, each call that
  still runs ends with Stopped, with its steps and duration, as
  `app/chat/sub-agents/stopped` and `app/chat/background-limit` show.
  Reason: no line stays running after its turn. (Mockups, 2026-12-08.)

## The wire field

`ToolCall` in `crates/cnd-runner-interface/src/chat_events.rs` gets an
optional field, skipped when absent:

- `progress?: ToolProgress`, where `ToolProgress` holds:
  - `steps: number`: the tool calls of the sub-agent and its nested
    sub-agents, a non-negative safe integer.
  - `activity: string | null`: the current step, such as "Reading
    src/app.ts". Filtered like the detail. The Worker keeps at most 256
    bytes of it.
  - `startedAt: number`: Unix milliseconds.
  - `endedAt: number | null`: Unix milliseconds, set at the end.

Milestone 3 kept these names. `ToolProgress` lives in
`crates/cnd-runner-interface/src/tool_progress.rs`. My calls, 2026-12-08:

- `startedAt` and `endedAt` use the crate's `Timestamp`, as every other
  wire date does. Their TypeScript type stays `number`.
- With complete tool details, the runner sends the activity whole after its
  own filter, and the Worker cuts it after its filters. Otherwise the runner
  keeps the prefix that fits `TOOL_DETAIL_MAX_BYTES`, as for the detail.
  Reason: a cut before the Worker filter can leave the start of a secret
  value, as [Tool detail secrets](../docs/protocol/tool-detail-secrets.md)
  says.
- The Worker cuts an activity over its limit and does not refuse it.
  Reason: no new rejection, and the runner can send it whole.
- The Worker leaves out a progress that it cannot read, with the warning
  `tool_progress_invalid`, and keeps the tool update. The app reader also
  leaves it out. Reason: the call line is still right without it, as for
  the speed of a turn end.
- The private `tool.detail.part` path filters and cuts the activity of its
  start tool, and the cleanup of an ended temporary value masks the saved
  activity, as both do for the target.
- History compaction treats a progress update as any running tool update.
  The first position of an ended call now keeps no progress, as it keeps no
  detail. The final update holds the newest progress. While a call runs,
  the history keeps each of its progress updates.

Design call of the orchestrator, 2026-12-08: after its filters, the Worker
keeps the longest prefix of the activity that fits
`TOOL_ACTIVITY_MAX_BYTES`, 256 bytes. It normalizes and counts the text as
the detail, and gives no omitted count. The runner keeps its own rule above.
Reason: the current step is one line, and each progress update is a stored
event. The limit of the detail, 64 KiB, was rejected, because one line needs
no more. A runner cut at 256 bytes was rejected, because a cut before the
Worker filter can leave the start of a secret value. The protocol page was
new on this branch, an agent wrote its old limit, and no user decision
covered it. The new limit is in the protocol page and in
[Event limits](../runner/event-limits.md).

Contract owners:

- [Chat and events](../docs/protocol/chat-and-events.md).
- [Subagents and background commands](../docs/protocol/subagents-and-background-commands.md).
- [Background work](../docs/protocol/background-work.md).
- The [runner README](../runner/README.md) and
  [runner behaviour](../runner/behavior.md).

## Milestone 1: Mockups

Tags: mockup

Depends on: none

Show the new lines in the chat mockups.

- [x] Add states to the `app/chat` mockups: a running `Agent` line with its
      progress line and a moving clock, a finished one, a failed one, a
      stopped one, a running background command line, and a closed run
      with a spinner on its line.
- [x] Update the `components/chat/ToolGroup` mockup entry with the same
      call states.
- [x] Run `npm run mockups:check`. Smoke-test the changed pages.
- [x] Update the design and the TODOs of this plan for each problem that
      the mockups show. The pages: `app/chat/sub-agents` (canonical,
      `done`, `failed`, and `stopped`), the `sub-agent`, `running`,
      `sub-agents`, and `closed-running` variants of
      `components/chat/call-line`, `fold-line`, and `tool-group`, and
      `components/chat/progress-line`. The watch line of
      `app/chat/background-limit` now follows decision 2. The screenshots
      are in `.context/sub-agent-progress/`. The mockups showed these
      problems, now design calls or TODOs:
  - The clock uses the format of the Working clock, such as "12m 3s",
    not "12m 03s". Added as a design call.
  - On a phone, the short target `Agent` shrinks with the long task, to
    "Age…". Added as a TODO of Milestone 6.
  - A turn can end while a sub-agent or a background command still runs:
    a Stop, the background time limit, or an error. Added as a design
    call and as TODOs of Milestones 4 and 5.

## Milestone 2: Documentation and protocol

Depends on: 1

- [x] `docs/protocol/chat-and-events.md`: the progress line of a sub-agent,
      the running background command line, the spinner on a closed run, and
      the change to background work decision 3. Add status lines that link
      the later milestones.
- [x] `docs/protocol/background-work.md`: the same change to decision 3.
- [x] `runner/behavior.md` and `runner/README.md`: the runner no longer
      ignores sub-agents. It reads their task events.
- [x] Public guide `src/marketing/docs/sessions-and-chat.md`: what the
      member sees while a helper agent or a background command works.
- [x] Read both legal pages in full. Update each sentence that restates a
      changed fact.

## Milestone 3: The progress field

Depends on: 2

Add the field from the runner interface to the app reader, without any
producer yet.

- [x] Add `ToolProgress` and the optional `progress` field in
      `cnd-runner-interface`. Regenerate the TypeScript.
- [x] Runner: filter and cap the activity text, as the detail.
- [x] Worker: parse, limit, and store the field. History compaction keeps
      working.
- [x] App: `readTool` reads the optional field.
- [x] Tests for each layer. Rust checks and the targeted tests pass.

## Milestone 4: Claude progress

Depends on: 3

- [ ] Keep the `Agent` line running while its task runs. Link the task to
      the call through `tool_use_id` of `task_started`.
- [ ] Map `task_progress` to the progress field, with the 10-second
      throttle. Count nested sub-agents through `parent_task_id`.
- [ ] `readOutput` in `runner/sdk-helper/src/read-output.ts` reads the
      optional `progress` of a tool event. Today it copies only the older
      tool fields, so a round trip in a helper test drops the progress.
- [ ] End the line at `task_notification`: done, failed, or stopped, with
      `endedAt`.
- [ ] Keep a background command line running until its task ends, with no
      progress.
- [ ] Keep the parked sub-agent logic in `claude-orphans.ts` working.
- [ ] When the turn ends before a task ends, by a Stop, the background
      time limit, or an error, end each running `Agent` and background
      command line as stopped, with `endedAt`.
- [ ] Tests.

## Milestone 5: Codex progress

Depends on: 3

- [ ] Map `collabAgentToolCall` items to an `Agent` line.
- [ ] Count the items of each child thread as steps, and use the newest
      as the activity, with the 10-second throttle.
- [ ] Check whether a Codex turn can end while its sub-agent runs. Record
      the result here.
- [ ] When the turn ends before a child thread ends, end its `Agent` line
      as stopped, with `endedAt`.
- [ ] Tests.

## Milestone 6: The progress line in the app

Tags: ui

Depends on: 1, 3

- [ ] `CallLine` draws the progress line under a call with `progress`: the
      activity, the step count, and a clock that moves while it runs.
- [ ] `FoldLine` shows a spinner when the run is closed and a call in it
      runs. An open run hides it, because the call shows its own.
- [ ] Keep a short target, such as `Agent`, whole when the detail is long.
      Today the two shrink together, so a phone shows "Age…".
- [ ] The call lines of the folded work of an ended turn show the progress
      line too, as `app/chat/sub-agents/stopped` shows.
- [ ] A background command line shows "Running" with a spinner until the
      command ends, as `app/chat/background-limit/waiting` shows.
- [ ] Tests.

## Milestone 7: Verification, commit, review, and pull request

Depends on: every other milestone

- [ ] Run the targeted tests, the Rust checks, and the complete gate named
      in `CLAUDE.md`.
- [ ] Commit with Conventional Commits and push the branch.
- [ ] Review the complete local diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request. Its description gives the decisions and the
      design calls of this plan with their dates, a permalink to this plan,
      and the follow-up items that the change adds.

## Post-merge follow-up (non-blocking)

- [ ] Run a live Claude turn with a background sub-agent and a background
      command, and a live Codex turn with a sub-agent. Check the lines in
      the deployed app.
