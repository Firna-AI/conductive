# A plan links a deleted follow-up item

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-07, from the branch `calummoore/retarget-docs-on-where-the-bar-names-the-74ja`, the link check of its changed Markdown files.
- **Location:** `plans/boat-native-remote-workspaces.md:8075`.
- **Reason:** The branch fixes the docs of the pull request bar, and it does not change this plan.

- **Terms:**
  - **History content:** the dated record of a plan, such as a completed milestone or a dated continuation entry. The `git-commit` skill says that its words do not change.
- **Background:**
  - `plans/boat-native-remote-workspaces.md` is an active plan with a long dated record.
  - At line 8075, a dated record of the user's choices links `follow-ups/github-tests-on-real-object.md` as the item of a wider move of the GitHub tests to one native workspace harness.
  - Commit `da9ee7bfa` (pull request #469) did that move and deleted the item.
  - No command checks the links in Markdown, as `AGENTS.md` says.
- **Problem:** The link points to a file that does not exist on the branch `calummoore/change-base-branch-e2ho`.
- **Impact if no action:** A reader of the plan who follows the link gets a missing page, and cannot read the item that the record names.
- **Root question:** How does the dated record keep a working link to the item that it names?
- **Options:**
  - **A.** Replace the link with a GitHub permalink to the item at the commit before `da9ee7bfa`, as the `git-commit` skill says for a link in history content. Keep the words of the record. Effort: Small.
- **Left out:**
  - Remove the link. The record then loses its source, and the `git-commit` skill asks for a permalink.
  - Point the link at the native harness tests. The words of the record name the item, so this changes history.
  - Only one approach keeps both the words and a working link, so the item has one option.
- **Wider fix:** None. The `git-commit` skill already gives the permalink rule for history content, and `AGENTS.md` asks each change to check the links of the Markdown files that it changes.
- **Previous examples:** None found.
- **Recommendation:** A. It keeps the record unchanged and restores the link, as the skill rule says.
- **Action:** fix after merge, apply A, because the plan is outside the scope of the branch that found it.
