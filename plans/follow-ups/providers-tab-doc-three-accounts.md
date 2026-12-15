# Providers tab doc names only two accounts

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-09, from branch `calummoore/instabox-sandbox-provider-2bkv`, the area D review, outside the scope of round 1 of its review.
- **Location:** `docs/protocol/operator-section.md:176-178`, and the words for the slider at `:182`, `:185`, and `:191-192`
- **Reason:** The doc gap is older than the Instabox change, which only configures the third account, and the fix changes a protocol doc outside the files of that change.

- **Terms:**
  - **Operator section:** The part of the app for the operators of the deployment, with tabs such as Providers.
  - **Configured account:** A sandbox provider account that the Worker configures, such as `boat`, `e2b`, or `instabox`. `docs/deployment/provider-settings-and-keys.md` gives the inputs of each account other than `boat`.
- **Background:** The Providers tab of the operator section sets the weights of new orgs. The app shows one slider for two configured accounts, a line with no control for one account, and a whole-percent field for each account when three or more exist. `src/ui/components/operator/WeightFields.tsx` draws the fields, and `src/shell/operator/ProvidersStates.test.tsx:66` tests one account and three accounts. `src/shell/operator/provider-accounts.md:17-19` already states all three cases: "Two accounts share one slider. One account gets a line that it gets every new org, and no control. Three or more accounts get a whole-percent field each, and a line with the total." The Instabox change configures a third account, `instabox`.
- **Problem:** The protocol doc describes one slider between `boat` and `e2b`, and the line for one account at `:191-192`. It says nothing for three or more accounts, and its rules for Save weights and a failed save name only the slider.
- **Impact if no action:** An operator or a builder reads the wrong control for three accounts. A review of the code against the doc cannot tell whether the fields are right.
- **Root question:** What does the protocol say the Providers tab shows for each number of accounts?
- **Options:**
  - **A.** State the slider for two accounts and one whole-percent field for each account, with a line for the total, for three or more. Name the fields in the rules for Save weights and a failed save. Effort: Small.
- **Left out:** Hide accounts at 0%, because an operator could then never raise one. Only one real wording exists.
- **Wider fix:** None, because the class is one stale sentence.
- **Previous examples:** None found.
- **Related:**
  - `plans/follow-ups/key-replace-check-after-revoke.md`: the same section. Its option C adds a key check to "The Providers tab" of `docs/protocol/operator-section.md`, the section that this item edits. When both changes are made, make the second on top of the first.
  - `plans/follow-ups/instabox-production-rollout.md`: the same screen. Its steps 3 and 7 use the Providers tab with three accounts: `boat`, `e2b`, and `instabox`. It reads the weight fields that this item states.
- **Recommendation:** A. It states the behaviour that the code and its README already have.
- **Action:** fix after merge, apply A, because the doc is outside the reviewed diff.
