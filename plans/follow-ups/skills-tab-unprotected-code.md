# Skills tab code that the mutation report shows unprotected

- **Severity:** Low. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-17, from the mutation report of PR #753, branch `calummoore/move-skills-settings-4z4v`, at commit `7561cff51`.
- **Location:** `src/app/skills-model.ts:48`, `:60`, `:70`, `:90`, and `:98`; `src/shell/settings/SkillsTab.tsx:23-28`, `:46`, `:73`, and `:97-98`; `src/members/MemberSkillsTab.tsx:23-24`, `:33-41`, `:50`, and `:64-65`; `src/members/MemberSkillsView.tsx:36`.
- **Reason:** The report came after the two review fix rounds of the branch, and no mutant shows a defect that users meet.

- **Source:** Review. **Category:** Test.
- **Terms:**
  - **Mutation report:** the CI job that changes the changed lines one at a time and runs the nearest 40 test files against each change. A missed mutant is a change that those tests did not catch.
  - **Skills tab:** the org settings tab that holds the skills repository, its rules file, its trust switch, and its skills.
- **Background:** PR #753 moved the Skills section to its own tab. Its mutation report found 28 missed and 3 no-coverage mutants:
  - `SkillsModel`: the guards that drop an answer after `stop` (lines 48, 60, 70, 90) and the generation count of `stop` (line 98). The tests of `src/app/skills-model.test.ts` cover a reopened tab, but no chosen test failed when the guard always passed.
  - `SkillsTab.tsx`: the mapping of a failed lookup to its message (lines 23-28), Try again of a settings read that failed (lines 46 and 73), and the start and stop of the model (lines 97-98).
  - `MemberSkillsTab.tsx`, which only the members dev page uses: its reread of the settings and of the lookup, and its load and failure states.
  - The run chose 40 of 1,439 related test files, so a test that it did not run can catch some of these mutants.
- **Problem:** Some lines of the Skills tab can change with no failing test.
- **Impact if no action:** A later change can show an old lookup after the tab closed, or break Try again, and no test fails.
- **Root question:** Which behaviours of the Skills tab need a test, and which mutants change no behaviour?
- **Options:**
  - **A.** Run StrykerJS locally on the four files with all skills tests. Add a test for each behaviour that a mutant changes: an answer after `stop` changes nothing, Try again reads the settings again, and a member sees the message of a failed lookup. Record each mutant that changes no behaviour. Effort: Small.
  - **B.** Do A, and also test `MemberSkillsTab` through the members dev page tests. Effort: Small.
  - **C.** Leave them. Effort: Small.
- **Left out:** A wider rule: the repository already reports unprotected code on each pull request.
- **Wider fix:** None. The mutation report already detects the class.
- **Previous examples:** `plans/follow-ups/skills-list-stays-loading.md` records another gap in the same lookup.
- **Recommendation:** A.
- **Action:** fix after merge, apply A, because the review fix rounds of the branch are used and the gap shows no user-facing defect.
