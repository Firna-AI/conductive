# A terminal preview link opens port 5173 in local development

- **Severity:** Low. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-29, from review finding 6 of branch `calummoore/markdown-links-issue-noha` (preview links).
- **Location:** `src/terminal/terminalLinks.ts` (`terminalLink`), `src/shell/workspace/app-page.ts` (`appPageOf`).
- **Reason:** Only local development meets it, so the fix waits for a later branch.

- **Source:** Review. **Category:** Product bug.
- **Terms:**
  - **App origin:** the scheme, host, and port of the web app. In `npm run dev` it is `http://127.0.0.1:5173`, a local address.
- **Background:** The terminal reads a local address as a port of the cloud computer before it applies the rules of the app. A preview launch address opens that preview in the Preview tool.
- **Problem:** In local development, a launch address that the terminal prints is at a local address. So the terminal opens port 5173 of the cloud computer, not the preview.
- **Impact if no action:** A local smoke test of a terminal preview link fails. Production is not affected.
- **Root question:** When the app origin is a local address, which terminal rule wins for a preview launch address?
- **Options:**
  - **D.** In `terminalLink`, open the app page when `appPage` maps an app-origin address to another page than its own address. Effort: Small.
  - **A.** Give app-origin preview launch addresses priority in the terminal, with `previewLaunchTarget`. Effort: Small.
  - **C.** Let the shared link reader mark a preview launch apart from an app page, and let the terminal honour the mark. Effort: Medium.
  - **F.** Document the behaviour in `docs/local-development.md`. Effort: Small.
- **Left out:** A changed printed address fails, because the terminal reads every address at the development origin as local. A check of the listening ports fails when a server listens on port 5173. B overrides a tested local rule. A non-local development host is blocked, because the GitHub App needs a new callback address.
- **Wider fix:** C keeps one owner of which app addresses only the app serves.
- **Previous examples:** `plans/pressable-chat-links.md` handles the overlap of the app origin and a local address in chat text.
- **Recommendation:** C.
- **Action:** fix after merge, apply C, because only local development meets it and the likelihood is Rare.
