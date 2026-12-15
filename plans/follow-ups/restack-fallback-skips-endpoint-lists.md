# Restack fallback ignores endpoint model lists

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-11, from `calummoore/merge-queue-session-selection-zaeq` (pull request #739), while it applied Cal's answer on the restack fallback.
- **Location:** `worker/merge-queue/fix-choice.ts:43-58`, `worker/chat/queue-fix.ts:68-90`, `docs/protocol/merge-queue-stack.md` section "Restack turns"
- **Reason:** Only a queuer with no saved model and only an endpoint login meets it, and its fix gets no harder after the merge.

- **Terms:**
  - **Restack turn:** the agent turn that the merge queue sends for each restack of a queued pull request. It starts a new session in the name of the queuer, the member who added the pull request.
  - **Restack fallback:** Cal's answer of 11 December 2026. When the queuer saved no merge queue model and no default, and no login of the queuer serves the agent of the app default, the session takes the queuer's first favourite whose agent has a login of the queuer, with fast mode off.
  - **Endpoint model list:** the last list of models that the Worker read from an own endpoint login or an org endpoint login.
- **Background:** `restackFavourites` reads the saved favourites, or the starting favourites when the queuer saved none, through `accountFavouriteList` in `worker/app-api/account-data.ts`. It skips each favourite whose model the app model list, `CONDUCTIVE_MODELS`, does not hold. The admission in `worker/chat/queue-fix.ts` then takes the first one whose agent has a login of the queuer. The model menus of the app also hide each model that the endpoint model list of their login does not name: the Preferences pickers follow the member's own endpoint list, and a picker for a new session follows the list of the login that the session takes. The Worker applies no endpoint list rule when any session starts. "Restack turns" says that the fallback does not apply the model list of an endpoint login.
- **Problem:** Take a queuer with no saved model and only an own Codex endpoint whose list does not name the first Codex favourite. The restack takes that favourite, although the menu hides it.
- **Impact if no action:** The turn fails with a cause that names the model ID, and the entry then waits for a member.
- **Root question:** Which favourites can the restack fallback take when the queuer's login is an endpoint with a model list?
- **Options:**
  - **A.** Keep the code. The docs already say that only the app model list counts. Effort: Small.
  - **B.** Also skip a favourite whose model the endpoint list of the session's login does not name. Keep the pickers' exceptions: no list read yet, or a list that names none of that agent's app models. Cost: one more D1 read in the fallback, a test with an endpoint login, and a change of "Restack turns". Effort: Medium.
  - **C.** Move the menu's rule for which favourites it shows, with the endpoint lists, to `src/shared/`, and use it in the menu in `src/chat/components/model-rows.ts` and in the Worker. Effort: Medium.
- **Left out:** Refusing such a favourite when it is saved. An endpoint list changes after the save.
- **Wider fix:** C. One rule then decides which favourites the menu shows and which the Worker can take.
- **Previous examples:** None found.
- **Related:**
  - `plans/follow-ups/restack-favourites-read-untested.md`: the same fallback read, for absent and empty favourites lists.
  - `plans/follow-ups/same-as-default-hint-misses-fallback.md`: the helper words about the same fallback.
  - `plans/follow-ups/unoffered-model-choice.md`: what a route does with a choice that cannot run. Its policy can cover this case.
  - `plans/follow-ups/stored-choice-decoder.md`: the readers of a stored choice, which the fallback reads through `accountFavouriteList`.
- **Recommendation:** B. The restack then never runs a model that its login's endpoint does not list. C best protects the codebase.
- **Action:** fix after merge, apply B, because the case is rare and its fix gets no harder later.
