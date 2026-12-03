# A late preview state reply replaces a later page

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-30, from review findings 15 and 19 of branch `calummoore/markdown-links-issue-noha` (preview links). Its finding check did not run.
- **Location:** `src/shell/workspace/previews/preview-lookup.ts`, `src/shell/OrgRoutes.tsx`, `src/shell/Shell.tsx`.
- **Reason:** A slow reply must overlap another navigation, so the likelihood is Rare.

- **Source:** Review. **Category:** Product bug.
- **Background:** An ended or unknown answer of a preview state read replaces the current address. Desktop Settings can keep the workspace mounted below its dialog.
- **Problem:** The reply checks the last preview ID that the hook rendered. That value survives after the workspace unmounts, and while Settings shows over it. A slow reply can then replace the next page. Review finding 19 (re-review of `40f295b07`) found that this now also holds for an open reply and a failed read, because each outcome of a link page replaces the address.
- **Impact if no action:** Rarely, a member's next page and its history entry get replaced.
- **Root question:** How can a reply finish only the preview visit that started it?
- **Options:**
  - **A.** Invalidate the callback on unmount, and check the active address before replacing it. Effort: Small.
  - **B.** Bind the request to an active navigation visit, and cancel it when the visit ends. Effort: Medium.
  - **C.** Give each page a scoped address, so a departed page cannot replace the address. Effort: Medium.
- **Left out:** A check of the preview ID alone keeps the defect.
- **Wider fix:** C, which covers other delayed address changes too.
- **Previous examples:** `plans/follow-ups/settings-below-address-writers.md`, `b0efec267`.
- **Recommendation:** C.
- **Action:** fix after merge, apply C, because the likelihood is Rare and the shared fix reaches other workspace views.
