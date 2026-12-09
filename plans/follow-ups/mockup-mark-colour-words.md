# A mockup text gives a wrong mark colour

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-11-23, from review round 1 of branch `calummoore/loading-issue-o4ns` (list mark while a workspace starts). Narrowed on 2026-12-09 by the branch `calummoore/move-mockup-rationale-into-descriptions-psci`, which fixed the App shell text.
- **Location:** `docs/mockups/src/entries/components/workspaces/WorkspaceMark.mockup.tsx:54`, the description of the Needs input variant.
- **Reason:** The words are already on `main`, and the branch that found them did not change them.

- **Terms:**
  - **List mark:** the grid of nine cells beside a workspace name in the list, the command palette, and the chips.
- **Background:** [Workspace list marks](../../docs/protocol/workspace-marks.md) gives the colours: grey while the checks run, green when the pull request is ready to merge, and blue while the agent needs input, whatever the GitHub state. The shared part `src/ui/components/workspaces/WorkspaceMark.tsx` draws them, and the mockups draw the same part.
- **Problem:** The description of the Needs input variant of the Workspace mark page says: "A pull request that is ready to merge while the agent waits for the user: the green mark pulses." While the agent needs input, the mark is blue, not green.
- **Impact if no action:** A reader of the mockups learns the wrong colour, and a visual review can flag a correct mark.
- **Root question:** How does the mockup text give the colour that the protocol doc gives?
- **Options:**
  - **A.** Change the text to say that the mark turns blue and pulses. The change is one line of one mockup text, and no screen changes. Effort: Small.
- **Left out:** A text that names the state with no colour: the colour helps a reader find the mark on the screen. A check of colour words in mockup texts: the texts are prose, so no tool can match them to the rule.
- **Wider fix:** None. A rule against colour words would remove a useful cue from many texts to prevent a rare error, and the documentation skill already gives each requirement one home.
- **Previous examples:** `3d3a8b70b` (#460, 18 November 2026) made the needs-input mark blue and fixed the same words, "its green mark pulses", in `docs/mockups/src/entries/mac-app/this-mac/index.mockup.tsx`. `061ec1961` (#607, 20 November 2026) then added the Needs input variant with the old words. The branch `calummoore/move-mockup-rationale-into-descriptions-psci` fixed two more texts of this class: the App shell description said "amber" for a mark whose checks run, and `docs/mockups/src/entries/app/workspace-links/index.mockup.tsx` said that a green mark means passed checks.
- **Related:** `plans/follow-ups/mark-inputs-required.md`: its option A also edits `WorkspaceMark.mockup.tsx`, so one branch can do both. `plans/follow-ups/stale-mockup-texts.md`: the same class of stale mockup text, in other entries, so one branch can do both.
- **Recommendation:** A. It fixes the one wrong text that is left, at the cost of one line.
- **Action:** fix after merge, apply A, because the text is outside the scope of the branch that found it.
