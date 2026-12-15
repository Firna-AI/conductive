# Two merged plans still say no pull request

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-08, from branch `calummoore/runner-watch-recovery-and-watch-rules-vd5e`, the check of review round 1, finding 3.
- **Location:** `plans/build-after-refresh.md` line 3, `plans/automation-capabilities.md` line 3.
- **Reason:** The check of a review found it in two plans that the watch change does not touch.

- **Source:** Review.
- **Category:** Process.
- **Terms:**
  - **Status paragraph:** the first paragraph below the title of a plan, which says whether the plan is active, its branch, and its pull request, as the `plans` skill says.
- **Background:**
  - The `plans` skill says that each plan records its status in its first paragraph. When the pull request opens before the work is complete, the branch sentence becomes `[PR #<number>](<url>) is open.`. The pull request that completes the work deletes the plan, and a plan of work that spans more than one pull request stays until the last one.
  - `plans/build-after-refresh.md` names branch `calummoore/computer-build-not-working-i7cz`. Pull request #698, "fix(images): start the build that Build computer asks for during a refresh", merged on 27 November 2026. The plan has 5 unchecked TODOs: open decisions 4 and 5 (lines 226 and 240, with their text at lines 93 to 98), which still wait for Cal and have no follow-up item, the "Delete this plan" and "Open the pull request" TODOs (lines 270 and 272), and a check on production (line 278).
  - `plans/automation-capabilities.md` names branch `calummoore/add-capabilities-to-routines-2bld`. Pull request #540, "feat(automations): choose secrets for automation runs", merged on 20 November 2026. The plan has 3 unchecked TODOs: the "Delete this plan" and "Open the pull request" TODOs (lines 398 and 400), and a check on `conductive.build` (line 406).
  - The `plans` skill says not to delete a completed plan that is already on `main` without the user's approval.
- **Problem:** Both status paragraphs say "no pull request yet", although the pull request of each branch merged.
- **Impact if no action:** A reader cannot tell whether the work is done or waits, and `scripts/active-plans.sh` of the `plans` skill lists both as open work. Decisions 4 and 5 of the first plan can stay unanswered.
- **Root question:** How do the two plans show the real state of their work?
- **Options:**
  - **A.** Update each status paragraph to name its merged pull request and the work that remains: the two open decisions and the production check of the first plan, and the production check of the second. A later change that finishes the work deletes the plan. Effort: Small.
  - **B.** Finish both plans: ask Cal for decisions 4 and 5, turn each production check into a post-merge follow-up item, and delete both plans. Deleting a plan on `main` needs the user's approval. Effort: Medium.
  - **C.** Add a check that lists each active plan whose branch has a merged pull request. It is a new check, so it needs the user. Effort: Medium.
  - **D.** Leave them. The two plans keep a false status, and the two decisions can stay unanswered. Effort: Small.
- **Left out:** None.
- **Wider fix:** C, a detection fix for the class. It is blocked, because a new check needs the user.
- **Previous examples:** The plan of branch `calummoore/runner-watch-recovery-and-watch-rules-vd5e` kept "no pull request yet" after its pull request #727 opened, until review round 1 of that branch found it. Pull request #727 deleted that plan when its work ended.
- **Recommendation:** A. It answers the root question with no deletion and no new check. B finishes the work, and C best protects the codebase, but both need the user.
- **Action:** fix after merge, apply A, because the plans are outside the watch change.
