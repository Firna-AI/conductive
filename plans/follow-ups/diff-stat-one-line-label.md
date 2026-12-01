# Diff stat says "1 lines added"

- **Severity:** Low. **Likelihood:** Common. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-01, from branch `calummoore/html-preview-issue-0s6p` (Preview in the diff tab), review round 3.
- **Location:** `src/files/ui/DiffStat.tsx:14`
- **Reason:** The text is on `main`.

- **Background:** `DiffStat` gives the changed lines of a header, with a label for a screen reader.
- **Problem:** The label reads "1 lines added" for one added line.
- **Impact if no action:** A screen reader reads wrong grammar.
- **Root question:** How does the label count one line?
- **Options:**
  - **A.** Use "line" for one and "lines" otherwise, as `lineCount` of `FilePage.tsx` does. Effort: Small.
- **Left out:** One approach only, because it is one word.
- **Wider fix:** None, because one helper already exists.
- **Previous examples:** `lineCount` in `src/files/page/FilePage.tsx`.
- **Recommendation:** A.
- **Action:** fix after merge, apply A, because it is outside the scope.
