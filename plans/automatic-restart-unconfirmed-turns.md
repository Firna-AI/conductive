# Automatic restart for turns that the runner never started

Status: Active. On branch `calummoore/restart-recover-a-sent-turn-the-runner-3puk`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

On 30 November 2026, a turn of workspace #443 in another org showed Working
for 21 hours. At 16:25:33 UTC the Worker sent the first turn of the
workspace to the runner, set the turn to running, and marked its message
sent. The runner never received the turn. At 16:28:33 the runner installed
a new release at idle, and that release never connected again. The
automatic restart did not start, because it starts only for a message that
is still queued. On 1 December the member sent "status?". That queued
message most likely started the automatic restart, which then ended the
lost turn as stopped. The Worker logged that end without a stop request,
and the first message got no reply.

The change makes the automatic restart also cover a turn that the runner
has not started. The restart keeps such a turn open, and the Worker sends
it, and then its later messages, to the runner again when the runner is
ready. When the kept turn ends with no finished reply, each of its later
messages that still waits moves to a turn of its own after it. The change does not cover a runner that stays
connected but never starts a turn. A sibling workspace changes the runner
connection in `crates/cnd-runner/`, so this change makes no Rust change.

Contract owners:

- [Restart the software](../docs/protocol/restart-the-software.md#automatic-restart).
- The [chat key code](../worker/chat/key-code.md) and the
  [workspace object](../worker/lifecycle/workspace-object.md#automatic-restart)
  READMEs.

## Decisions

### Decision 1: the automatic restart covers a turn with no start

Cal chose A on 1 December 2026, as item 2 of the diagnosis of workspace
#443.

- **Root question:** What should happen to a turn that the runner does not
  confirm within a set time?
- **Options:**
  - **A.** Let the automatic restart also apply to a turn with no
    `turn.started` after a time limit while the runner is away.
  - **B.** After a time limit with no confirmation, end the turn with a
    visible error that says to send the message again.
  - **C.** Keep the turn open, and show an offline notice when the runner
    stays away for more than a few minutes.
- **Reason:** A recovers with no action of a member, and it reuses the
  existing automatic restart.
- A turn that the runner confirmed with `turn.started` still does not start
  an automatic restart alone. Reason: a runner that lost its connection can
  still run that turn, and a restart stops it.

## Design

Each call below is my call of 1 December 2026. The task message asked me to
settle these points. The runner facts come from
`.context/automatic-restart-unconfirmed-turns/runner-turn-research.md`.

1. **The mark of a turn with no start.**
   - **Root question:** How does the Worker know that the runner has not
     confirmed the start of a turn?
   - **Options:**
     - **A.** A pending `turn` command marks such a turn. The Worker
       removes that command only when the runner sends `turn.started` for
       its message, or when the turn ends. A pending `message` command
       still counts only while its message is queued.
     - **B.** A new stored flag on the turn, set at `turn.started`. It
       needs a compatible path for older records, and it repeats the
       pending command.
     - **C.** The `started` flag and `startedAt` of the stored turn. The
       Worker sets them when it sends the turn, not when the runner starts
       it.
     - **D.** The `sent` state of a message. A later message of a started
       turn is also sent, and it must not start a restart.
     - **E.** Do A through one shared rule: an open turn with a pending
       `turn` command has no confirmed start. The waiting count, the keep
       rule of design call 3, and the start check of the capability
       notices all use it. It also skips a stale command of a turn that
       ended.
   - **Left out:** a mark in the lifecycle state, because it adds stored
     state and can drift from the chat records. A scan of the chat history
     for `turn.started`, because it gives the same fact at a higher cost.
   - **Choice:** E, in place of my first choice A, after the options check.
     Reason: the record exists already for delivery after a reconnect. So
     the change adds no stored state and no migration, and the previous
     Worker reads the same records. One rule keeps every reader in step.
   - The waiting flag of the chat summary uses the same rule. The list
     mark reads that flag only while a workspace shows Starting. So during
     a start, the mark runs its light while a turn waits for its start.
     That meets [Workspace marks](../docs/protocol/workspace-marks.md),
     which defines a waiting message as a message that the agent has not
     received yet.
2. **The time limit.**
   - **Root question:** How long must a turn wait for its start before the
     automatic restart covers it?
   - **Options:**
     - **A.** The first message of such a turn counts as a waiting message
       under the two existing times. The runner has been away for at least
       3 minutes, and the oldest waiting message has waited for at least 1
       minute since the member sent it.
     - **B.** A separate time that counts from the send. The away period
       always starts after the send, so it changes nothing.
     - **C.** A longer time. Three minutes away already shows a stuck
       runner, and the member waits longer for nothing.
   - **Choice:** A. The Worker sends commands only to a ready runner, and
     the away period starts when a ready runner leaves. So a sent turn has
     waited at least 3 minutes for its start when the restart begins.
     Reason: no new time, and one rule for each message that waits.
3. **The turn at the restart.**
   - **Root question:** How does each message of a turn with no confirmed
     start get at most one run, and a reply or a clean end, across the
     automatic restart, also when the runner already holds the turn?
   - **Options:**
     - **A.** End the turn as stopped at the restart, as now. The member
       must then notice it and send the message again, as in the incident.
     - **B.** Keep each running turn with no confirmed start, and send it
       again with the same turn ID when the runner is ready, as after each
       reconnect. When the runner received that turn before the restart,
       it sends a stopped end for it before `runner.ready`, and it ignores
       a turn ID that it knows. So the turn runs at most once. But that
       end also drops the queued later messages of the turn.
     - **C.** End the turn, and move all its messages to a new turn. A new
       turn ID can run the same message twice when the runner received the
       old turn.
     - **D.** Do B, and move the queued later messages of each kept turn to
       a following turn, without an end of the kept turn. So they keep
       their reply also when the runner ends the kept turn.
     - **E.** End no turn before the restart command. After the fresh
       `runner.ready`, end each started turn that the runner did not end,
       send each turn with no start again, and move the queued later
       messages as in D.
   - **Left out:** a return of the turn to queued with the same turn ID.
     The Worker refuses the stopped end of the runner for a turn that is
     not marked started, and the runner ignores the repeated turn. So the
     turn never ends. A read of the runner state file before the restart,
     because E gets the same facts from the events of the runner.
   - **Choice:** D, in place of my first choice B, after the options
     check. Reason: the first message runs at most once, each later message
     keeps its reply, and no member must send a message again. The manual
     Restart already sends such a turn again, because it ends no turn in
     the Worker.
   - E stays out of this change. It also changes the end of the turns that
     the runner started, which decision 1 does not cover.
   - A turn that a member asked to stop ends as stopped, as before. When
     the automatic restart fails, the error state ends the kept turn as
     stopped, as it ends each running turn now.
   - Review fix of 1 December 2026, my call after review finding 1 and its
     check: a message sent during the restart joins the kept turn when no
     following turn exists, and a runner end of the kept turn would drop
     it. So the kept turn carries a stored mark, and a runner end of it
     that is not finished first moves its queued messages to a following
     turn. The mark is an optional field of the stored turn, which the
     previous Worker ignores. A move only of queued messages runs no
     message twice, because the runner saves only the first message of a
     turn. Rejected: a rule that keeps new messages out of the kept turn
     until a release, because each release signal can come from the old
     runner process.
   - Review fix of 1 December 2026, my call after review findings 7, 8, and
     9 of round 2 and their checks: D changes to G. The restart no longer
     moves the later messages. The kept turn keeps them, so they go to the
     runner after the kept turn when it is sent again. Each end of the kept
     turn that is not finished moves them to a following turn, also an end
     that the Worker writes. Reason: a Stop that cancels a watch wake at
     the front of messages that the restart moved left their turn with no
     start, and the move at the end already keeps the later messages.
     The move helper now removes each source command itself, so that a
     second move cannot copy a message twice. A resend of an unconfirmed
     running turn that the login check or the repository check refuses now
     fails the turn at once with its cause, as the protocol requires for
     each turn. Rejected: a repair of the waiting turn at the wake
     cancellation, because it reaches code outside this change; it is a
     follow-up item, `plans/follow-ups/wake-cancel-leaves-turn-without-start.md`,
     because the same stuck turn has a rarer path on `origin/main`.
4. **The other conditions.** Each other condition of the automatic restart
   stays. The provider shows the sandbox as running. The runner has been
   away for at least 3 minutes. No Restart, start, Continue, or repository
   change runs. The state allows a Restart. The org and the owner are not
   suspended. The Worker starts at most one automatic restart in each away
   period.

## Milestone 1: Documentation and protocol

Depends on: none

The protocol doc states decision 1 and the design above as requirements.
The public guides and the legal pages change where they restate the
changed facts.

- [x] Update "Automatic restart" in
      `docs/protocol/restart-the-software.md`: decision 1 with its date and
      reason, a message that waits because its turn has not started, and
      the kept turn at the restart. Check each other doc under `docs/` that
      restates these facts.
- [x] Read both legal pages, `src/marketing/terms.ts` and
      `src/marketing/privacy.ts`, and each public guide in
      `src/marketing/docs/`, in full. Update each sentence that restates a
      changed fact.

## Milestone 2: The Worker

Depends on: none

The Worker counts a turn with no start as a waiting message, and the
automatic restart keeps such a turn and sends it again.

- [x] Count the first message of each open turn with a pending `turn`
      command as a waiting message, through one rule that the start check
      of the capability notices also uses. The waiting flag of the chat
      summary follows, so update its test and its doc comment.
- [x] Keep each running turn with no start when the automatic restart ends
      the running turns, and move its queued later messages to a following
      turn (`worker/chat/workspace-stop.ts`,
      `worker/chat/workspace-operations.ts`).
- [x] Add the tests: a sent turn with no start while the runner stays away
      starts the automatic restart at 3 minutes, not before, and goes to
      the runner again at readiness. A runner that received the turn ends
      it once, with no second send. A queued later message of that turn
      then goes to the runner in a turn of its own. A started turn alone
      does not start the automatic restart. The existing tests of the other
      conditions still pass.
- [x] Update `worker/chat/key-code.md`, `worker/chat/README.md`, and
      `worker/lifecycle/workspace-object.md`.

Evidence: `.context/automatic-restart-unconfirmed-turns/test-evidence.md`.

## Milestone 3: Verification, commit, review, and pull request

Depends on: 1, 2

- [x] Run the targeted tests and the complete gate named in `AGENTS.md`.
      Evidence: `.context/automatic-restart-unconfirmed-turns/gate-1.log`.
- [x] Commit with Conventional Commits and push the branch.
- [x] Review the complete local diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report.
      - Round 1 of 1 December 2026: six findings, each confirmed by its
        check. Fix now: 1, 4, 5, and 6. Fix after merge: 2 and 3, merged
        into `plans/follow-ups/restart-hold-delivery-after-submission.md`
        and `plans/follow-ups/failed-restart-keeps-running-sessions.md`.
        Reports: `.context/reviews/calummoore/restart-recover-a-sent-turn-the-runner-3puk/`.
      - Round 2 of 1 December 2026: four findings, each confirmed by its
        check. Fix now: 7, 8 (with its wider fix after the merge), 9, and
        10. This is the second and last fix round.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request. Its description gives the decisions and the
      design calls of this plan with their dates, a permalink to this plan,
      and the follow-up items that the change adds.

## Post-merge follow-up (non-blocking)

- [ ] On a live test workspace, block the runner before it starts a sent
      turn. Check that the automatic restart starts about 3 minutes after
      the runner left, and that the turn then gets its reply.
