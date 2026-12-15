# Automatic restart drops the warnings of its command

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-17, from the check of review finding 402 of the branch `calummoore/terminal-tabs-implementation-l5ml`. Narrowed on 2026-12-09 to the automatic restart, on branch `calummoore/instabox-sandbox-provider-2bkv`.
- **Location:** `worker/lifecycle/software-restart.ts:45-48` (`RESTART_COMMAND`), `runSoftwareRestart` in the same file at line 103, `worker/lifecycle/automatic-restart.ts`, `terminalRestartCommand` in `worker/terminal/support.ts:51-62`, and the warning types in `worker/warnings.ts`.
- **Reason:** The gap is older than the Instabox change: on `origin/main` the command already printed both warnings, and the Worker already read only its exit code.

- **Source:** Review.
- **Category:** Process.
- **Terms:**
  - **Automatic restart:** The restart of the app's software that the Worker starts by itself when the runner of a running cloud computer stays away while a message waits. [Automatic restart](../../docs/protocol/restart-the-software.md#automatic-restart) states its rules.
  - **Restart:** The action in the workspace header. It restarts the whole cloud computer cold, and runs no restart command.
- **Background:**
  - Instabox decision 10 A, which Cal chose on 8 December 2026, made the header Restart a cold stop and a start of the whole cloud computer. Before it, the header Restart ran `RESTART_COMMAND` too.
  - Now only the automatic restart runs `RESTART_COMMAND`, through `runSoftwareRestart`.
  - The command restarts the agent runner, the preview relay, and the terminal service. It prints a warning that starts with `conductive:` to its error output when the preview relay or the terminal service does not restart (`software-restart.ts:47`, and `terminalRestartCommand` in `worker/terminal/support.ts`). The command then still exits 0, so the automatic restart still succeeds.
  - The Worker reads only the exit code and the time limit of the command.
- **Problem:** The warnings reach no log, so nobody can see that a relay or a terminal service did not restart in an automatic restart.
- **Impact if no action:** A failed restart of the relay or the terminal service is invisible to the operators.
- **Root question:** How does a failed step of an automatic restart that still succeeds reach the operators?
- **Options:**
  - **A.** Log a warning in the Worker when the command output holds a `conductive:` warning line, with no secret data. Effort: Small.
  - **B.** Make the command report each step result in a fixed format, and record each failed step as a warning of the Worker's warning types. Effort: Small.
- **Left out:** Failing the automatic restart for a failed relay or terminal step. [Automatic restart](../../docs/protocol/restart-the-software.md#automatic-restart) says that it still succeeds when only the restart of the terminal service fails, and the command treats a failed relay restart the same way.
- **Wider fix:** B. Each later step of the command gets the same report.
- **Previous examples:** None found.
- **Related:** `plans/follow-ups/restart-hold-delivery-after-submission.md` and `plans/follow-ups/remove-earlier-worker-restart-steps.md`: the same code in `worker/lifecycle/software-restart.ts` and `automatic-restart.ts`. No options conflict. Make the second change on top of the first.
- **Recommendation:** B. A fixed format names each failed step, and the Worker's warning types already reach the operators.
- **Action:** fix after merge, apply B, because the gap is on main too and costs no user any function.
