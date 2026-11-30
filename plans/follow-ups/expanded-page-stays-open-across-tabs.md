# Expanded page stays open across two tabs

- **Severity:** Low. **Likelihood:** Rare. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-29, from branch `calummoore/html-preview-issue-0s6p` (Preview in the diff tab), Milestone 4 item 1.
- **Location:** `src/shell/workspace/previews/page-frames.tsx:94`
- **Reason:** It needs browser Back or Forward while the large window shows, and it shows no wrong content.

- **Terms:**
  - **Large window:** the window that Expand opens over the whole app, with the loaded frame of a page.
  - **Kept frame:** the frame of an HTML page that `PageFrames` keeps loaded while another tab shows.
- **Background:** The file tab and the diff tab of one HTML file can both show the page of the file in Preview. They share one kept frame, so a switch between the two tabs does not load the page again. `PageFrames` in `page-frames.tsx` remembers the expanded page by its path, not by the tab that opened it. [Port previews](../../docs/protocol/port-previews.md) says that the large window closes when another tab shows.
- **Problem:** When the address moves from one of the two tabs to the other while the large window shows, the window stays open. Only browser Back or Forward can move the address then, because the app keys do nothing while the window shows.
- **Impact if no action:** The window keeps the same page open over the other tab. Close then shows the other tab, not the tab that opened the window.
- **Root question:** How does the large window close when the other tab of the same file shows?
- **Options:**
  - **A.** Change nothing. The window shows the same page, so no wrong content shows. Effort: Small.
  - **B.** `PageFrames` keeps the window open only while the tab that opened it shows. `KeptPageFrame` passes the key of its tab with each show. Effort: Small.
  - **C.** `KeptPageFrames` closes the window at each visit that opens a tab, through `useTabVisits`. Effort: Small.
- **Left out:** One frame per tab, because the two tabs must share one loaded page.
- **Wider fix:** None, because B removes the case in the one store that owns the window.
- **Previous examples:** None found. Before the diff tab had Preview, only one tab could show a page.
- **Recommendation:** B. It fixes the case in the store that owns the window.
- **Action:** fix after merge, apply B, because the case is rare and shows no wrong content.
