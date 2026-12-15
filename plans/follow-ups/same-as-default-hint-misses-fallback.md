# Same as default hint misses the favourite fallback

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-11, from `calummoore/merge-queue-session-selection-zaeq` (pull request #739), review round 3, finding 20.
- **Location:** `src/ui/components/settings/mergeQueueModelCopy.ts:14-21`, `src/shell/account/merge-queue-model.test.tsx:93`, `src/marketing/docs/pull-requests.md:237`, `docs/protocol/create-a-workspace-preference.md:94-99`, `docs/mockups/design-model-menu.md:114-126`, `docs/mockups/src/entries/app/account/preferences/merge-queue-model/index.mockup.tsx:11`, `docs/mockups/src/components/settings/MergeQueueModel.tsx:20-22`, `src/shared/account.ts:171`
- **Reason:** The branch had used both of its review fix rounds when the review found it, and the defect is in the wording only.

- **Terms:**
  - **Merge queue section:** the section of Account settings → Preferences where a member picks the model of the sessions that the merge queue starts for each restack.
  - **Same as default model:** the first state and the first menu row of that picker. A pick of it clears the saved merge queue model.
  - **Favourite fallback:** Cal's decision of 11 December 2026. A queuer who saved no merge queue model and no default, with no login for the agent of the app default, gets the first favourite whose agent has a login, with fast mode off. "Restack turns" in `docs/protocol/merge-queue-stack.md` states it.
- **Background:** The helper under the picker says: "Each time the merge queue rebases a pull request that you added, it starts a new session with this model. Same as default model uses your model for new workspaces." The guide at `src/marketing/docs/pull-requests.md:237`, the Preferences protocol doc, the mockups, and the `AccountResponse` comment repeat the second sentence. New workspace keeps the app default, with its Connect notice, for a member who cannot run it.
- **Problem:** For a member with only a Codex login and no saved choices, New workspace offers the Claude app default, but a restack takes a Codex favourite under the fallback. So the second sentence is false in that case. Also, `docs/protocol/create-a-workspace-preference.md:94-95` says "the saved default sets them" for the effort and fast mode of the follow menu. That is wrong for a member without a saved default, where the app default, or a favourite with fast mode off, sets them.
- **Impact if no action:** A member can leave the setting at its default and expect the same model in new workspaces and restacks.
- **Root question:** What do the helper, and each doc that repeats it, say about Same as default model, so that each statement is true also when the favourite fallback picks the model?
- **Options:**
  - **A.** Add one short clause to the second sentence of the helper, for example "…, or a favourite that you can run when you cannot run that model." Align the test text, the guide, the protocol sentence and its reason at lines 94-95, the mockups, and the mockup docs. In the `AccountResponse` comment and the mockup docs, link to "Restack turns" instead of repeating the model order. Effort: Small.
  - **B.** Say that the queue tries the default model first, and link to the fallback in the Pull requests guide from the app and the mockups. Cost: the member leaves the app to read the rule. Effort: Small.
  - **C.** Do A, and show the model of the next restack beside the queued pull request. Cost: a new display that must follow the org's logins. Effort: Medium.
  - **D.** Rename the follow row, for example to "Automatic", and say in the helper what it follows. Cost: about 20 files, and a less clear name for most members. Effort: Medium.
  - **E.** Delete the second sentence, and keep the rule only in the guide. Cost: the name alone keeps the promise. Effort: Small.
- **Left out:** One effective default, so that New workspace also starts from a favourite that the member can run. Cal rejected it on 11 December 2026, because it changes the app default rule on `origin/main`. A line at the setting that names the next restack model, because the default login, and so the fallback, is set for each org, while the setting belongs to the account.
- **Wider fix:** None. The `documentation` skill already requires each copy to follow the recorded behaviour.
- **Previous examples:** `plans/follow-ups/restack-turn-conflict-only-words.md`: earlier words that tied restack turns to conflicts only.
- **Related:** `plans/follow-ups/restack-fallback-skips-endpoint-lists.md`: the same fallback, whose exact rule the clause of A must not contradict.
- **Recommendation:** A. It makes the helper true where the member makes the choice, with no new part.
- **Action:** fix after merge, apply A, because both review fix rounds of the branch are used.
