# A turn end needs a required cause

- **Severity:** Medium. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-01, from `calummoore/agent-scheduling-wake-future-nlp0`, review finding 21 D.
- **Location:** `worker/chat/turn-completion.ts`, `worker/chat/turn-lifecycle.ts`, `worker/chat/runner-unsupported.ts`, `worker/chat/runner-login-failure.ts`, and `worker/chat/runner-repository-move.ts`.
- **Reason:** The version refusal has a direct fix. A required cause changes the shared end operation and its other refusal paths.

- **Terms:**
  - **Turn end:** The Worker operation that saves the final state of an agent turn and decides what happens to its waiting input.
  - **Refused end:** An end whose cause prevents the Worker from giving the turn to the runner.
- **Background:** Unanswered scheduled wake-ups can move from an interrupted turn. The Worker ends a turn when it refuses an outdated runner. It also ends turns when the login cannot run or when the runner cannot use the workspace's repository.
- **Problem:** `TurnEnd` and `runnerEnded` can receive an end without a cause that tells them to settle input. The version refusal sets its own flag. Login and repository refusals remove individual scheduled commands before calling the turn-end operation.
- **Impact if no action:** A new refusal can leave a replacement turn waiting for a runner that cannot run it. Each later refusal can add another failure row.
- **Root question:** How does each refusal end a turn and settle its input at the same point?
- **Options:**
  - **A.** Keep a separate input rule at each refusal call site. Each new call site must apply the rule before it ends the turn. Effort: Small.
  - **B.** Require a `recoverable` or `refused` cause on `TurnEnd` and `runnerEnded`. Pass `refused` from completed version, login, and repository refusals. A refused end passes no input to a continuation, including a stopping turn whose first wake-up was refused. Remove the scheduled command removals in `worker/chat/runner-login-failure.ts` and `worker/chat/runner-repository-move.ts`. Effort: Medium.
- **Left out:** Repeating the version failure loop for each new turn can create a new turn for the same input indefinitely.
- **Wider fix:** B. Each caller must choose how the operation settles the input.
- **Previous examples:** `worker/chat/runner-version.test.ts` covers a queued wake-up and a stopping turn whose first wake-up was refused. Each test checks two outdated connections and one failure row.
- **Related:** [A refused first command leaves a turn running](refused-first-command-leaves-turn-running.md) covers when an ordinary first command ends after a reconnect. The required cause applies when the Worker ends a turn.
- **Recommendation:** B. It gives each terminal refusal the same input rule.
- **Action:** fix after merge, apply B, because login and repository refusal paths also call the shared operation.
