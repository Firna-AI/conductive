# Kept lists keep labels of the last start

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-01, from branch `calummoore/html-preview-issue-0s6p` (Preview in the diff tab), the check of review finding 9.
- **Location:** `src/files/model/files-store.ts:94`, `src/files/model/files-sync.ts:111`, `src/shell/workspace/files/chat-files.tsx:57`
- **Reason:** The same gap is on `main`, so a separate branch fixes it for every screen.

- **Background:** The app keeps All files and Changes while the cloud computer restarts. A new start can change which secret values the Worker hides in labels.
- **Problem:** After a new start, the rows, the tab title, and the tab menu keep the plain labels of the previous start until new runner reports arrive, because the store drops a list read at the same event number. A tab then shows a value that the Worker now hides, and offers Copy path.
- **Impact if no action:** A rare window shows a newly hidden value.
- **Root question:** How do the kept lists get the labels of a new start?
- **Options:**
  - **E.** Read both lists again when the workspace leaves Starting, and accept a list read at the same event number. Effort: Medium.
  - **F.** Put a masked read label on the list record until a newer list update. Effort: Medium.
- **Left out:** A Worker push of the lists, because each full report needs a newer revision.
- **Wider fix:** F with E.
- **Previous examples:** `3a26a72f3`.
- **Related:** `plans/follow-ups/diff-size-error-label-priority.md`.
- **Recommendation:** F with E.
- **Action:** fix after merge, apply F and E, because the gap is on `main`.
