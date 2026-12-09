# Runner has two in-place exec paths

- **Severity:** Low. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-09, from branch `calummoore/instabox-sandbox-provider-2bkv`, finding 201, its wider fix of round 1 of its review.
- **Location:** `crates/cnd-cli/src/runner_update/process.rs`, `crates/cnd-cli/src/runner_update/swap.rs`, `crates/cnd-cli/src/runner_reload/`
- **Reason:** The direct fix tests the relaunch now, and the release swap is older code outside the branch.

- **Terms:**
  - **In-place exec:** The runner replaces its own program in the same process, so that programs that agents started keep running.
- **Background:** The runner execs in place twice: the release swap installs a new release, and the relaunch at a memory resume reads new settings. `SystemSwap::exec` and `SystemSwap::relaunch` build their commands apart. Review finding 201 added a real test of the relaunch only.
- **Problem:** `SystemSwap::exec` has had no test of its real exec since pull request #408.
- **Impact if no action:** A change can break the release swap exec, and no test fails.
- **Root question:** How does one in-place exec, tested once with each caller, serve both the release swap and the relaunch?
- **Options:**
  - **D.** Give `SwapProcesses` one in-place exec that takes explicit values and arguments. The release swap passes its whole environment and no arguments. Cover it with the self-exec test of the relaunch, one case for each caller. Effort: Medium.
- **Left out:** Two separate real tests, because they keep two copies of the exec code. Only one approach is real: one exec with a test for each caller.
- **Wider fix:** D.
- **Previous examples:** Review finding 201 of branch `calummoore/instabox-sandbox-provider-2bkv`.
- **Recommendation:** D. One exec path then has one real test for each caller.
- **Action:** fix after merge, apply D, because it changes the release swap, which the branch did not change.
