# Mac app doc says preview popups open

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-05, from the branch `calummoore/download-large-file-8scz`, found by its documentation milestone.
- **Location:** `docs/protocol/desktop-app.md:119-121`, `desktop/src/navigation.ts:53-57`, `desktop/src/navigation.ts:146-149`.
- **Reason:** The branch changes file downloads, and this sentence is about port previews, so its fix belongs to a separate change.

- **Terms:**
  - **Launch address:** the address on `app.conductive.build` that starts a port preview.
  - **Request for a new window:** a `window.open` call or a link with `target="_blank"`, which Electron hands to `setWindowOpenHandler`.
- **Background:** The Mac app is an Electron shell under `desktop/`. `desktop/src/navigation.ts` decides where each navigation of the window goes. `docs/protocol/desktop-app.md`, section "Port previews", says that a link or a request for a new window from the main page to a launch address opens the preview in the user's default browser.
- **Problem:** `setWindowOpenHandler` always passes the source `untrusted` to `navigationTarget` (`desktop/src/navigation.ts:146-149`). `navigationTarget` drops each address of the app origin from an untrusted source (`desktop/src/navigation.ts:53-57`). So a request for a new window to a launch address goes nowhere, and the doc sentence is wrong for it. A plain link from the main frame does open the preview, through `will-navigate`.
- **Impact if no action:** A reader of the protocol doc expects a behaviour that the Mac app does not have, and a change can follow the wrong rule.
- **Root question:** What should a request for a new window to a launch address do in the Mac app?
- **Options:**
  - **A.** Change the doc: a link from the main frame opens the preview in the default browser, and a request for a new window goes nowhere, because Electron gives no trusted source frame for it. Effort: Small.
  - **B.** Change the code so that a request for a new window to a launch address opens the browser. Electron does not tell which frame made the request, so a port preview could then open any launch address. Effort: Medium.
- **Left out:** None. The two options are the doc and the code. No third place exists.
- **Wider fix:** None, because this is one stale sentence.
- **Previous examples:** None found.
- **Recommendation:** A. The code follows the rule that the Mac app never trusts a request without a known source frame.
- **Action:** fix after merge, apply A, because the problem is outside the download change.
