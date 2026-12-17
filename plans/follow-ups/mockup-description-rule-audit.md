# Audit moved mockup rules for dropped conditions

- **Severity:** Medium. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-09, from the finding checks of review round 2 of branch `calummoore/move-mockup-rationale-into-descriptions-psci`. It is the wider fix that those checks shared, split off from the fixed findings.
- **Location:** `docs/mockups/src/entries/`, the 448 entry files that the pull request of that branch changed. `git diff --stat 1ac0804d0 <the merge commit of that pull request> -- docs/mockups/src/entries` lists them, because `1ac0804d0` is `main` just before the branch.
- **Reason:** The branch used its two fix rounds, so a second audit pass would have landed with no review of its own.

- **Terms:**
  - **Mockup description:** the `description` text of an entry or a variant of the Mokly catalogue under `docs/mockups/src/entries/`. Mokly shows it beside the screen.
  - **Rationale:** an old field of each entry and variant that held the reasons for a screen. On 2026-12-09 the user chose to delete it and to move the useful reasons into the descriptions.
  - **Protocol doc:** a file under `docs/protocol/` that holds the requirements and the decisions in force for one area.
- **Background:** The branch moved about 1,030 sentences from the rationales into 663 descriptions. Its first audit checked each moved sentence against its old rationale and the requirement line of its protocol doc, and it corrected 52 of them. Its second review round still found nine defects, whose fixes changed 15 entry files. Examples: the pickers of an own endpoint, the limit of the secret filter, the target check of the HTML preview, the leave of a suspended org, and the result of an ended service. Some of those sentences were on `main` before the branch, beside the moved text, so the first audit could not reach them.
- **Problem:** Other descriptions that the branch changed can still state a rule without a condition, an exception, a fallback, or a limit that its protocol doc gives.
- **Impact if no action:** A reader of the mockups can build a screen or a change from a rule that is wider than the requirement.
- **Root question:** How do the changed descriptions state each rule with the conditions that its protocol doc gives?
- **Options:**
  - **A.** Make one pass over each sentence of the changed descriptions that states a rule with an absolute word, such as each, every, all, never, nothing, only, until, stays, or no, or that makes a claim about access, secrets, or who did what. Include the sentences that `main` held before the branch. Check each one against every condition, exception, fallback, and Risks section of the protocol doc that owns it, and against the code. Where the doc and the code disagree, scope the sentence to its example. Also check each join with ", so" or ", because" against the old rationale, which `git show 1ac0804d0:<path>` gives. Fix each defect with the smallest edit, in the words of the doc, and review the result. Effort: Medium.
- **Left out:** A lint or a test of the descriptions: they are prose, and the testing skill gives prose no test. Deleting each sentence that restates a protocol rule: it breaks the user's choice of 2026-12-09 to keep the useful reasons in the descriptions. The other descriptions belong to `plans/follow-ups/stale-mockup-texts.md`, so this pass is the one approach for these files.
- **Wider fix:** None beyond A. A covers the changed descriptions at once, and the documentation skill already asks each text to match the behaviour.
- **Previous examples:** The branch in **Added** fixed this class in the descriptions of `app/tools/preview`, `app/tools/services`, `app/new-workspace/first-turn`, `app/account/endpoint-models`, `app/secret-requests`, `app/files/html`, `app/orgs/suspended`, and `app/tools/services/ended`.
- **Related:**
  - `plans/follow-ups/stale-mockup-texts.md`: the same class in files that the branch did not change, so one branch can do both.
  - `plans/follow-ups/palette-mockup-switch-opens-list.md` and `plans/follow-ups/mockup-changes-default-branch-wording.md`: their stale sentences sit in descriptions that this pass covers.
  - `plans/follow-ups/backspace-text-key-mismatch.md`: the words of the shortcut descriptions about text keys wait for its answer.
  - `plans/follow-ups/secret-copy-filter-limit.md`: the secret claims of this pass follow its answer about the protocol line.
- **Recommendation:** A. One reviewed pass ends the class in these files.
- **Action:** fix after merge, apply A, because the branch used its two fix rounds, and the pass needs its own review.
