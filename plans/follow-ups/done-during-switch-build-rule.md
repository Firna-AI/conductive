# Done rule ignores the build that waits for a switch

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-08, from branch `calummoore/set-sandbox-provider-jnfp`, round 2 of its review.
- **Location:** `docs/protocol/org-image-repositories.md:64`.
- **Reason:** The sentence was already false on `origin/main`, where Done during a hidden switch build also recorded a waiting build, so the fix belongs in a separate docs change.

- **Terms:**
  - **Switch build:** the build of the org image on a new provider account that an operator's Switch account starts.
  - **Waiting build:** a build of an admin, started during a switch build, that waits until the switch build ends. The tab shows it as a build that runs.
- **Background:** "Added repositories" in `docs/protocol/org-image-repositories.md` says "While a build runs, Done starts no second job." "What members see" in `docs/protocol/switch-account.md` says that Done after an add during a switch build gets one waiting build, which runs after the switch build ends.
- **Problem:** The two protocol docs disagree for the time of a switch build. The code follows `switch-account.md`, as `worker/app-api/provider-switch-build.test.ts` shows.
- **Impact if no action:** A reader of `org-image-repositories.md` expects no second build after Done during a switch build, and a later change can follow the wrong doc.
- **Root question:** Where does the spec say what Done does while a switch build runs?
- **Options:**
  - **A.** Add one sentence after line 64: during a switch build, Done records one build that waits for it, as "What members see" in `switch-account.md` says. Effort: Small.
  - **B.** Change nothing. Effort: Small.
- **Left out:** Fewer than three approaches are real, because the code already follows one rule and only the doc text can change.
- **Wider fix:** None. The `documentation` skill already asks that each doc that restates a rule changes with it.
- **Previous examples:** None found.
- **Recommendation:** A. One sentence makes the two docs agree.
- **Action:** fix after merge, apply A, because the sentence was false before this branch and the branch scope is the diff.
