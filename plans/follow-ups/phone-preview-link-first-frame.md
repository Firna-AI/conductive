# The phone mounts another preview before a link lookup waits

- **Severity:** Medium. **Likelihood:** Common. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-30, from review finding 14 of branch `calummoore/markdown-links-issue-noha` (preview links). Its finding check did not run.
- **Location:** `src/previews/PreviewTool.tsx`, `src/previews/previewActions.ts` (`selectedPreview`), `src/shell/workspace/previews/preview-lookup.ts`.
- **Reason:** The review after the user's answers came after the two fix rounds.

- **Source:** Review. **Category:** Product bug.
- **Background:** The phone Preview page waits while the app reads the state of a linked preview that the loaded list lacks. Without that, it shows the first preview.
- **Problem:** The lookup marks the page as waiting in an effect, after the first render. That first render mounts the frame of the first listed preview, which starts to load another server.
- **Impact if no action:** A link on a phone can briefly load a different server before the linked one.
- **Root question:** What should the phone show from the first render of an unresolved preview link?
- **Options:**
  - **A.** Treat a missing addressed ID as waiting until that ID has a result. Needs a completion marker. Effort: Small.
  - **B.** Let one visit state select the loading view or the frame, waiting from the start for a missing ID. Effort: Medium.
  - **C.** Resolve the link in the workspace shell before the Preview page mounts. Effort: Medium.
- **Left out:** A layout effect still lets the first frame enter the DOM.
- **Wider fix:** B, which can also fix the phone Close reopen of review finding 11.
- **Previous examples:** None found.
- **Recommendation:** B.
- **Action:** fix after merge, apply B, because the two fix rounds of the branch are used.
