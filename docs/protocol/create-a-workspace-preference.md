# Create a workspace: the preference

This doc holds the requirements and the decisions in force for the
preference that chooses how New workspace opens, as the page or as the
dialog. It covers the tabs of Account settings, the New workspaces
section, the save of the choice, and its default. It also covers the
Merge queue section, which follows New workspaces. It belongs to
[Create a workspace](create-a-workspace.md), which covers the rest of New
workspace, the create, the branch, and a failed first start. The terms are
those of the [architecture doc](../architecture.md#terms) and of
[Model favourites](model-favourites.md#terms). A decision
number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. A restack
model decision number names a decision of the change that gives each
restack turn of the merge queue a session and a model of its own, as
[Merge queue: the GitHub stack](merge-queue-stack.md) says.

## Account settings

- [Account settings](settings.md) have five tabs, General, Agents, Preferences, Keyboard
  shortcuts, and Stats, each with its own address. Agents holds the logins
  of Claude and Codex (the user asked on 13 November 2026). General holds
  the other sections of the account.
  [Keyboard shortcuts: the settings tab](keyboard-shortcuts-tab.md) gives
  the fourth tab. [Account stats](account-stats.md) gives the fifth tab.
  The Mac app adds [This Mac](desktop-commands.md#saved-choices) as the
  sixth tab.
- Preferences starts with the Favourites section, which
  [Model favourites](model-favourites.md#the-favourites-section) states.
  The New workspaces section follows, with Model and effort and the choice
  of how New workspace opens (decision 142 of PR #73). The Merge queue
  section comes directly after New workspaces, as
  [The merge queue model](#the-merge-queue-model) says.
- Reason: all the settings of new workspaces then sit together. The
  section on General, with only the new choice on Preferences, was
  rejected, because the user then looks in two places.
- Model and effort also saves fast mode, with the Fast switch of its menu.
  New workspace starts from the saved choice with its fast mode, as
  [Fast mode](fast-mode.md#saved-defaults-new-workspaces-and-automations)
  says.

## The choice

- The choice offers the page and the dialog. Each change saves at once, as
  a change of Model and effort does.
- When a save fails, the choice keeps the saved value, and an error shows
  under it. A toast was rejected, because the error under the choice is
  closer to it.
- The choice belongs to the account. So it applies in each browser and in
  the Mac app.
- Reason: a setting of Account settings that holds in one browser only
  would surprise the user. A choice in the storage of the browser was
  rejected for that reason.
- Without a saved choice, such as for a new account, New workspace opens
  as the dialog. The user asked for the dialog as the default for new
  users on 12 November 2026.
- Each account that existed before that change keeps the page, as its
  saved choice. Reason: the user asked for the new default for new users
  only. A default that also moved the existing accounts to the dialog was
  rejected, because their New workspace would change without their choice.
- A save of the choice saves no model. A user who never chose Model and
  effort keeps the default model and effort of the app.
- An open app uses a choice that the user saved in another browser or in
  the Mac app after its next start, as for Model and effort.
- Reason: a saved copy of that default would hold the model for the user
  when the app changes its default.

## The merge queue model

- The Merge queue section of Preferences holds Model and effort, the
  merge queue model of the member (restack model decision 1 E). Each
  [restack turn](merge-queue-stack.md#restack-turns) of an entry that the
  member queued starts a new session with that model.
- The section line says "How the merge queue rebases the pull requests
  that you add." The [mockup catalogue](../mockups/catalogue-account.md)
  draws the section at `app/account/preferences` and
  `app/account/preferences/merge-queue-model`.
- Reason: the New workspaces section says how the member starts new
  workspaces, and this choice starts no workspace. A row in the New
  workspaces section was rejected for that reason.
- The merge queue model belongs to the account. So it applies in each org,
  in each browser, and in the Mac app, as the saved default does.
- An org setting that an admin chooses was rejected, as
  [Restack turns](merge-queue-stack.md#restack-turns) says.
- The control is the model picker of each composer. Until the member picks
  a model, its trigger reads "Same as default model". A new account starts
  with "Same as default model".
- Its menu starts with a "Same as default model" row, then a line, then
  the rows of [the model menu](model-favourites.md#the-model-menu). A pick
  of that row clears the saved merge queue model.
- Reason: the picker then works as each other model choice does, and the
  way back needs no second control, such as Reset.
- While "Same as default model" is chosen, the menu marks that row and
  shows no Effort row and no Fast row. Reason: the saved default sets
  them.
- A muted line under the picker says that each rebase of the merge queue
  on a pull request that the member added starts a new session with this
  model. It also says that "Same as default model" uses the model for new
  workspaces. The mockups give its words.
- Each change saves at once, with the effort and the fast mode of the
  choice, as a change of Model and effort in New workspaces does.
- When a save fails, the picker keeps the saved choice, and an error shows
  under it, as for [the choice](#the-choice).
- "Same as default model" follows the saved default at each restack turn.
  Without a saved default, it follows the default choice of the app, or a
  favourite when no login of the member serves the agent of that choice,
  as [Restack turns](merge-queue-stack.md#restack-turns) says.
  A saved merge queue model does not change the saved default, and a
  change of the saved default does not change a saved merge queue model.
- The account response of the Worker gives the saved merge queue model as
  `mergeQueueChoice`, or `null` for none. An older app ignores the field.
- `PUT /api/account/merge-queue-model` takes `{ choice }`. A choice saves
  it, and `null` clears it. The route checks a choice as
  `PUT /api/account/default-model` checks one, and its reply gives the
  saved value.
