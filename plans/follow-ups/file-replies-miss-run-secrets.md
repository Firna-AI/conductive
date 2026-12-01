# File replies leave run secrets in labels

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-01, from branch `calummoore/html-preview-issue-0s6p` (Preview in the diff tab), the check of review finding 9.
- **Location:** `worker/files/handlers.ts:79`, `worker/chat/runner-output.ts:22`
- **Reason:** The same code is on `main`.

- **Background:** The Worker hides secret values in the labels of paths. The stream lists hide each env var value of the start and each value that a run with secrets used. File and diff replies hide only the env var values of the start.
- **Problem:** A path that holds a value that a run with secrets used shows that value in the header of a file or diff tab, while the lists hide it.
- **Impact if no action:** A page header can show a secret value that the lists hide.
- **Root question:** Which values do file and diff replies hide?
- **Options:**
  - **A.** Build the filter of file and diff replies from the same values as the stream lists. Effort: Small.
- **Left out:** Fewer than three approaches: the filter has one source of values, and only its scope can change.
- **Wider fix:** A, one filter for every reply that names a path.
- **Previous examples:** None found.
- **Recommendation:** A.
- **Action:** fix after merge, apply A, because the code is on `main`.
