# A refused first command leaves a turn running

- **Severity:** High. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-01, from `calummoore/agent-scheduling-wake-future-nlp0`, the check of review finding 14.
- **Location:** `worker/chat/runner-login-failure.ts`, `worker/chat/runner-command-preparation.ts`, `worker/chat/turn-lifecycle.ts`, and `worker/chat/turn-completion.ts`.
- **Reason:** An ordinary first command already had this behavior on `main`. The wake-up fix changes the scheduled path.

- **Terms:**
  - **First command:** The command that asks the runner on the cloud computer to start a turn.
  - **Acknowledgement:** A runner event that lets the Worker remove a pending command.
- **Background:** The Worker marks a turn running before its first command reaches the runner. A successful socket send leaves the command pending until the runner acknowledges it. The Worker checks the sender and login again when it retries that command on a new connection.
- **Problem:** The default `failCommandLogin` path refuses to end a turn marked running. If the first send never reached the runner, it has no turn to finish. The session can stay busy, and its later input can stay queued indefinitely.
- **Impact if no action:** A member can see a busy chat without work progressing. The stuck turn can hold the computer awake.
- **Root question:** How should the chat settle a turn when a reconnect refuses its first command?
- **Options:**
  - **A.** Use `TurnLifecycle.stop` and the existing interrupt response to settle the refused turn. Use the turn-end operation in `TurnCompletion` to move valid unacknowledged input in order. Keep the refused input out of dispatch and preserve the agreed retry policy for ordinary messages. Test a first send lost before the runner reads it and a replayed start before the interrupt response. Effort: Medium.
  - **B.** Keep a separate start-acceptance state for all runner commands and hold later messages until the first command is accepted. This changes dispatch for existing runners. Effort: Large.
  - **C.** Finish the refused turn immediately and send an interrupt before the moved input. This needs separate handling for a late start and for a runner that still has the old turn active. Effort: Medium.
- **Left out:** Sending the refused command would bypass the new access check. Leaving the turn running would still strand the input.
- **Wider fix:** A. The turn lifecycle can apply one stop and continuation rule to each refused first command.
- **Previous examples:** A scheduled wake-up uses the interrupt response to settle a refused first command. `worker/chat/session-wake-up-refused.test.ts` covers both transport cases.
- **Related:** [Runner liveness after a provider stop](runner-liveness-after-provider-stop.md) describes the difference between a send and an acknowledgement during recovery. [Turn end required cause](turn-end-required-cause.md) sets the input rule once an end is decided. This item also has to settle an ordinary first send whose receipt is missing.
- **Recommendation:** A. It uses the existing runner protocol and provides a confirmed end before another turn starts.
- **Action:** fix after merge, apply A, because the ordinary command path is outside the scheduled wake-up change.
