# HTML diff Preview starts before binary reply

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-11-30, from branch `calummoore/html-preview-issue-0s6p` (Preview in the diff tab), review finding 1.
- **Location:** `src/files/page/DiffPage.tsx:109`, `src/files/page/use-html-page.tsx:39`, `src/shell/workspace/previews/page-frames.tsx:198`, `docs/protocol/diff-tab-preview.md:41`
- **Reason:** The recommended option changes a rule of `docs/protocol/diff-tab-preview.md` that no user decision covers.

- **Terms:**
  - **Diff tab:** the tab that shows the diff of one changed file against the base branch, with a switch between Preview and Diff for a Markdown or HTML file.
  - **Files preview:** the preview that serves the files of the workspace, from which an HTML page loads in its frame.
  - **Kept frame:** the frame of an HTML page that the app keeps loaded while another tab shows.
- **Background:** `docs/protocol/diff-tab-preview.md` says that a binary diff has no switch, because it has no text to render. Only the diff reply tells whether a diff is binary. The page of an HTML file comes from the files preview, and Markdown Preview reads the file as the file tab does, so no Preview uses the text of the diff. The runner calls a diff binary when the base version or Git's stored form is not UTF-8, so a binary diff can have a current file that is text.
- **Problem:** While the diff read is pending, the diff tab treats an HTML path as able to preview. A tab in Preview shows the switch and starts the frame of the page. When the reply says binary, the switch and the page go, but the kept frame stays loaded while a tab of the path is open.
- **Impact if no action:** A Preview visit can load and keep a page that the rule bars, and the scripts of that page run.
- **Root question:** When can a diff tab show and load the page of an HTML file?
- **Options:**
  - **A.** Wait for the first diff reply before the switch shows or the frame starts. Keep the HTML behaviour for a size error. Each open in Preview waits for the diff read. Effort: Small.
  - **B.** One eligibility state for the switch and the frame, with pending, eligible, and Diff-only states, and a regression test with a held binary reply. Each return to a tab in Preview waits for the diff read. Effort: Small.
  - **D.** Give the diff tab of an HTML file with Preview its switch and its page also for a binary diff, because its page does not need the text. Keep the binary rule for Markdown. For a path that Changes leaves out, start the page only after the reply, because only the reply tells a deletion there. Update `docs/protocol/diff-tab-preview.md`, `src/files/html-page.md`, `src/files/screens.md`, and the guide. Effort: Small.
  - **E.** Keep the rule. Keep the binary and deletion facts of the last diff reply of each path in the files store, and wait only at the first read of a path. Effort: Medium.
  - **F.** Drop the binary rule for Markdown and HTML. The diff tab of a Markdown file, and of an HTML file that has Preview, has the switch unless the file is deleted, as its file tab does. Since review finding 6, Markdown Preview reads the file as the file tab does, so no Preview uses the text of the diff. One eligibility state decides the switch, the Markdown file read, and the page. Its only pending fact is the deletion of a path that Changes leaves out, which waits for the reply. Preview of a file that is not text shows what the file tab shows: the binary notice, with Download. Update `docs/protocol/diff-tab-preview.md`, design call 11, `src/files/page/DiffPage.tsx`, `src/files/screens.md`, and `src/files/html-page.md`. Effort: Small.
- **Left out:** Hiding the frame after the reply, because the frame still starts and runs the page.
- **Wider fix:** B, one eligibility state for the switch, the file read, and the page. F uses that form. If the rule stays, E.
- **Previous examples:** `4e428a369` made the HTML preview wait until the app confirmed that the cloud computer was ready.
- **Related:** `plans/follow-ups/diff-size-error-preview-facts.md`: the same code chooses the switch from facts that only the diff reply gives.
- **Recommendation:** F. No Preview uses the text of the diff, so the binary rule has no reason left, and F removes the early start with no wait. It changes the first recommendation, D.
- **Action:** ask the user, because F changes a rule of a protocol doc that no user decision covers.
- **Also:** whichever option applies, the guide section "Preview a changed file" in `src/marketing/docs/files-and-changes.md` must name each exception that stays. With F, it needs no change.
