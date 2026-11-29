# A link to an ended preview shows nothing or another server

- **Severity:** Medium. **Likelihood:** Common. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-11-29, from review finding 5 of branch `calummoore/markdown-links-issue-noha` (preview links).
- **Location:** `src/previews/previewsState.ts` (`selectedPreview`), `src/shell/workspace/previews/preview-centre.tsx`, `docs/protocol/chat-links.md` (Preview links).
- **Reason:** The rule for an ended preview is a new requirement, so the user chooses it.

- **Source:** Review. **Category:** Docs or spec.
- **Terms:**
  - **Launch address:** the link of one preview that the agent tools give, on the app origin. It names the preview, not its port.
- **Background:** A press on a preview link opens that preview in the Preview tool. Every preview ends when the cloud computer stops, and after 24 hours. So links in older answers name ended previews. The app first reads the list again, and the list then still lacks the preview.
- **Problem:** On a phone, the Preview page then shows the first open preview, which can be another server. On desktop, the chat stays and nothing visible happens. The protocol says nothing about an ended preview.
- **Impact if no action:** A member can take another server for the linked one, or see no result of the press.
- **Root question:** What should a press on the link of an ended preview show, on desktop and on a phone?
- **Options:**
  - **A.** Keep the phone fallback and document it. Desktop still shows nothing. Effort: Small.
  - **D.** Ask the Worker about the one preview ID. It keeps the port of an ended preview. For an ended preview, go to the address of its port, which opens a new preview of the port with no notice, as a local address does. An unknown ID shows the Preview tool. Needs a new Worker read. Effort: Medium.
  - **E.** After the read again shows the preview gone, show the existing server lists: the open form on a phone, and the Preview tool on desktop. No new words. Effort: Medium.
  - **B.** Show that the linked preview ended, with a way to the preview list. Needs new words and likely a mockup. Effort: Medium.
  - **C.** Offer to open a new preview of the original port. Effort: Large.
- **Left out:** The port from the agent's tool result fails for the terminal and the file preview. Plain text for an ended link needs the live list in every view. The raw launch address in a new tab breaks preview link decision 1 C. Browser memory of ended IDs fails for links from earlier days.
- **Wider fix:** D. One read of one preview ID handles new and ended previews the same way.
- **Previous examples:** `src/previews/previewsState.test.ts` expects the phone to show the first remaining preview after a close.
- **Related:** `plans/follow-ups/preview-link-second-preview-of-a-port.md` (the same code; ask both together).
- **Recommendation:** D. One press then shows the linked server on both layouts, as the rule for a port already does.
- **Action:** ask the user, because the rule for an ended preview is a new requirement at the boundary.
