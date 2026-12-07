# A revoke before an open state reply strands a preview link

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-30, from review finding 16 of branch `calummoore/markdown-links-issue-noha` (preview links). Its finding check did not run.
- **Location:** `src/previews/preview-lookup.ts`, `src/shell/workspace/previews/preview-lookup.ts`.
- **Reason:** The revoke event must arrive before the open reply, so the likelihood is Rare.

- **Source:** Review. **Category:** Product bug.
- **Background:** The Worker can read a preview as open just before another member closes it. Its revoke event can reach the app before that reply.
- **Problem:** The reducer keeps the revoked preview out of the list, but the hook treats the reply as open and changes no address. The phone can then show another preview.
- **Impact if no action:** Rarely, the link stays on an ended preview ID and does not open its port.
- **Root question:** How should a link resolve when the app already knows that the preview ended?
- **Options:**
  - **B.** Check the reply against the store's revokes, and take the ended path with the port of the reply. Effort: Small.
  - **A.** Read the state once more when a revoke makes an open reply stale. Effort: Small.
  - **C.** Add an order mark to state replies and revoke events. Effort: Medium.
- **Left out:** Adding the open reply to the list brings back an ended preview.
- **Wider fix:** B.
- **Previous examples:** `src/shell/workspace/KeptWorkspacePreviews.test.tsx`.
- **Recommendation:** B.
- **Action:** fix after merge, apply B, because the likelihood is Rare and the fix needs no API change.
