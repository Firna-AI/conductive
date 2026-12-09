# One doc lacks the admin-only rule's reason

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-09, from the finding check of review finding 4 of branch `calummoore/move-mockup-rationale-into-descriptions-psci`, which moved the mockup rationales into the descriptions.
- **Location:** `docs/protocol/workspaces-and-sandboxes.md:143-145`.
- **Reason:** The branch that found it changed no protocol doc.

- **Terms:**
  - **Org settings:** the tabs of an org where an admin changes the repositories, the install script, the startup script, and the env vars.
- **Background:** Two protocol docs state that only an admin changes the install script, the startup script, the env vars, and the repositories, and that other members see them read-only. `docs/protocol/orgs-and-members.md:172-173` gives the rejected option and the reason: "Changes by every member were rejected, because a changed script reaches every new sandbox of the org and runs during other members' turns." `docs/protocol/workspaces-and-sandboxes.md:143-145` states the same rule with no reason and no link to that sentence.
- **Problem:** A reader of `docs/protocol/workspaces-and-sandboxes.md` finds the admin-only rule without its reason.
- **Impact if no action:** A reader of that doc can propose again that every member changes these settings, and miss the reason that the other doc gives.
- **Root question:** How does a reader of `docs/protocol/workspaces-and-sandboxes.md` find the reason of the admin-only rule?
- **Options:**
  - **A.** After the rule in `docs/protocol/workspaces-and-sandboxes.md`, link to the rule and its reason in `docs/protocol/orgs-and-members.md`, so the reason keeps one home. Effort: Small.
- **Left out:** A copy of the reason in the second doc: the documentation skill gives each fact one home. The reason already has a home, so a link is the one approach.
- **Wider fix:** None. The documentation skill already asks for the reason next to each decision in force.
- **Previous examples:** None found.
- **Related:**
  - `plans/follow-ups/long-org-env-vars-stop-sandbox-starts.md`: its option C adds a sentence to the same section of `docs/protocol/workspaces-and-sandboxes.md`, so one branch can do both.
  - `plans/follow-ups/skills-comment-decision-labels.md`: its option A replaces labels of this decision in code comments with its reason or a link to this rule.
- **Recommendation:** A. One link gives the reason without a second copy.
- **Action:** fix after merge, apply A, because the protocol docs are outside the scope of the branch that found it.
