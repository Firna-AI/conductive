# Providers tab doc names only two accounts

- **Severity:** Low. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-09, from branch `calummoore/instabox-sandbox-provider-2bkv`, the area D review, outside the scope of round 1 of its review.
- **Location:** `docs/protocol/operator-section.md:176-179`
- **Reason:** The review found it outside the diff.

- **Background:** The Providers tab of the operator section sets the weights of new orgs. The app shows a slider for two configured accounts and one field for each account when more exist. The Instabox branch configures a third account, `instabox`.
- **Problem:** The doc describes one slider between `boat` and `e2b` and says nothing for three accounts.
- **Impact if no action:** An operator or a builder reads the wrong control for three accounts.
- **Root question:** What does the protocol say the Providers tab shows for each number of accounts?
- **Options:**
  - **A.** State the slider for two accounts and one field for each account for more. Effort: Small.
- **Left out:** Hide accounts at 0%, because an operator could then never raise one. Only one real wording exists.
- **Wider fix:** None.
- **Previous examples:** Design call 29 of branch `calummoore/instabox-sandbox-provider-2bkv`.
- **Recommendation:** A.
- **Action:** fix after merge, apply A, because the doc is outside the reviewed diff.
