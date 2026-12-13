# Claude 2.1.339 start unchecked on E2B

- **Severity:** High. **Likelihood:** Rare. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-12, from branch `calummoore/claude-2-1-339-performance-improvements-tgbp`, review round 1, finding 1.
- **Location:** `image/release/conductive-runner.service:6-18`, `image/runner-start.sh`, `runner/sdk-helper/src/providers/claude-process.ts:23-25`, `runner/sdk-helper/src/providers/lifetime.ts`, `image/e2b/runtime-probe.py:25-35`, [Before a real org runs on Instabox](../../docs/sandbox-provider-accounts.md#before-a-real-org-runs-on-instabox).
- **Reason:** Only a person with E2B access can run the check on E2B, the working agent of the branch has no E2B or Instabox credentials, and the user decides whether the merge waits for that check.

- **Terms:**
  - **Provider:** the company that runs a cloud computer: Boat, E2B, or Instabox. E2B runs real orgs. Instabox runs only test orgs, as [Before a real org runs on Instabox](../../docs/sandbox-provider-accounts.md#before-a-real-org-runs-on-instabox) says.
  - **Pinned program:** the `claude` program of the Claude Agent SDK that `runner/sdk-helper/package.json` pins. The runner starts it for each Claude turn.
  - **Runner service:** the systemd unit `conductive-runner.service`. The runner and the agent programs inherit its limits.
  - **Start needs:** what the pinned program needs to start on Linux.
- **Background:**
  - The Claude Code 2.1.339 changelog says two things about its start on Linux. Its program needs a stack limit of at least 540 KB. It may fail to start with `vm.overcommit_memory=2`, or with a data size limit under about 7 GB.
  - The runner service sets no `LimitSTACK`, `LimitDATA`, or `LimitAS`, and the repository sets no overcommit value.
  - The helper starts `claude` with its standard error set to `ignore`, at `runner/sdk-helper/src/providers/claude-process.ts:23-25`.
  - When the output of the program ends cleanly, the turn fails with "The agent process ended.", at `runner/sdk-helper/src/providers/claude.ts:229-234`.
  - When the program exits with a code other than 0, or with a signal, the SDK throws its own text, such as "Claude Code process exited with code 3" or "Claude Code process terminated by signal" and the signal. `claude.ts:235-236` passes that text on through `failureCause`, which keeps a text that it does not know as it is, at `runner/sdk-helper/src/providers/failure.ts:95`.
  - Neither text holds the error output of the program. So the cause of a start failure, such as a memory refusal under `vm.overcommit_memory=2`, stays hidden.
- **Problem:** On 12 December 2026, a Boat cloud computer had `vm.overcommit_memory` 0, a soft stack limit of 8 MB with no hard limit, and no data limit. On that computer, `claude --version` of 2.1.339 printed `2.1.339 (Claude Code)`. Nobody checked E2B or Instabox. The overcommit value is a kernel setting of each provider, so the Boat check proves nothing for the others.
- **Impact if no action:** If a provider kernel uses `vm.overcommit_memory=2`, no Claude turn starts there after the runner update. The chat then shows at most an exit code or a signal, and no log shows the cause.
- **Root question:** How do we learn whether each pinned agent program starts on each provider that runs real or test orgs?
- **Options:**
  - **A.** On one E2B sandbox and one Instabox sandbox, read `/proc/sys/vm/overcommit_memory`, the limits of the runner service, and `/proc/<runner pid>/limits`. Run `claude --version` from the new release as `user`. Cost: a person with access to each provider must run it. Effort: Small.
  - **B.** Do A. Also set `LimitSTACK=8M` and `LimitDATA=infinity` in `conductive-runner.service`. Cost: `LimitSTACK=8M` also lowers the hard stack limit from unlimited to 8 MB, so a tool command can no longer raise it. A unit change applies only at the next start of the unit, not at an in-place update. Effort: Small.
  - **C.** Do B. Also add a `sysctl.d` file with `vm.overcommit_memory=0` to each provider image. Cost: it overrides the memory policy of a provider for the whole computer. Linux already defaults to 0. Effort: Medium.
  - **D.** Do A. Also write the first lines of the program's error output to the runner log when it fails at start. Cost: the log must not keep secrets, so the text needs a filter. Effort: Medium.
  - **E.** Before the runner confirms a new release, run each pinned agent program with `--version` and a short timeout. On a failure, do not confirm. The existing fallback then brings back the previous release, as `image/install.md:219-226` says. Cost: a Rust change with tests. It is a new rejection path. Effort: Medium.
  - **F.** Add "the pinned `claude` and `codex` programs start" to the E2B runtime probe `image/e2b/runtime-probe.py` and to the Instabox live probe `image/instabox/live-probe.py`. Cost: the probes read the newest published release, so they prove a pin only after its release. Effort: Small.
  - **G.** A person with E2B access runs A on E2B. In `image/runner-start.sh`, raise only the soft stack and data limits up to the hard limit when they are lower. Never lower a limit. Cost: one launcher change. It applies with the same release, also at an in-place update. Overcommit stays a provider setting. Effort: Small.
  - **H.** Read the public `e2b-dev/runtime` code for an overcommit setting. On 12 December 2026 a search found only host setup. Cost: the hosted setup can differ, so this is weak evidence. Effort: Small.
  - **I.** When the agent program exits before its first message, write its exit code and signal to the runner log. Write no error text. `runner/sdk-helper/src/providers/lifetime.ts:27` reads `exitCode` and `signalCode` only to see whether the program ended, and it reports neither. The chat already shows the SDK text with the code or the signal, but only for a code other than 0 or a signal, and no log keeps it. Cost: a small helper change and a test. Risk: an exit code alone does not name the cause, so a memory refusal and another start failure can give the same code. Effort: Small.
  - **K.** Add "the pinned agent programs start" to the Instabox go-live list under [Before a real org runs on Instabox](../../docs/sandbox-provider-accounts.md#before-a-real-org-runs-on-instabox). Do not probe Instabox now. Cost: a test org on Instabox could meet a failure until then. Effort: Small.
- **Left out:**
  - Change nothing: nobody then knows whether Claude starts on E2B.
  - An SDK option: no SDK option changes how the program starts.
- **Wider fix:** E. It catches any start failure of a pinned agent program on any provider, whatever the cause. It adds a rejection path, so the user must choose it.
- **Previous examples:** None found.
- **Related:**
  - `plans/follow-ups/agent-end-cause-not-recorded.md`: the same cause of a hidden failure. Both items name `runner/sdk-helper/src/providers/claude-process.ts:24`, where the error output of the program goes to `ignore`. Its option A writes the exit code, the signal, and the last lines of error output of each agent end to the runner journal. Option I here is a smaller part of that option A: only the exit code and the signal, only for an exit before the first message, and no error text, so it needs no filter for secrets. Option D here is the error output part of that option A, for a start failure only. A fix of either item keeps the other in view. No options conflict.
- **Recommendation:** A. A read on one E2B sandbox proves the real risk, which is the overcommit value of E2B.
- **Action:** ask the user, because the check needs E2B access that the working agent does not have, and only the user can decide whether the merge of the 2.1.339 pin waits for that check.

## Notes on the options

- The letter J was never used in this item. The letters stay as recorded.
- I and K fit with A. I records the exit code and the signal of a later start failure. K keeps Instabox in its go-live list until a person checks it there.
- The check of this finding recommended G with K and I. G guards only the stack and data limits, which are already enough on the computers that anyone checked.
