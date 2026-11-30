# A repeat press on a terminal link adds an equal history entry

- **Severity:** Low. **Likelihood:** Common. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-29, from review finding 9 of branch `calummoore/markdown-links-issue-noha` (preview links).
- **Location:** `src/shell/workspace/tools/terminal-links.ts`, `src/shell/workspace/previews/preview-centre.tsx` (the replace effect).
- **Reason:** The shared fix reaches files outside the preview links change and fits the existing history follow-ups.

- **Source:** Review. **Category:** Product bug.
- **Background:** On desktop, Terminal can show beside a Preview tab. A terminal preview link pushes the preview address, and the desktop then replaces it with the address of its port. A local address pushes the port address directly. `AppLink` replaces the entry when a press names the page that shows.
- **Problem:** A repeat press on the same terminal link, a preview link or a local address, while its Preview tab shows, pushes another entry for the same port.
- **Impact if no action:** Back stays on the same preview for one extra step for each repeat press.
- **Root question:** How does a press on a link add a history entry only when the page that shows changes?
- **Options:**
  - **A.** Let the terminal opener settle a preview link to its port address, and replace the entry when it equals the current address. Effort: Small.
  - **B.** Resolve each desktop destination in one settle function, which the link openers and the replace effect of the preview centre share. Replace the entry when the settled address already shows, for every link kind of the terminal. Effort: Medium.
  - **D.** Settle each push of the workspace navigation, at 17 call sites. Effort: Medium.
  - **C.** Keep preview IDs in desktop addresses. Changes the desktop address contract. Effort: Large.
- **Left out:** A comparison before the settle step misses the preview-ID form. A `popstate` handler leaves the entries in the Back menu.
- **Wider fix:** B, with the shared settle function, so the answers about second and ended previews change one place.
- **Previous examples:** `plans/follow-ups/rewritten-link-address-adds-history.md` (its rewrite case no longer occurs since `1e01de21f`), `plans/follow-ups/repeated-file-click-adds-history-entry.md`.
- **Related:** the settle function must follow preview link decisions 4 A and 5 D in `docs/protocol/chat-links.md`: a link settles on the Preview tab of its preview's port, and an ended preview settles on the address of its port.
- **Recommendation:** B.
- **Action:** fix after merge, apply B, because the shared change reaches beyond preview links.
