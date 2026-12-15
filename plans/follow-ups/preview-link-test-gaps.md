# Preview link tests miss a brief frame and extra history entries

- **Severity:** Low. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-01, from review finding 22 and 23 of branch `calummoore/markdown-links-issue-noha` (preview links), the re-review of `40f295b07`. Its finding check did not run.
- **Location:** `src/shell/workspace/previews/preview-links.test.tsx`, `src/shell/workspace/previews/preview-lookup.ts`.
- **Reason:** The code meets both rules today, and the branch's fix rounds are used.

- **Source:** Review. **Category:** Test.
- **Background:** A phone link page must wait from its first render. Each outcome of a link page must replace its history entry, not add one.
- **Problem:** The wait test reads the frames after the effects ran, so a frame that mounts and goes again passes. The link tests check only the final address, so a `push` in place of `replace` passes.
- **Impact if no action:** A regression of either rule can pass the tests.
- **Root question:** How do the tests catch a brief frame and an extra history entry?
- **Options:**
  - **A.** Record frame insertions from the mount of the link page, and assert the full history after a press. Effort: Small.
  - **C.** Give link resolution one visit-scoped replace, with the history assertion of A. Effort: Medium.
- **Left out:** A browser test needs a browser and a fixture server for the same checks.
- **Wider fix:** C, shared with `plans/follow-ups/preview-state-reply-replaces-later-page.md`.
- **Previous examples:** `src/files/page/FilePage.mounted.test.tsx` records what React commits; `src/shell/workspace/TextLinks.test.tsx` asserts the full history.
- **Recommendation:** A, and C with the navigation fix.
- **Action:** fix after merge, apply A, because the code meets both rules today.
