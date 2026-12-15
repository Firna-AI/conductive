# A preview link after a failed list read shows nothing on desktop

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-29, from review finding 7 of branch `calummoore/markdown-links-issue-noha` (preview links).
- **Location:** `src/shell/workspace/previews/preview-centre.tsx` (the address of a preview, and `reload`).
- **Reason:** Only a failed list read at the moment of a press starts it, so the likelihood is Rare.

- **Source:** Review. **Category:** Product bug.
- **Background:** A press on a preview link goes to the app page of that preview. On desktop, the centre finds the port of the preview in the loaded list of previews, then shows the Preview tab of that port. It uses the list only when the last read succeeded. A link to a preview that the loaded list lacks reads the state of that one preview, and waits for a loaded list first.
- **Problem:** When a list read fails, the desktop centre uses no list, and no state read starts. A link, also to a preview that the last list holds, then shows the chat and no error. A failed state read changes no address either. Try again and Reload of a Preview tab only reload the frame when the last list holds the tab's preview.
- **Impact if no action:** After a short network failure, preview links open nothing on desktop until a page load or the Try again of the Preview tool.
- **Root question:** What should a preview link show on desktop when the last read of the preview list failed, for a preview that the last list holds and for one that it lacks?
- **Options:**
  - **A.** Show the existing list failure with Try again on the desktop preview address. Listed links need a good read first. Effort: Small.
  - **D.** Map an ID to its port from the last list when no read runs, also after a failure. When the last list lacks the ID after a failure, show the existing list failure with Try again in place of the chat. Make Try again and Reload of a Preview tab read the list again after a failure. Effort: Small.
  - **B.** Track the state read apart from the list, and keep the last list usable. Changes the store and the phone. Effort: Medium.
  - **E.** Keep the last good list after every failed read, with the error beside it, as the services store does. Changes failure screens on `origin/main`, so it needs the user. Effort: Medium.
  - **C.** Give the state read of one preview its own error state with Try again. Effort: Medium.
- **Left out:** Automatic retries alone give no feedback during a longer outage. A switch of the desktop panel to the Preview tool needs the list state in the choice of tool.
- **Wider fix:** D. It does not depend on which read failed.
- **Previous examples:** `src/shell/workspace/previews/PreviewTabs.test.tsx` covers a failed first read of a port with no listed preview.
- **Related:** `plans/follow-ups/preview-link-late-list-drops-preview.md` (the same store code).
- **Recommendation:** D.
- **Action:** fix after merge, apply D, because the likelihood is Rare and the fix gets no harder after the merge.
