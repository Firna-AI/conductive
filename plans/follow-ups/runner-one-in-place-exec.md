# Runner has two in-place exec paths

- **Severity:** Low. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-09, from branch `calummoore/instabox-sandbox-provider-2bkv`, finding 201, its wider fix of round 1 of its review.
- **Location:** `crates/cnd-cli/src/runner_update/process.rs:36-57`, `crates/cnd-cli/src/runner_update/swap.rs` (the release swap that calls `exec`), `crates/cnd-cli/src/runner_reload/relaunch.rs:60-62` (the call of `relaunch`), `crates/cnd-cli/tests/runner_launcher_tests.rs:59`
- **Reason:** The fix changes the release swap, which is older code that the branch did not change.

- **Terms:**
  - **In-place exec:** The runner replaces its own program in the same process, so that the programs that agents started keep running.
  - **Memory resume:** The start after a stop that kept the memory of the sandbox, on E2B and Instabox.
- **Background:** The runner execs in place in two cases. The release swap execs the start script to run a new release. The relaunch at a memory resume execs the start script to read new settings, with only the values of the service start. `SystemSwap::exec` and `SystemSwap::relaunch` in `process.rs` build their commands apart. The test `a_memory_resume_runs_the_launcher_in_place_with_only_the_service_values` in `runner_launcher_tests.rs` runs the real relaunch in a child process.
- **Problem:** No test runs the real exec of `SystemSwap::exec`. Every release swap test uses `SwapProcessesMock` in its place.
- **Impact if no action:** A change can break the exec of the release swap, and no test fails.
- **Root question:** How does one in-place exec, tested once with each caller, serve both the release swap and the relaunch?
- **Options:**
  - **D.** Give `SwapProcesses` one in-place exec that takes explicit values and arguments. The release swap passes its whole environment and no arguments. Cover it with the self-exec test of the relaunch, with one case for each caller. Effort: Medium.
- **Left out:**
  - The direct fixes of the review: a self-exec test of the relaunch only, and a function that builds the command of the relaunch for a test. The branch applied the self-exec test. This item keeps the letter D that the review gave its wider fix.
  - Two separate real tests, because they keep two copies of the exec code.
  - Only one structural approach is real: one exec with a test for each caller.
- **Wider fix:** D, because one exec path leaves no second copy that a change can miss.
- **Previous examples:** `SystemSwap::relaunch` in `process.rs` had the same gap until the test in `runner_launcher_tests.rs` ran its real exec.
- **Related:** `plans/follow-ups/update-idle-repair-disconnect.md` and `plans/follow-ups/idle-update-live-check.md`: the same code, the release swap in `crates/cnd-cli/src/runner_update/`. No options conflict. Make the second change on top of the first.
- **Recommendation:** D. One exec path then has one real test for each caller.
- **Action:** fix after merge, apply D, because it changes the release swap, which the branch did not change.
