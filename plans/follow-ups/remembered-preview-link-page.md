# The app can remember an unresolved preview link page

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-01, from review finding 20 of branch `calummoore/markdown-links-issue-noha` (preview links), the re-review of `40f295b07`. Its finding check did not run.
- **Location:** `src/shell/workspace/remember-workspace.tsx`, `src/shell/Shell.tsx`, `src/shell/workspace/tools/tool-address.ts`.
- **Reason:** It needs a link visit that the member leaves before it resolves, so the likelihood is Rare.

- **Source:** Review. **Category:** Product bug.
- **Background:** The app remembers the workspace and its current page for a later return to the org. A pressed preview link opens a link page, `preview/link/<previewId>`, which reads the preview's state and then replaces itself.
- **Problem:** The app can remember the link page before it resolves. A later start then opens that page again, reads the state, and can open a new preview of an ended preview's port with no press.
- **Impact if no action:** Rarely, a return to Conductive opens a preview with no new press, against preview link decision 11 C.
- **Root question:** What should the app remember while a preview link still resolves?
- **Options:**
  - **A.** Save the workspace address without the link page. Effort: Small.
  - **B.** Keep the last settled address of that workspace. Effort: Medium.
  - **C.** Use one rule for addresses that the app must not remember, when it saves and when it restores. This also handles a link page already saved. Effort: Medium.
- **Left out:** Clearing all workspace memory loses the member's place.
- **Wider fix:** C.
- **Previous examples:** The workspace memory already strips the address of the hidden Desktop tool (`src/shell/last-workspace.test.tsx`).
- **Recommendation:** C.
- **Action:** fix after merge, apply C, because the likelihood is Rare and a saved address can be corrected when it is read.
