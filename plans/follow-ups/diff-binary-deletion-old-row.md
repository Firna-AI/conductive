# Binary deletion keeps Preview with an old row

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-01, from branch `calummoore/html-preview-issue-0s6p` (Preview in the diff tab), review finding 10.
- **Location:** `src/files/page/use-diff-preview.ts:30`, `src/files/page/use-diff-preview.ts:63`, `worker/files/handlers.ts:118`, `src/files/diff/parse-patch.ts`
- **Reason:** It needs a binary deletion with an old Changes row, and the member can still select Diff.

- **Background:** The diff tab has a switch between Preview and Diff unless the file is deleted. A listed path takes the deletion from its Changes row at once. A binary diff tells a deletion only by its patch header, which `deletesFile` reads.
- **Problem:** The browser reads the patch header only when Changes has no row. When an old row still says Modified, a fresh binary deletion keeps the switch, and the "Open the file" link of the binary diff points to a missing file. The Worker's size error reads the header for every path, so the two rules disagree.
- **Impact if no action:** A member can stay in Preview of a deleted file and see a file read error.
- **Root question:** How does a diff tab show the deletion once the current read establishes it?
- **Options:**
  - **A.** Check the binary patch for deletion also when Changes has a row. Effort: Small.
  - **B.** One helper beside `deletesFile` gives the current-file state of a diff reply, and both the Worker size error and `useDiffPreview` use it. Keep the row while the read runs, and the memory of the last read. Update `src/files/screens.md` and the comments of `use-diff-preview.ts` and `DiffPage.tsx`. Effort: Small.
  - **C.** The runner sends the current-file state on successful diff replies, with the patch rule for older runners. This is option C of `plans/follow-ups/diff-reply-row-facts.md`, where a deletion from the field must win over a Modified row. Effort: Medium.
- **Left out:** A wait for the reply, because Cal rejected it for review item 1 F. A size error that follows the row, because review item 2 F counts its deletion.
- **Wider fix:** B.
- **Previous examples:** `plans/follow-ups/diff-reply-row-facts.md`.
- **Recommendation:** B. Both readers of a diff then share one rule.
- **Action:** fix after merge, apply B, because the case is rare and the member can still select Diff.
