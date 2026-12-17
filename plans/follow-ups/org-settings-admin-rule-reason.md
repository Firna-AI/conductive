# One doc lacks the admin-only rule's reason

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-09, from the finding check of review finding 4 of branch `calummoore/move-mockup-rationale-into-descriptions-psci`, which moved the mockup rationales into the descriptions.
- **Location:** `docs/protocol/workspaces-and-sandboxes.md:143-145`, `docs/protocol/orgs-and-members.md:172-173`.
- **Reason:** The branch that found it changed no protocol doc.

- **Terms:**
  - **Org settings:** the tabs of an org where an admin changes the repositories, the install script, the startup script, and the env vars.
- **Background:** Two protocol docs state that only an admin changes the install script, the startup script, the env vars, and the repositories, and that other members see them read-only. `docs/protocol/orgs-and-members.md:172-173`, under "Members and roles", gives the rejected option and the reason: "Changes by every member were rejected, because a changed script reaches every new sandbox of the org and runs during other members' turns." `docs/protocol/workspaces-and-sandboxes.md:143-145` states the same rule with no reason and no link to that sentence. The install script runs only in a build (`docs/protocol/org-image.md:42-43`), and the startup script runs at each start and resume (`docs/protocol/workspaces-and-sandboxes.md:136-137`), so "runs during other members' turns" is loose. The branch in **Added** removed the same clause from a mockup description for that reason.
- **Problem:** A reader of `docs/protocol/workspaces-and-sandboxes.md` finds the admin-only rule without its reason, and the reason in the other doc gives the scripts a wrong time.
- **Impact if no action:** A reader can propose again that every member changes these settings, or learn that a script runs during the turns of other members.
- **Root question:** How do the protocol docs give a correct reason for the admin-only rule of the org settings?
- **Options:**
  - **A.** After the rule in `docs/protocol/workspaces-and-sandboxes.md`, link to the rule and its reason in `docs/protocol/orgs-and-members.md:172-173`. The reason keeps one home, with its loose words. Effort: Small.
  - **B.** Correct the reason at `docs/protocol/orgs-and-members.md:172-173`, for example "because a change reaches every new sandbox of the org and the environment of the turns of other members", and then link to it as in A. Effort: Small.
- **Left out:** A copy of the reason in the second doc: the documentation skill gives each fact one home.
- **Wider fix:** None. The documentation skill already asks for a correct reason next to each decision in force.
- **Previous examples:** None found.
- **Related:**
  - `plans/follow-ups/long-org-env-vars-stop-sandbox-starts.md`: its option C adds a sentence to the same section of `docs/protocol/workspaces-and-sandboxes.md`, so one branch can do both.
  - The branch `calummoore/move-skills-settings-4z4v` replaced the labels of this decision in the Skills code comments with their reason, and deleted the item `skills-comment-decision-labels.md`.
- **Recommendation:** B. The reason then states the right time of the scripts, and one link serves both docs.
- **Action:** decide after merge, because option B changes the recorded reason of a decision in a protocol doc, and only the user changes the text of a decision.
