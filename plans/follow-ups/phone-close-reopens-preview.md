# Closing a phone preview opens a new preview of its port

- **Severity:** High. **Likelihood:** Common. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-11-30, from review finding 11 of branch `calummoore/markdown-links-issue-noha` (preview links).
- **Location:** `src/shell/workspace/previews/preview-lookup.ts`, `src/previews/previewActions.ts`, `src/previews/PreviewTool.tsx`, `src/shell/workspace/app-page.ts`.
- **Reason:** The two fix rounds of the branch are used, and the finding is critical, so the user decides on a third fix round.

- **Source:** Review. **Category:** Product bug.
- **Background:** Preview link decision 5 D: a press on a preview link whose preview the app's list lacks reads that preview's state. An ended preview then goes to the address of its port, which opens a new preview. The read starts whenever the address names a preview that the list lacks.
- **Problem:** On a phone, Close removes the preview from the list and keeps its ID in the address. So the read starts, the Worker answers "ended", and a new preview of the port opens. The same happens after a revoke, after a stop and a resume, and when the app opens at a remembered address of an ended preview.
- **Impact if no action:** On a phone, a member cannot close the preview that shows. Previews open with no press, against "Nothing opens by itself".
- **Root question:** How can the app read a preview's state only for a press on its link, so that a page whose preview ended never opens a new preview by itself?
- **Options:**
  - **A.** Track an explicit Close of the shown preview, and move to the remaining preview or the form. Revokes, stops, and remembered addresses still reopen. Effort: Medium.
  - **B.** Mark the address's preview as settled once it shows or its read answers, and read only an unsettled ID. A later return to the closed preview's address, and a remembered address, still reopen. Effort: Medium.
  - **C.** Give links their own app address, such as `preview/link/<id>`. Only that address reads the state. Then it gives the plain preview address (phone) or the port address (desktop), or the port address for an ended preview, or the Preview tool for an unknown one. The phone page waits while its address is a link address. Effort: Medium.
- **Left out:** A mark on the history entry fails for the remembered address. A read in the link opener fails for a link opened in a new tab. No read for a preview that the store knows ended breaks decision 5 D for a later press.
- **Wider fix:** C. It also fixes review finding 14 (`plans/follow-ups/phone-preview-link-first-frame.md`).
- **Previous examples:** `10da61afd` added the phone Close.
- **Recommendation:** C.
- **Action:** ask the user, because the two fix rounds of the branch are used and the finding is critical.
