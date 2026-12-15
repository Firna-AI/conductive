# No test asserts the unreadable favourites warning

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-11, from branch `calummoore/merge-queue-session-selection-zaeq`, review round 1, outside the scope: the review found it beside finding 5, which fixed the same gap for the merge queue model.
- **Location:** `accountFavourites` in `worker/app-api/account-data.ts`, with the warning at `:107`. The test "reads the starting favourites when the saved list cannot be read" at `worker/app-api/favourites.test.ts:192-209`.
- **Reason:** The favourites read and its test were on `main` before the merge queue change.

- **Source:** Review. **Category:** Test.
- **Terms:**
  - **Model favourites:** the list of up to five model choices that a member keeps at the top of the model menus. The Worker stores it as JSON in `model_favourites` of `user_preferences`.
  - **Starting favourites:** the list that an account gets when it has no usable saved list, from the Worker variable `CONDUCTIVE_STARTING_FAVOURITES`.
- **Background:**
  - When the stored favourites do not parse as a list of choices, the account read logs `warnWorker({ kind: 'saved_favourites_unreadable' })` and returns `null`, so the account takes the starting favourites. `warnWorker` in `worker/warnings.ts` writes the warning with `console.warn`, as an object with its `kind` and its fixed text from `SIMPLE_WARNINGS` in `worker/simple-warnings.ts`.
  - The test at `worker/app-api/favourites.test.ts:192-209` stores `not json`, `{}`, and `[{"agent":"other"}]` in turn, and checks only that the account then shows the starting favourites.
  - The starting favourites can log warnings of their own, such as `starting_favourites_fallback`. So a test must pick the `console.warn` calls by kind, not count all calls.
  - Other app API tests check a warning with `vi.spyOn(console, 'warn')`, such as `worker/app-api/feedback-quota.test.ts:32`. The test "reads a saved merge queue model that it cannot read as none, with one warning" in `worker/app-api/merge-queue-model.test.ts` checks the warning of the merge queue model in this way.
- **Problem:** No test fails when the warning call goes away, or when it logs another kind.
- **Impact if no action:** Operators can lose the one signal that a stored favourites list is bad, while each account with such a list quietly shows the starting favourites.
- **Root question:** How do the tests protect the warning for a stored favourites list that does not read?
- **Options:**
  - **A.** In the existing test, spy on `console.warn`, and restore the spy at the end. For each stored value, assert one warning call with the kind `saved_favourites_unreadable`, picked by kind. Effort: Small.
  - **B.** Add a unit test of the read function in `worker/app-api/account-data.ts` with a fake row, and assert the warning there. It does not cover the account route that real callers use. Effort: Small.
- **Left out:** A check that each kind of `SIMPLE_WARNINGS` has a test, because a new check needs the user. `plans/follow-ups/simple-warning-kinds-test-check.md` holds it. The assertion can live only at the route test or at a unit test of the read, so A and B are the real approaches.
- **Wider fix:** None here. `plans/follow-ups/simple-warning-kinds-test-check.md` holds the check for the class, and it waits for the user.
- **Previous examples:** The warning `saved_merge_queue_model_unreadable`, whose test the merge queue change added on 2026-12-11. `plans/follow-ups/update-warning-error-field-untested.md`, where update warnings could drop their error unseen.
- **Related:** `plans/follow-ups/simple-warning-kinds-test-check.md`: same class. This warning is one of the kinds that no test names, and A removes it from that list.
- **Recommendation:** A. One assertion in the test that already reaches the fallback through the account route protects the warning.
- **Action:** fix after merge, apply A, because the read and its test were on `main` before the merge queue change.
