# Merge queue model UI has missed mutants

- **Severity:** Low. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-11, from `calummoore/merge-queue-session-selection-zaeq` (pull request #739), from its mutation report.
- **Location:** `src/shell/account/PreferencesSections.tsx:125-130`, `src/shell/ui/ModelPicker.tsx:90-99`, `src/chat/components/model-rows.ts:243-247`, `src/app/account-preference-writes.ts:53-55`
- **Reason:** The branch had used both of its review fix rounds when the mutation report of its last commit came in.

- **Terms:**
  - **Mutation report:** the pull request job `TypeScript mutants`. StrykerJS makes small changes, mutants, in the changed lines and runs the 40 nearest test files against each one.
  - **Missed mutant:** a mutant that the chosen tests run and do not catch. It marks code that no test protects, unless the mutant changes no behaviour or a test that the run did not choose catches it.
  - **Merge queue section:** the section of Account settings → Preferences where a member picks the model of the sessions that the merge queue starts. Its picker starts as "Same as default model".
- **Background:** The mutation report of commit `60aa18b2b` lists 14 missed mutants in four files:
  - `src/shell/account/PreferencesSections.tsx`, six mutants on lines 125-130, in `MergeQueueSection`: the shown choice (`save.pending ? requested : (account?.mergeQueueChoice ?? null)`), the followed default (`shown ?? account?.defaultChoice`), `if (!account) return null`, `if (save.pending) return`, and `setRequested(choice)`.
  - `src/shell/ui/ModelPicker.tsx`, four mutants on lines 90, 94, and 99, in `followEntries`: the returned rows, the `id: 'follow'` string, and the divider entry.
  - `src/chat/components/model-rows.ts`, three mutants on lines 243, 246, and 247, in `unmarked`: the `item.kind === 'choice'` check and the `'fast'` and `'label'` case strings.
  - `src/app/account-preference-writes.ts`, one mutant on line 55, which replaces the reply reader of `setMergeQueueChoice` with `() => undefined`.
- **Problem:** At least one mutant is a real gap. A hand check removed `setRequested(choice)` on line 130 of `PreferencesSections.tsx`, and all three tests of `src/shell/account/merge-queue-model.test.tsx` still passed. The test that holds a save picks "Same as default model", so the shown choice is `null` with or without the call. No test holds the save of a real model and checks the trigger while the save runs. The other 13 mutants are not checked by hand yet. Some may change no behaviour. For example, the picker is disabled while it saves, so `if (save.pending) return` may never run.
- **Impact if no action:** A change can break what the Merge queue section shows during a save, or the menu rows of the "Same as default model" mode, and the gate stays green.
- **Root question:** Which of the 14 missed mutants mark behaviour that a test must protect, and what tests protect it?
- **Options:**
  - **A.** Check each mutant by hand against `src/shell/account/merge-queue-model.test.tsx`, `src/shell/ui/ModelPicker.test.tsx`, and the tests of `src/chat/components/`. For each real gap, add a case to the existing test of the requirement. In `merge-queue-model.test.tsx`, hold the save of a real model with `HeldRequests` and assert the trigger while it runs. Record each mutant that changes no behaviour, with its reason, in the pull request. Effort: Small.
  - **B.** Do A, and remove the code of each mutant that changes no behaviour, such as a guard that a disabled picker never reaches. Cost: the code then relies on the picker being disabled. Effort: Small.
- **Left out:** Add the mutation score to the gate. The workflow is report only on purpose, and a new gate needs the user.
- **Wider fix:** None. The review focus of `CLAUDE.md` already asks the reviewer to read the mutation report.
- **Previous examples:** None found.
- **Related:** `plans/follow-ups/preference-saves-cross-after-tab-switch.md` changes how `setMergeQueueChoice` orders its saves. Add the pending-save test before or with that change.
- **Recommendation:** A. It protects the real gaps with tests that already exist.
- **Action:** fix after merge, apply A, because both review fix rounds of the branch are used and the gaps cost little.
