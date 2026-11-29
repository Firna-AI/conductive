# A late list read drops a preview that an open confirmed

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-29, from review finding 8 of branch `calummoore/markdown-links-issue-noha` (preview links).
- **Location:** `src/previews/preview-seek.ts`, `src/previews/previewsState.ts` (`opened`, `closed`), `src/shell/workspace/previews/use-tab-preview.ts`.
- **Reason:** It needs one response order, so the likelihood is Rare.

- **Source:** Review. **Category:** Product bug.
- **Background:** When a member opens a preview, the app adds it to the list after the server confirms the open. A preview link can now start a list read, also while an open runs. Each list answer replaces the whole list.
- **Problem:** A list read that starts before the open saves, and answers after the open answers, drops the confirmed preview. The page of its tab unloads, and a return to the port opens a second preview.
- **Impact if no action:** Rarely, a member gets a duplicate preview with a new hostname, and a kept page loads again.
- **Root question:** How does the app keep confirmed preview changes when list reads and writes overlap?
- **Options:**
  - **B.** When an open or a close succeeds while a read runs, start a new read with the store's read number, as the terminal store does. Effort: Small.
  - **D.** Let the answer of a seek read add the missing previews and remove nothing. A full read still replaces the list. Effort: Small.
  - **A.** Wait for a running open before a seek read. A slow open also delays the link. Effort: Small.
  - **C.** Apply confirmed opens and closes over late list answers by preview ID. Effort: Medium.
- **Left out:** Keeping every older entry on each read also keeps previews that ended without an event, such as before the seed.
- **Wider fix:** B. It covers every read of the store and both kinds of write.
- **Previous examples:** `plans/follow-ups/list-reads-replay-completed-moves.md`, `plans/follow-ups/port-press-opens-second-preview.md`.
- **Related:** `plans/follow-ups/preview-link-after-failed-list-read.md` (the same store code; design the two fixes together).
- **Recommendation:** B.
- **Action:** fix after merge, apply B, because the likelihood is Rare and the fix needs no API change.
