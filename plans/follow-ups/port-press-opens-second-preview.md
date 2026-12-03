# A press on a port can open a second preview of that port

- **Severity:** Low. **Likelihood:** Rare. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-11-29, from the check of review finding 3 of branch `calummoore/markdown-links-issue-noha` (preview links).
- **Location:** `src/shell/workspace/previews/use-tab-preview.ts`, `src/previews/previewActions.ts`.
- **Reason:** The diff of that branch does not change this code, and `origin/main` behaves the same.

- **Source:** Review. **Category:** Product bug.
- **Background:** The app reads the list of previews when it connects. No event announces a new preview. A press on a port opens a preview only when the list shows no open preview of that port.
- **Problem:** When an agent opened a preview of a port after the list loaded, a press on that port in the Preview tool opens a second preview, because the list does not show the agent's preview.
- **Impact if no action:** The workspace gets an extra preview of the port. The tab can show another hostname than the agent's link.
- **Root question:** How does a press on a port learn of a preview that opened after the list loaded?
- **Options:**
  - **A.** Read the list again before a press opens a preview of a port. Effort: Small.
  - **B.** Publish a preview open event, and add it to the list. Adds an event contract. Effort: Medium.
- **Left out:** Polling, because a press before the next read still misses.
- **Wider fix:** B keeps the list current for every view.
- **Previous examples:** None found.
- **Recommendation:** A.
- **Action:** fix after merge, apply A, because the problem is outside the scope of the preview links branch.
