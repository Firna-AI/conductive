# No test reaches the preview state route through the Worker

- **Severity:** Medium. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-30, from review finding 18 of branch `calummoore/markdown-links-issue-noha` (preview links). Its finding check did not run.
- **Location:** `worker/previews/state.test.ts`, `worker/features/workspace.ts`, `worker/features/tools-routes.test.ts`.
- **Reason:** The review after the user's answers came after the two fix rounds.

- **Source:** Review. **Category:** Test.
- **Background:** A state request crosses the outer Worker and the workspace object before it reaches the preview handler. The tests call the handler directly, and test the outer path pattern apart.
- **Problem:** A dispatcher of the workspace object without `/state` would leave both tests green. The unknown-preview case asserts only the status, but the app reads the error code.
- **Impact if no action:** The tests can pass while the real route fails to answer the app.
- **Root question:** What proves that the real Worker route gives the state replies that the app uses?
- **Options:**
  - **A.** Add state assertions to the full-route preview test, with the exact error code for an unknown ID. Effort: Small.
  - **B.** Add a full-route state test with a preview of another workspace and one past its expiry. Effort: Medium.
  - **C.** Share one route classifier between the Worker and the workspace object, with a full-route case. Effort: Medium.
- **Left out:** More path pattern assertions still bypass the dispatcher.
- **Wider fix:** C. `plans/follow-ups/preview-alarm-after-denied-request.md` can add a lifecycle policy to the same classifier.
- **Previous examples:** `worker/features/tools-routes.test.ts` tests the launch through the full route.
- **Recommendation:** A, and C after the merge.
- **Action:** fix after merge, apply A, because the two fix rounds of the branch are used.
