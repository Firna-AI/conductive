# A preview link shows the older preview of its port on desktop

- **Severity:** Medium. **Likelihood:** Common. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-11-29, from review finding 4 of branch `calummoore/markdown-links-issue-noha` (preview links).
- **Location:** `src/shell/workspace/previews/preview-centre.tsx` (the address of a preview), `src/previews/previewsState.ts` (`previewOfPort`), `docs/protocol/chat-links.md` (Preview links).
- **Reason:** The options trade the fidelity of a link against the page state of a member, so the user chooses.

- **Source:** Review. **Category:** Product bug.
- **Terms:**
  - **Launch address:** the link of one preview that the agent tools give, on the app origin. It names the preview, not its port.
- **Background:** A press on a preview link opens that preview in the Preview tool. On desktop the Preview tool shows one tab for each port. When a port has two open previews, the tab shows the oldest one. The `open_preview` agent call opens a new preview at each call, also for a port that already has one. The app itself never opens a second preview of a port.
- **Problem:** On desktop, the link of the newer preview shows the tab of its port, and that tab shows the older preview. Each preview has its own hostname, cookies, and storage, so the member can see another sign-in state than the agent's preview.
- **Impact if no action:** The words "opens that preview" are not exact on desktop when a port has two previews.
- **Root question:** How should an agent's preview link and the desktop Preview tab of its port agree on one preview, when the agent opens a second preview of a port?
- **Options:**
  - **A.** Keep the oldest-preview rule. Say that a desktop link shows the Preview tab of the preview's port. Effort: Small.
  - **E.** Tell agents in the `open_preview` description to call `list_previews` first and to give an open preview of the port. Guidance only. Pairs with A. Effort: Small.
  - **B.** Keep the linked preview ID in the port tab, in memory until the tab closes or that preview ends, and show that preview. The tab loads again on a new hostname at each newer link. Effort: Medium.
  - **D.** Make `open_preview` return the open preview of a port that has one, as the app does. Changes a requirement of the agent calls. An agent's `close_preview` can then end a member's preview. Effort: Medium.
  - **C.** Give preview links their own desktop view beside the port tabs. Effort: Large.
- **Left out:** The raw launch address in a new tab breaks preview link decision 1 C. A port tab that shows the newest preview reloads a shown tab without an action of the member. Ending older previews at each agent open ends previews that members use.
- **Wider fix:** B in the app. D stops agents from making second previews, but links in older answers keep the problem until their previews end.
- **Previous examples:** `1e01de21f` added one desktop tab per port and the oldest-preview rule.
- **Related:** `plans/follow-ups/preview-link-ended-preview.md` (the same code; ask both together).
- **Recommendation:** A. It is Small and keeps the page of the member. D is the option if each new agent link must name the preview that the tab shows.
- **Action:** ask the user, because the options trade link fidelity against the page state of the member, and no option is clearly best.
