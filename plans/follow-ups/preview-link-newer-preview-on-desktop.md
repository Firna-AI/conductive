# A preview link can make the desktop tab show the newer preview

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-30, from review finding 17 of branch `calummoore/markdown-links-issue-noha` (preview links). Its finding check did not run.
- **Location:** `src/previews/preview-lookup.ts`, `src/shell/workspace/previews/preview-centre.tsx`.
- **Reason:** It needs two previews of one port that both opened after the list loaded, so the likelihood is Rare.

- **Source:** Review. **Category:** Product bug.
- **Background:** Preview link decision 4 A: the desktop Preview tab of a port shows its oldest open preview, also for the link of a newer one.
- **Problem:** When two previews of one port open after the list loads, the link of the newer one adds only that preview. The tab then shows it, because the app does not know the older one.
- **Impact if no action:** Rarely, the desktop shows another hostname, with other cookies and storage, than decision 4 A says.
- **Root question:** How does desktop select the oldest open preview when its list is incomplete?
- **Options:**
  - **A.** After an open answer, read the list again before the tab selects a preview. Effort: Medium.
  - **B.** Return the oldest open preview of the port with the state reply. Effort: Medium.
  - **C.** Publish preview open events, and apply them to the list. Effort: Large.
- **Left out:** A list read alone cannot give the port of an ended preview.
- **Wider fix:** C.
- **Previous examples:** `plans/follow-ups/port-press-opens-second-preview.md`.
- **Recommendation:** A.
- **Action:** fix after merge, apply A, because the likelihood is Rare and the existing API can supply the list.
