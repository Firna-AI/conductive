# The Preferences not-saved words are copied

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-11, from branch `calummoore/merge-queue-session-selection-zaeq`, review round 1, outside the scope: the check of finding 6 found it.
- **Location:** `choiceNotSaved` at `src/shell/account/PreferencesSections.tsx:32` and `docs/mockups/src/components/settings/PreferencesSections.tsx:24`. `changeNotSaved` at `src/shell/account/FavouritesSection.tsx:36` and `docs/mockups/src/components/settings/FavouritesSection.tsx:30`. The pattern: `src/ui/components/settings/mergeQueueModelCopy.ts`.
- **Reason:** Both copies of each sentence were on `main` before the merge queue change, which added its own words in a shared copy module.

- **Source:** Review. **Category:** Code structure.
- **Terms:**
  - **Copy module:** a module under `src/ui/components/` that exports the user-facing words of a part, so that the app and the mockups import the same words. `src/ui/components/settings/mergeQueueModelCopy.ts` and `src/ui/components/operator/stopTimeCopy.ts` are examples.
- **Background:**
  - The Preferences tab of Account settings shows an error under a control after a failed save. The choice of how New workspace opens shows "The choice wasn't saved. Try again.". The Favourites section shows "The change wasn't saved. Try again.".
  - The mockups in `docs/mockups/` are the visual spec. They import shared parts and words from `src/ui/`, as `src/ui/README.md` says.
  - The Merge queue section takes its words, also "The model wasn't saved. Try again.", from `src/ui/components/settings/mergeQueueModelCopy.ts`, and the app and the mockup import them from there.
- **Problem:** The app and the mockups each define `choiceNotSaved` and `changeNotSaved` as a string of their own, so each sentence has two copies.
- **Impact if no action:** A change of the words in one place leaves the other place with the old words, and the visual spec and the app drift apart unseen.
- **Root question:** Where do the app and the mockups take the words of the Preferences save errors from?
- **Options:**
  - **A.** Move each sentence to a copy module under `src/ui/components/settings/`, such as one for Preferences and one for Favourites, or add them to an existing copy module of the part. Import them in the app and in the mockups. Effort: Small.
  - **B.** Add one shared function that builds a not-saved sentence from the name of the thing, such as "The choice" or "The change", and use it for every not-saved error of the settings. It changes other screens too, and their words differ today. Effort: Medium.
  - **C.** Change nothing. Effort: Small.
- **Left out:** A test that compares the app words with the mockup words, because a test for a whole class needs the user, and A removes the copies.
- **Wider fix:** None. The `product-ui` skill and the UI README already say that the app owns the shared words and that the mockups import them.
- **Previous examples:** `plans/follow-ups/automation-note-words-two-copies.md`, `plans/follow-ups/choose-repositories-text-copied.md`, and `plans/follow-ups/settings-command-words-shared.md`.
- **Related:**
  - `plans/follow-ups/inline-save-error-copies.md`: same lines in both `FavouritesSection.tsx` files. That item moves the markup of the error line to the shared part `InlineError`, and this item moves its words. Do both in one branch, or keep the change of the other when the second lands.
  - `plans/follow-ups/preference-saves-cross-after-tab-switch.md`: same file, `src/shell/account/PreferencesSections.tsx`, at other lines. That item orders the preference saves.
- **Recommendation:** A. It removes both copies with the pattern that the Merge queue section already uses.
- **Action:** fix after merge, apply A, because both copies were on `main` before the merge queue change.
