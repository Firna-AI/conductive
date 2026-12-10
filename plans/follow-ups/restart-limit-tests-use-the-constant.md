# Restart limit tests compute their boundary from the constant

- **Severity:** Low. **Effort:** Small.
- **Kind:** Outside the scope.
- **Added:** 2026-11-27, from the finding checks of branch `calummoore/background-task-missing-work-zqja`. Narrowed on 2026-12-08 by branch `calummoore/instabox-sandbox-provider-2bkv`, whose Restart tests use literal limits.
- **Location:** `worker/lifecycle/durable-restart.test.ts`, the test "fails at the time limit, and only while it starts" (line 97).
- **Reason:** the file is outside the diff of the branch that found it.

- **Source:** Review. **Category:** Test.
- **Background:** `docs/protocol/restart-the-software.md` gives a limit of 3 minutes to the automatic restart, which restarts only the app's software: it fails when the agent runner is not ready 3 minutes after it began. Restart in the workspace header now stops the whole cloud computer cold and starts it again, with the 20-minute limit of each start. The workspace object keeps the 3-minute limit for a Restart whose start was never admitted. The test builds both sides of the boundary from the imported `SOFTWARE_RESTART_LIMIT_MS` of `worker/lifecycle/durable-restart.ts`: `const deadline = 10 + SOFTWARE_RESTART_LIMIT_MS`. The tests of `worker/lifecycle/computer-restart.test.ts` already use the literal limits of 3 and 20 minutes.
- **Problem:** A change of the constant still passes the test.
- **Impact if no action:** The gate accepts a wrong restart limit.
- **Root question:** How does the test catch a restart limit other than 3 minutes?
- **Options:**
  - **A.** Use literal values on both sides of the 3-minute boundary, such as `10 + 3 * 60 * 1_000`. Effort: Small.
- **Left out:** A lint for timer constants in tests, because it is a new gate.
- **Wider fix:** None. The testing skill already requires literal expected values.
- **Related:**
  - `plans/follow-ups/boundary-tests-use-product-constants.md`: the same class in other files. One branch can fix both items.
  - `plans/follow-ups/raised-constant-weakens-tests.md`: the same class. A changed constant passes the tests that should catch it, and that item names the pattern of these tests under **Left out**.
  - `plans/follow-ups/break-proof-misses-limits.md`: a shared wider fix. Its option A, one break of each stated limit, would show that these tests pass with a changed limit.
- **Recommendation:** A.
- **Action:** fix after merge, apply A, because the file is outside the diff.
