# Boundary tests compute their values from the constant

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-01, from the finding checks of branch `calummoore/sandbox-concurrency-x8vk`.
- **Location:** `worker/previews/hostname-cache.test.ts` (lines 11 and 14), `worker/previews/hostname-cache.ts:2`, and `worker/operator/overview.test.ts` (line 98 and the counts at lines 142 and 143).
- **Reason:** the branch that found these tests changed neither the tests nor the code under them, so their fix serves no purpose of that branch.

- **Source:** Review. **Category:** Test.
- **Terms:**
  - **Preview host name:** the host name of a port preview, which the outer route maps to its workspace, as `worker/previews/README.md` says.
  - **The gate:** `npm run check`, the complete check that CI runs on each pull request.
- **Background:** `worker/previews/README.md:197-198` says that the outer route keeps the workspace of each found host name in memory for up to 5 minutes. `PREVIEW_HOSTNAME_CACHE_MS` in `worker/previews/hostname-cache.ts` holds that time. `docs/protocol/workspace-life.md:144` says that Restore ends 14 days after the Archive, and `WORKSPACE_RESTORE_MS` in `src/shared/workspaces.ts` holds that time.
- **Problem:** The two tests build both sides of each boundary from the imported constant. So a change of either constant still passes its test, although the README and the protocol doc state the times.
- **Impact if no action:** The gate accepts a cache time other than 5 minutes and a restore time other than 14 days.
- **Root question:** How do the tests catch a cache time other than 5 minutes and a restore time other than 14 days?
- **Options:**
  - **A.** Use literal values on both sides of each boundary: `5 * 60_000 - 1` and `5 * 60_000` for the cache, and 14 days in milliseconds for the restore. Remove the `export` of `PREVIEW_HOSTNAME_CACHE_MS` and its `@internal` tag when no other file imports it, because `npm run exports:check` reports an unused export. Effort: Small.
- **Left out:** Keeping the tests as they are fails the goal, because the README and the protocol doc state both times. A lint on test imports of product constants is a new gate, and a syntax rule cannot tell an expected value from fixture data. Only one real approach remains for these two files, and `plans/follow-ups/break-proof-misses-limits.md` holds the approach for the whole class.
- **Wider fix:** None in this item. `plans/follow-ups/break-proof-misses-limits.md` holds the wider fix for the class: one break proof for each stated limit.
- **Previous examples:** `plans/follow-ups/restart-limit-tests-use-the-constant.md`. The first socket check tests of branch `calummoore/sandbox-concurrency-x8vk` drove their timers with the product constants, and its review fixed them.
- **Related:**
  - `plans/follow-ups/restart-limit-tests-use-the-constant.md`: the same class in other files. One branch can fix both items.
  - `plans/follow-ups/break-proof-misses-limits.md`: a shared wider fix. Its option A would show that these tests pass with a changed constant.
  - `plans/follow-ups/raised-constant-weakens-tests.md`: the same class. Its option B, code that takes each constant as an input, conflicts with the literal values of option A here.
- **Recommendation:** A. It makes a change of either time fail at the boundary that each test already checks.
- **Action:** fix after merge, apply A, because the files are outside the diff of the branch that found them.
