# Restack favourites read lacks absent and empty tests

- **Severity:** Medium. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-11, from `calummoore/merge-queue-session-selection-zaeq` (pull request #739), review round 3, finding 19.
- **Location:** `worker/merge-queue/fix-choice.ts:43-58`, `worker/merge-queue/fix-choice.test.ts`, `worker/app-api/account-data.ts:119-133`, `docs/protocol/merge-queue-stack.md:176-177`, `worker/merge-queue/README.md:117`
- **Reason:** The branch had used both of its review fix rounds, and the current code handles both states correctly.

- **Terms:**
  - **Restack turn:** the agent turn that the merge queue sends for each restack of a queued pull request, in a new session of the queuer, the member who added the pull request.
  - **Favourite fallback:** Cal's decision of 11 December 2026. A queuer who saved no merge queue model and no default, with no login for the agent of the app default, gets the first favourite whose agent has a login, with fast mode off.
  - **Starting favourites:** the favourites of an account that never saved a change to its favourites, from `CONDUCTIVE_STARTING_FAVOURITES`.
- **Background:** `restackFavourites` in `worker/merge-queue/fix-choice.ts` reads the favourites through `accountFavouriteList` in `worker/app-api/account-data.ts`, then skips each favourite whose model `CONDUCTIVE_MODELS` does not hold. `accountFavouriteList` gives the saved list, or the starting favourites when `model_favourites` is null. A saved empty list, `[]`, stays empty, as `docs/protocol/model-favourites-account.md:12` and `:42-43` say. The account API tests check both states at `worker/app-api/favourites.test.ts:41` and `:68` (commit `302f96384`). The restack test at `worker/merge-queue/fix-turns.test.ts:217` saves a custom list, so it reaches neither state.
- **Problem:** No restack test fails when `restackFavourites` gives `[]` for an account that never saved favourites, or gives the starting favourites after the account saved `[]`. Also, two texts of the branch say "the starting favourites when the queuer saved none" (`docs/protocol/merge-queue-stack.md:176-177`) and "else the starting favourites" (`worker/merge-queue/README.md:117`). Both can read as "after the queuer saved an empty list".
- **Impact if no action:** A regression can leave a new Codex-only account's pull request waiting for a login although a starting favourite can run. In production two of the five starting favourites are Codex models (`wrangler.jsonc:42-43`). It can also give a favourite to a member who removed them all.
- **Root question:** How does the suite verify which favourites the restack fallback reads when the list is absent or saved empty?
- **Options:**
  - **A.** In `worker/merge-queue/fix-choice.test.ts`, which already tests `restackChoice` with real storage, test `restackFavourites` with a configured `CONDUCTIVE_STARTING_FAVOURITES` that the model list holds. Check that an absent list gives the starting favourites and that a saved `[]` gives none. Reword the two texts to "when the queuer never saved favourites". Effort: Small.
  - **B.** Test it through a real restack in the queue fixture, with a Claude app default, a Codex starting favourite, and only a Codex login. Check the session's model with no saved list, and the login wait with a saved `[]`. Cost: a change of the shared `queueFixture`, and a split of the 295-line `fix-turns.test.ts`, because lint rejects files over 300 lines. Effort: Small.
- **Left out:** Tests at the account API alone, which leave the restack read untested. A test that each Worker reader of the favourites matches the account reply, which is a test for the class and needs the user. The shared `accountFavouriteList` already removes the class.
- **Wider fix:** None. `accountFavouriteList` already gives one rule for absent and empty lists.
- **Previous examples:** Commit `302f96384` tests the same two states at the account API.
- **Related:** `plans/follow-ups/restack-fallback-skips-endpoint-lists.md`: the same fallback read, for endpoint model lists.
- **Recommendation:** A. It is the lowest level at which both breaks fail, and `fix-turns.test.ts:217` already covers the admission path.
- **Action:** fix after merge, apply A, because both review fix rounds of the branch are used.
