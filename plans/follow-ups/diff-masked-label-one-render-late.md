# Masked size error label applies one render late

- **Severity:** High. **Likelihood:** Rare. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-08, from branch `calummoore/html-preview-issue-0s6p` (Preview in the diff tab), review finding 15.
- **Location:** `src/files/model/file-labels.ts:97`, `src/files/page/use-followed.ts:72`, `src/files/page/use-diff-preview.ts:72`, `src/shell/workspace/previews/rendered-pages.ts:19`
- **Reason:** It is a security finding found after the third fix round of the branch, so a fourth fix round needs the user.

- **Terms:**
  - **Label:** the shown form of a path, in which the Worker hides each known secret value; an HTML file whose label hides one has no Preview, because the page address holds the real path.
  - **Kept frame:** the frame of an HTML page that desktop keeps loaded and hidden while another tab shows.
- **Background:** A size error names the label of its path. `useFollowed` writes that label to the files store in an effect after the render. When no list names the path, `pageLabel` returns the label cached from an earlier read. The diff tab of a path that Changes leaves out waits for its first diff reply before Preview starts.
- **Problem:** After a new start that hides a new value, the size error reply gives the masked label, but in that render `pageLabel` still returns the cached plain label, and the same reply ends the wait. On desktop, the page shows once, and the kept frame then mounts and loads the real path on the preview domain, and stays loaded and hidden while a tab of the path is open. The plain label and Open exist only between two commits of one task, so nobody sees or presses them.
- **Screenshot:** None, because the browser never paints the wrong render.
- **Impact if no action:** In a rare case, a hidden frame loads a page address that holds a secret value, and the path can reach the preview domain logs.
- **Root question:** How do the tabs and the kept frames of an HTML file stop using its real path from the render in which a read masks its label?
- **Options:**
  - **A.** `pageLabel` uses the current size error's label at once when no list names the path. Effort: Small.
  - **B.** One reader of the label of the current read, a reply or a size error, which both pages and the cache use, with the list precedence of today. A regression test records every show. Effort: Small.
  - **C.** Publish the read label to the store before the page learns that its read settled, so every reader of the store sees it in the same render. Effort: Medium.
  - **D.** `KeptPageFrames` drops each page whose newest label hides a secret value, which also unloads a frame that a stale list label started. Effort: Small.
- **Left out:** A wait for every diff reply, because the tab already waits for unlisted paths and Cal rejected a wait for listed paths. A Worker refusal of a launch grant for a masked path, because it adds a rejection and changes the protocol. A launch address without the real path, because the page's relative links break.
- **Wider fix:** C, for every reader of the store. D covers kept frames of masked paths, which `main` also has for file tabs.
- **Previous examples:** `3a26a72f3`, `7552f6e33`, and review finding 9 of this branch.
- **Related:** `plans/follow-ups/diff-size-error-label-priority.md`: its option F must keep the current read's label in `pageLabel`, or this window opens for listed paths. `plans/follow-ups/list-labels-after-new-start.md`: the same hidden frame before the read answers.
- **Recommendation:** B and D in this branch. B fixes both pages in the render that holds the read, and D unloads any kept frame of a masked path.
- **Action:** ask the user, because the third fix round is used and this is a security finding.
