# The tool detail filter repeats a text repair

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-08, from review round 1 of branch `calummoore/sub-agent-no-activity-8j1p`, outside the scope.
- **Location:** `worker/chat/tool-detail-filter.ts:73` and `:86`. `normalized` at `src/shared/event-limits.ts:16-19`.
- **Reason:** The two inline copies are on `origin/main`, where `toolDetail` held a third, and the change that found them does not need a change of those lines.

- **Terms:**
  - **Lone surrogate:** one half of a UTF-16 pair with no other half. JSON can carry it, but it is not valid Unicode text.
  - **Private tool parts:** the numbered `tool.detail.part` events that carry one long tool update from the runner. `filterToolDetail` in `worker/chat/tool-detail-filter.ts` filters them.
- **Background:**
  - `normalized` in `src/shared/event-limits.ts` turns each lone surrogate into U+FFFD before a count or a cut, with `text.replace(/[\uD800-\uDFFF]/gu, '\uFFFD')`. `toolDetail` and `boundToolActivity` in the same file call it. It is private.
  - `filterToolDetail` repeats the same expression twice. Line 73 repairs the text of a part when it arrives. Line 86 repairs the text of the last part in the complete source.
  - The repair and the count must agree, so that the Worker cuts the text at the place where it counts its bytes.
- **Problem:** The rule "a lone surrogate becomes U+FFFD" has three copies: the private helper and two inline copies in the filter.
- **Impact if no action:** A change of the repair in one place leaves the other places. The filter could then count or cut the text of a long tool update in another way than that of a short one.
- **Root question:** Where does the Worker keep its one repair of lone surrogates?
- **Options:**
  - **A.** Export `normalized` from `src/shared/event-limits.ts`, under a name that says what it does, and call it at both places in `filterToolDetail`. Effort: Small.
  - **B.** Move the repair into `toolTextBlocks` of `worker/chat/tool-detail-source.ts`, which both places call. It also repairs the text of its other callers, in `worker/chat/tool-detail-scan.ts` and `worker/chat/tool-detail-cleanup.ts`, so each of them needs a check. `normalized` in `src/shared/event-limits.ts` stays as a second copy, so B still keeps two. Effort: Small.
- **Left out:** Change nothing, because the copies can drift.
- **Wider fix:** A. One exported helper, which each caller imports, is the structural fix.
- **Previous examples:** On `origin/main`, `toolDetail` in `src/shared/event-limits.ts` held one more inline copy. Branch `calummoore/sub-agent-no-activity-8j1p` made it the private `normalized`, which `boundToolActivity` shares.
- **Recommendation:** A. It keeps the repair beside the count that needs it, and each caller names it.
- **Action:** fix after merge, apply A, because the two inline copies are on `origin/main`, and the change that found them does not need a change of those lines.
