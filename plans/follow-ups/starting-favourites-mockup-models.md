# Starting favourites mockup shows old Codex models

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-12, from the second review round of the branch `calummoore/add-new-chat-gpt-models-mf9r`. That branch did not change the starting favourites.
- **Location:** `docs/mockups/src/fixtures/favourites.ts:27-33`, `startingFavourites`. `docs/mockups/src/entries/app/model-favourites/new-account/index.mockup.tsx:11`, the screen description. `wrangler.jsonc:43`, `CONDUCTIVE_STARTING_FAVOURITES`.
- **Reason:** The mismatch was already on `main` before this branch, since pull request #499 changed the production value, so a separate branch fixes it.

- **Terms:**
  - **Starting favourites:** the model menu favourites of each account that never saved its own. `CONDUCTIVE_STARTING_FAVOURITES` in `wrangler.jsonc` gives them, and `docs/deployment/models.md` shows the production value.
  - **Mockup catalogue:** the screens under `docs/mockups/`, the visual spec of the app. The fixtures under `docs/mockups/src/fixtures/` give their sample data.
- **Background:**
  - The production starting favourites are Opus 5.5 High, Opus 5.5 Max, Sonnet 5.5 Medium, GPT-6.2 Sol High, and GPT-6.2 Astra Medium, all with Fast off.
  - The mockup fixture `startingFavourites` holds GPT-6.1 Sol High and GPT-6 Astra Medium for Codex. The screen "A new account" names the same two models in its description, and says that the deployment setting gives this list.
  - Commit `6f58a0e42` (#499) changed the production Codex favourites to the GPT-6.2 models and left the mockup as it was.
- **Problem:** The mockup and its description name Codex favourites that production no longer has, although the description says that they come from the production setting.
- **Impact if no action:** A reader of the visual spec sees old model names, and can copy them into a new screen or test.
- **Root question:** Which Codex models does the "A new account" mockup show as starting favourites?
- **Options:**
  - **A.** Change the fixture and the description to GPT-6.2 Sol High and GPT-6.2 Astra Medium, the production value. Check that the mockup model list holds both models. Effort: Small.
  - **B.** Keep the fixture models, and reword the description so that it calls them sample values that the deployment setting replaces. Effort: Small.
- **Left out:** A mockup that reads `wrangler.jsonc`: the mockups use fixtures by design, and the production value changes with each model release.
- **Wider fix:** B, a structural fix: the description no longer restates a production value, so it does not go stale at the next model change.
- **Previous examples:** `docs/deployment/models.md` said that the Codex starting favourites came "from the newest models", which went stale when GPT-6.3 Astra arrived. The branch `calummoore/add-new-chat-gpt-models-mf9r` reworded it to state the rule.
- **Recommendation:** B. The mockup then stays true at each model release, and its screens need no new model names.
- **Action:** decide after merge, because the choice between the two options decides which side of a mockup and product mismatch is right.
