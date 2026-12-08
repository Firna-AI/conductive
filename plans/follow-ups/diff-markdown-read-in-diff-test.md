# Diff tab test misses file reads in Diff

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-08, from branch `calummoore/html-preview-issue-0s6p` (Preview in the diff tab), review finding 16.
- **Location:** `src/files/page/DiffMarkdownPreview.mounted.test.tsx:36`, `src/files/page/diff-markdown-test-kit.tsx:65`, `src/files/page/DiffPage.tsx:110`
- **Reason:** The fix rounds of the branch are used.

- **Background:** The diff tab of a Markdown file reads the file only in Preview, and a path that Changes leaves out reads no file before its diff reply (`docs/protocol/diff-tab-preview.md`). The loader skips a read with the same path and version.
- **Problem:** The test starts in Preview and switches to Diff with no file change, so a read that stays on in Diff keeps both counts at one. No test counts the Markdown read of an unlisted path before its diff reply.
- **Impact if no action:** An extra file read in Diff, or before the reply, can pass the tests.
- **Root question:** Which test fails when the diff tab of a Markdown file reads the file at a time when it cannot show it?
- **Options:**
  - **A.** Start the test in Diff and count reads before Preview, then send an update that names the path after the switch back to Diff. Effort: Small.
  - **C.** A, plus a count of zero reads at the open in Preview of an unlisted path before its diff reply, and one after it. Break the code once with `reads: markdown` and once without the wait. Effort: Small.
- **Left out:** A hook test, because it cannot see the argument that `DiffPage` gives.
- **Wider fix:** None, because the `testing` skill already asks that each test can fail.
- **Previous examples:** Review finding 14 of this branch.
- **Recommendation:** C.
- **Action:** fix after merge, apply C, because the fix rounds are used.
