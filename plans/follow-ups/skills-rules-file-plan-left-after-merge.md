# The rules file plan stayed after its pull request merged

- **Severity:** Low. **Effort:** Small.
- **Kind:** Outside the scope.
- **Added:** 2026-12-17, from the review of the branch `calummoore/move-skills-settings-4z4v`.
- **Location:** `plans/skills-rules-file.md:3` and `:56`.
- **Source:** Review. **Category:** Process.
- **Terms:**
  - **Plan:** a file under `plans/` that records the milestones and the decisions of one change. The pull request that completes the change deletes it.
- **Background:** PR #718 added the rules file of the skills repository and merged into `main`. Its plan `plans/skills-rules-file.md` is still on `main`. Its status line says that PR #718 is open. Its term at line 56 still puts the Skills section on the Cloud computer tab, which is now the Skills tab.
- **Problem:** A completed plan stayed live, with an old status and an old place of the section.
- **Impact if no action:** A reader takes the work for open, and reads a wrong place of the section.
- **Root question:** How does the repository keep only the plans of open work?
- **Options:**
  - **A.** Delete the plan, as the `plans` skill says for a completed change. Put a permalink to it in the commit message. Effort: Small.
  - **B.** Keep the plan, and change its status line and its term. Effort: Small.
- **Left out:** A check that finds a plan whose pull request merged: the `plans` skill already asks the pull request to delete its plan.
- **Wider fix:** None. The `plans` skill already holds the rule.
- **Recommendation:** A. The work is complete.
- **Action:** fix after merge, apply A.
