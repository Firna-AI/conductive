# Diff tab docs drift after review round 3

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-01, from branch `calummoore/html-preview-issue-0s6p` (Preview in the diff tab), review findings 12 and 13.
- **Location:** `docs/mockups/src/entries/app/files/diff/markdown/index.mockup.tsx:12`, `docs/protocol/html-file-preview.md:130`, `docs/protocol/file-reports.md:238`, `src/files/labels.md:12`, `worker/files/handlers.ts:36`
- **Reason:** The two fix rounds of the branch are used, and each text is Low.

- **Background:** Review item 3 G (Cal, 1 December 2026) lets Markdown Preview show its own file read when the diff is over the read limit. Review item 2 F keeps today's behaviour when a size error has no label: the tab keeps the label of a list or an earlier read.
- **Problem:** The rationale of the mockup `app/files/diff/markdown` still says that Preview renders the new text of the diff and shows the same size error in both modes. `docs/protocol/html-file-preview.md` says that a size error with no label gives no Preview, and `docs/protocol/file-reports.md` and `src/files/labels.md` say that the browser keeps the label unknown. Both contradict the code and its tests (`src/files/page/HtmlPageStates.mounted.test.tsx`). `html-file-preview.md` also names only the secret exception, not a dot name or a deleted file. In `worker/files/handlers.ts`, the new `sizeLabel` helper sits between `createFilesHandler` and its comment.
- **Impact if no action:** Later work follows rules that Cal replaced.
- **Root question:** How do the docs state each rule once, in its home?
- **Options:**
  - **A.** Correct each passage in place. Effort: Small.
  - **C.** In the mockup, replace the stale sentence with "Preview shows what the file tab shows in Preview" and add `docs/protocol/diff-tab-preview.md` to `relatedDocs`. In `file-reports.md`, say only that a size error without `displayPath` gives no label. Delete the no-label sentence of `html-file-preview.md`, which its label rule already covers. Fix `labels.md` and the exceptions sentence, and move the handler comment back above `createFilesHandler`. Effort: Small.
- **Left out:** Changing the code to match the docs, because it breaks review item 2 F.
- **Wider fix:** None, because the `documentation` skill is in force.
- **Previous examples:** `plans/follow-ups/this-mac-ask-rule-wording.md`.
- **Recommendation:** C.
- **Action:** fix after merge, apply C, because the two fix rounds are used.
