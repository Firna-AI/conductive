# A failed preview list hides Try again on a phone link page

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-01, from review finding 21 of branch `calummoore/markdown-links-issue-noha` (preview links), the re-review of `40f295b07`. Its finding check did not run.
- **Location:** `src/previews/PreviewTool.tsx`, `src/shell/workspace/previews/preview-lookup.ts`.
- **Reason:** It needs a failed list read, so the likelihood is Rare.

- **Source:** Review. **Category:** Product bug.
- **Background:** A phone link page waits for the list of previews, then reads the linked preview's state. The Preview page shows Try again when the list fails.
- **Problem:** The phone checks the link wait before the list failure. After a failed list read, "Loading previews" stays and Try again does not show.
- **Impact if no action:** Rarely, a member must leave the link page to retry.
- **Root question:** How can a member recover a preview link after the list fails?
- **Options:**
  - **A.** Show the list failure before the link wait. Effort: Small.
  - **B.** Give the resolver and the phone page one status from the list result, whose failure shows Try again. Effort: Medium.
- **Left out:** Sending the member to the Preview tool needs another press on the link.
- **Wider fix:** B.
- **Previous examples:** `src/shell/workspace/previews/use-tab-preview.ts` shows a failed list read on desktop with a retry.
- **Related:** `plans/follow-ups/preview-link-after-failed-list-read.md` (the desktop side).
- **Recommendation:** B.
- **Action:** fix after merge, apply B, because the likelihood is Rare and the fix stays in the app.
