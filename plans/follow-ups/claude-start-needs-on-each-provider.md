# A start failure of an agent program stays hidden

- **Severity:** Medium. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-12, from branch `calummoore/claude-2-1-339-performance-improvements-tgbp`, review round 1, finding 1. On 14 December 2026 the user asked for the check of option A on E2B and Instabox. That check ran, and this item now holds the rest of the finding.
- **Location:** `image/release/conductive-runner.service:6-18`, `image/runner-start.sh`, `runner/sdk-helper/src/providers/claude-process.ts:23-25`, `runner/sdk-helper/src/providers/lifetime.ts`, `image/e2b/runtime-probe.py:25-35`, `image/instabox/live-probe.py`, [Before a real org runs on Instabox](../../docs/sandbox-provider-accounts.md#before-a-real-org-runs-on-instabox).
- **Reason:** The check found no current fault on any provider, so a guard against a later fault can wait until after the merge.

- **Terms:**
  - **Provider:** the company that runs a cloud computer: Boat, E2B, or Instabox. A new org gets Boat until an operator changes the weights, as [Sandbox provider accounts](../../docs/sandbox-provider-accounts.md) says.
  - **Pinned program:** the `claude` program of the Claude Agent SDK that `runner/sdk-helper/package.json` pins. The runner starts it for each Claude turn.
  - **Runner service:** the systemd unit `conductive-runner.service`. The runner and the agent programs inherit its limits. It sets no limit of its own, so the systemd default limits of the computer apply.
  - **Start needs:** what the pinned program needs to start on Linux.
- **Background:**
  - The Claude Code 2.1.339 changelog says that its Linux program needs a stack limit of at least 540 KB. It may fail to start with `vm.overcommit_memory=2`, or with a data size limit under about 7 GB.
  - The repository sets no overcommit value and no limit in any image or unit.
  - The helper starts `claude` with its standard error set to `ignore`, at `runner/sdk-helper/src/providers/claude-process.ts:23-25`.
  - When the program exits with a code other than 0, or with a signal, the SDK throws its own text, such as "Claude Code process exited with code 3". `runner/sdk-helper/src/providers/claude.ts:235-236` passes that text on. When the output ends cleanly, the turn fails with "The agent process ended.", at `claude.ts:229-234`. Neither text holds the error output of the program.
- **Evidence:** On 12 and 14 December 2026, a script downloaded the Linux x64 program of SDK 0.3.339 from npm, checked its digest against `runner/sdk-helper/package-lock.json`, and ran it as `user` under the systemd default limits. `claude --version` printed `2.1.339 (Claude Code)` on each computer below, and a headless start reached its first model request.
  - Boat, kernel 7.0.0-44: `vm.overcommit_memory` 0, soft stack limit 8 MB, no data limit. The runner service had the same limits.
  - Instabox, a new machine from the base snapshot `cnd-base-202612081337-13da71`, kernel 6.18.60-instabox: overcommit 0, soft stack limit 16 MB, no data limit.
  - E2B, a new sandbox from the public `base` template, kernel 6.1.190+, 480 MB of memory: overcommit 0, soft stack limit 8 MB, no data limit. The E2B key of the check reaches a team with no Conductive template. No Conductive image sets an overcommit value or a limit, so the Conductive template is expected to give the same values. Nobody read them on that template.
  - In a disposable E2B sandbox, `vm.overcommit_memory=2` made the program crash at once with "oh no: Bun has run out of memory". A stack limit of 512 KB made it fail with "RangeError: Maximum call stack size exceeded." A data limit of 6 GB still worked.
- **Problem:** Each provider meets the start needs today. A later image, kernel, or provider setting can break them, and nothing checks the start of a pinned program on each provider. When the start fails, the runner log shows no cause. The chat shows at most an exit code or a signal.
- **Impact if no action:** A change of a provider can stop every Claude turn there, and only the exit code in the chat hints at the cause.
- **Root question:** How does the runner find a start failure of a pinned agent program on a provider, and show its cause?
- **Options:**
  - **A.** Done on 14 December 2026, as the evidence above says. On one E2B sandbox and one Instabox sandbox, read the overcommit value and the limits, and run `claude --version` as `user`.
  - **B.** Set `LimitSTACK=8M` and `LimitDATA=infinity` in `conductive-runner.service`. Cost: `LimitSTACK=8M` also lowers the hard stack limit from unlimited to 8 MB, so a tool command can no longer raise it. A unit change applies only at the next start of the unit, not at an in-place update. Effort: Small.
  - **C.** Do B. Also add a `sysctl.d` file with `vm.overcommit_memory=0` to each provider image. Cost: it overrides the memory policy of a provider for the whole computer. Each provider already uses 0. Effort: Medium.
  - **D.** Write the first lines of the program's error output to the runner log when it fails at start. Cost: the log must not keep secrets, so the text needs a filter. Effort: Medium.
  - **E.** Before the runner confirms a new release, run each pinned agent program with `--version` and a short timeout. On a failure, do not confirm. The existing fallback then brings back the previous release, as `image/install.md:219-226` says. Cost: a Rust change with tests. It is a new rejection path. Effort: Medium.
  - **F.** Add "the pinned `claude` and `codex` programs start" to the E2B runtime probe `image/e2b/runtime-probe.py` and to the Instabox live probe `image/instabox/live-probe.py`. Cost: the probes read the newest published release, so they prove a pin only after its release. Effort: Small.
  - **G.** In `image/runner-start.sh`, raise only the soft stack and data limits up to the hard limit when they are lower. Never lower a limit. Cost: one launcher change. Overcommit stays a provider setting. Effort: Small.
  - **H.** Read the public `e2b-dev/runtime` code for an overcommit setting. Cost: the hosted setup can differ, so this is weak evidence. Effort: Small.
  - **I.** When the agent program exits before its first message, write its exit code and signal to the runner log. Write no error text. `runner/sdk-helper/src/providers/lifetime.ts:27` reads `exitCode` and `signalCode` only to see whether the program ended. Cost: a small helper change and a test. Risk: an exit code alone does not name the cause. Effort: Small.
  - **K.** Add "the pinned agent programs start" to the go-live list under [Before a real org runs on Instabox](../../docs/sandbox-provider-accounts.md#before-a-real-org-runs-on-instabox). Effort: Small.
- **Left out:**
  - Change nothing: a later provider change then stops turns with no cause in the log.
  - An SDK option: no SDK option changes how the program starts.
- **Wider fix:** E. It catches any start failure of a pinned agent program on any provider, whatever the cause. It adds a rejection path, so the user must choose it.
- **Previous examples:** None found.
- **Related:**
  - `plans/follow-ups/agent-end-cause-not-recorded.md`: the same cause of a hidden failure. Both items name `runner/sdk-helper/src/providers/claude-process.ts:24`, where the error output of the program goes to `ignore`. Its option A writes the exit code, the signal, and the last lines of error output of each agent end to the runner journal. Option I here is a smaller part of that option A: only the exit code and the signal, only for an exit before the first message, and no error text, so it needs no filter for secrets. Option D here is the error output part of that option A, for a start failure only. A fix of either item keeps the other in view. No options conflict.
- **Recommendation:** F with I. F repeats the check of A at each image build of E2B and Instabox. I names the exit of a later start failure in the log.
- **Action:** decide after merge, because the check found no fault on any provider, and the guard is new work that the user chooses.

## Notes on the options

- The letter J was never used in this item. The letters stay as recorded.
- The check of the first review recommended G with K and I. G guards only the stack and data limits, which are already enough on each provider.
