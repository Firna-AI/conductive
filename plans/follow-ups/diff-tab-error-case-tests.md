# Diff tab tests miss two error cases

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-01, from branch `calummoore/html-preview-issue-0s6p` (Preview in the diff tab), review finding 14.
- **Location:** `src/files/page/DiffPreviewFileRead.mounted.test.tsx:31`, `src/files/page/DiffPage.tsx:142`
- **Reason:** The two fix rounds of the branch are used.

- **Background:** Review item 3 G says that Markdown Preview of a diff tab shows the result of its own file read when the diff is over the read limit, and Diff shows the size error of the diff. Each other diff error shows in both modes (`docs/protocol/diff-tab-preview.md`).
- **Problem:** The mounted case gives a successful file read. So a change that skips the diff size error only when the file read succeeds, or that leaves "Opening the diff" in place of the file read error, passes. No test gives Markdown Preview a diff error other than a size error.
- **Impact if no action:** A regression can show the wrong error in Preview.
- **Root question:** Which tests prove that each mode shows the error of its own read?
- **Options:**
  - **A.** A second case of the test where both reads are over the limit, with different byte counts, asserting the error of each mode. Effort: Small.
  - **D.** A, plus a case where the diff read finds no file, which must show "This file moved or was deleted" in both modes. Effort: Small.
- **Left out:** A unit test of the error component, because it cannot see which error reaches it.
- **Wider fix:** None, because the `testing` skill already asks for these tests.
- **Previous examples:** `8c54a8a59` added tests at the read limit.
- **Recommendation:** D. It also covers the sibling rule.
- **Action:** fix after merge, apply D, because the two fix rounds are used.
