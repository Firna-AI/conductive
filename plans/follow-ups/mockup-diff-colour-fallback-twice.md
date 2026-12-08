# Mockup diff view copies the colour fallback

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-08, from branch `calummoore/html-preview-issue-0s6p` (Preview in the diff tab), review finding 17.
- **Location:** `docs/mockups/src/components/files/DiffView.tsx:20`, `docs/mockups/src/components/files/DiffView.tsx:70`, `docs/mockups/src/components/files/CodeView.tsx:28`, `docs/mockups/src/entries/components/files/CodeView.mockup.tsx:32`
- **Reason:** The fix rounds of the branch are used, and no catalogue page shows a defect.

- **Background:** The mockup diff view takes syntax colours from the file name with `tokensOf`, which uses the small TypeScript highlighter of the catalogue when no path is given.
- **Problem:** `DiffView` skips `tokensOf` when no path is given and draws with `CodeTokens`, which calls the same highlighter, so the no-path rule lives in two places. The `code-tokens` page text also says that both views draw with `CodeTokens`, which is no longer true.
- **Impact if no action:** A change of the fallback can reach the code view and miss some diffs.
- **Root question:** How does the catalogue keep one rule for the colours of a line of code?
- **Options:**
  - **A.** Use `tokensOf` for every diff and draw with `Tokens`. Effort: Small.
  - **D.** Make `tokensOf` the only way to reach the small highlighter: keep `highlightLine` private to the module of `tokensOf`, let `CodeTokens` call `tokensOf`, and update the `code-tokens` page text. Effort: Small.
- **Left out:** Requiring a path on every catalogue diff, because it adds a stricter validation and changes pages on `main`. The app's diff renderer in the catalogue, because it changes every catalogue diff on `main`.
- **Wider fix:** D.
- **Previous examples:** `9b0bbcbb2`.
- **Recommendation:** D.
- **Action:** fix after merge, apply D, because the fix rounds are used.
