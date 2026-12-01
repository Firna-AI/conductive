# Stop shows a Markdown body the tab hid

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-01, from branch `calummoore/html-preview-issue-0s6p` (Preview in the diff tab), review finding 11.
- **Location:** `src/files/page/DiffPage.tsx:133`, `src/files/page/use-shown-file.ts:44`, `src/files/page/use-shown-diff.ts:41`
- **Reason:** It needs a stop of the cloud computer after a diff read fails and the file read succeeds.

- **Background:** A diff tab of a listed Markdown file starts its diff read and its file read together. A diff error other than a size error takes the place of Markdown Preview. While the cloud computer is stopped or starts, a tab keeps the content that it already shows. A runner that is not connected fails the diff read, while the file read falls back to the provider.
- **Problem:** When the file read succeeds and the diff read fails, Preview shows the diff error. At a stop, the kept diff read drops the error and the kept file read shows the Markdown that the tab hid. The same happens after a stop while the diff read runs, and after a switch from Diff to Preview while stopped, which shows an older file read.
- **Impact if no action:** A stop replaces a read error with content that the running tab never showed.
- **Root question:** While the cloud computer is stopped or starts, how does a diff tab in Markdown Preview keep only the body that it already showed?
- **Options:**
  - **A.** Keep a ready file read under the placeholder only when the diff reply let Markdown show. Effort: Small.
  - **B.** One rule picks the Markdown body while running and while stopped, with a mounted transition case. Effort: Small.
  - **D.** `useShownFile` keeps a ready read under the placeholder only when the page showed that read in its last render without the placeholder. `FilePage` passes true. This also covers the switch from Diff to Preview while stopped. Effort: Small.
- **Left out:** Keeping the failed diff read under the placeholder, because the tab must show the state of the sandbox. Showing the placeholder in each stopped state, because a tab keeps the file it shows.
- **Wider fix:** D.
- **Previous examples:** `7552f6e33` fixed a frame that started for the first time during a restart.
- **Recommendation:** D. It keeps only what the page showed, as the HTML page does.
- **Action:** fix after merge, apply D, because the case is rare.
