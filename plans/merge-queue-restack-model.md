# Merge queue restack model

Status: Active. On branch `calummoore/merge-queue-session-selection-zaeq`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

When a restack of the merge queue meets a conflict, the queue sends one
agent turn as the queuer. Today that turn goes to the newest open session of
the workspace and uses the model of that session
(`fixSession()` in `worker/chat/queue-fix.ts`, decision 314 in
[Restack turns](../docs/protocol/merge-queue-stack.md#restack-turns)). So
the model depends on which session is newest, the restack prompt joins an
unrelated chat, and the queue waits with `open-session` when every session
is closed.

The change gives each member a **Merge queue model** in Account settings →
Preferences, beside the default model of new workspaces. Each restack turn
starts a new session of the workspace with the queuer's merge queue model.
Without a saved merge queue model, the session takes the queuer's default
model, then the app default. The change does not cover an org setting for
the model, or a model choice on Add to merge queue.

## Decisions

- **Decision 1 (Cal, 10 December 2026): E.** Each member chooses a merge
  queue model in Account settings → Preferences. Each restack turn starts a
  new session with the queuer's merge queue model.
  - Cal's first message asked for "a new session based on a default model
    selected in org preferences".
  - Rejected: A, no change, because the model stays random.
  - Rejected: B, a new session with the queuer's default model, because Cal
    wants a model other than his default.
  - Rejected: C, an org setting that an admin chooses. The turn spends the
    queuer's login, so the queuer chooses its model. An org choice can also
    name an agent that the queuer has no login for.
  - Rejected: F, a model choice on each Add to merge queue, because each add
    then needs one more choice and the queue entries need a migration.
  - Left out: D, one reused "Merge queue" session in each workspace, because
    Cal asked for a new session for each restack.

## Design calls

My calls, 10 December 2026:

- The queue still sends a restack turn only while no session of the
  workspace runs a turn. Reason: two agents on one branch at once clash in
  the same working copy.
- The new session takes the title `Restack #<pull request number>`. Reason:
  members then see why the session exists, and an automatic title from the
  fixed prompt says less.
- The new session takes the fast mode of the saved merge queue model. With
  the fallback to the default model, it takes the fast mode of that default,
  as automations do.
- The session runs on the queuer's default login for the agent of the
  chosen model. When the queuer has no login for that agent, the queue waits
  with the existing `agent-login` state. Reason: a quiet switch to another
  model would ignore the member's choice.
- The Worker stops producing the `open-session` wait. The type and the
  readers keep the value, so a stored projection of the previous Worker
  still reads.
- The merge queue model is stored in new nullable columns of
  `user_preferences`. No row change means no saved choice. Reason: the
  previous Worker ignores the new columns, so the migration keeps it
  working.
- The Preferences row starts as "Same as default model". The member can
  pick a model, and can go back to "Same as default model". The mockup
  milestone settles the control.

My calls from the mockups, 10 December 2026:

- The control is the model picker of every composer, under Model and
  effort. Its trigger reads "Same as default model" until the member
  picks a model. Its menu starts with a "Same as default model" row above
  a line, then the favourites, All models, Effort, and Fast. A pick of
  that row clears the saved model. Reason: one control works as every
  model choice does, and the way back needs no second button, such as
  Reset.
- While "Same as default model" is chosen, the menu marks that row and
  shows no Effort and no Fast. Reason: the default model sets them. The
  mockups draw the menu only over a saved model.
- A muted helper line under the picker says "The merge queue starts a
  session with this model to resolve a conflict for you." On a phone the
  picker and the line go under the label, as the choice of New workspace
  does.
- The row stays in the New workspaces section, as decision 1 says, and
  the section keeps its title and its line "How you start new
  workspaces." Problem: the merge queue model does not start a new
  workspace. Reason to keep it: the row sits beside the default model
  that it falls back to, and the helper line names the merge queue.
- Replaces the call above. The orchestrator's call, 10 December 2026:
  the merge queue model moves to its own Preferences section, "Merge
  queue", directly after New workspaces. Its line says "How the merge
  queue resolves a conflict for you." The row label is "Model and
  effort", with the same picker and the same "Same as default model"
  first row. The helper line says "A rebase conflict starts a new session
  with this model. Same as default model uses your model for new
  workspaces." Reason: the New workspaces section says how you start new
  workspaces, and this setting does not start a workspace.
- The restack session opens at the end of the tab row. It does not take
  the shown tab, as [The tab row](../docs/protocol/tab-row.md) says for a
  session that another member starts. The mockups show it after a member
  opened it. Its composer shows the merge queue model of the queuer.
- Resolve conflicts, pressed in the restack session after the turn of the
  queue, sends its prompt in that session, as the `rebase` state of the
  queued workspace mockup shows.

My calls from the docs and the Worker, 11 December 2026:

- The Worker reads the queuer's model in the merge queue's workspace
  object and passes it to the restack admission, as it passes the sender.
  Reason: the chat code needs no database access, and the stored queue
  data and the queue-to-workspace call keep their shape.
- The account response field `mergeQueueChoice` is optional in the shared
  type. Reason: older account fixtures and an older Worker during a deploy
  do not have it, as for `defaultLogins`.
- The migration adds no constraint checks. Reason: new rejections need the
  user's approval, and the reader treats a bad row as no saved choice and
  logs `saved_merge_queue_model_unreadable`.
- A saved merge queue model that the app no longer lists runs as saved,
  as the saved default does. Reason: the same rule as the saved default,
  and no new rejection.
- The command palette gets no Merge queue row. Reason: no doc asks for it,
  and Preferences is one click away.
- The public guides, the deployment doc of the models, and the Worker
  READMEs restate the new rules. The legal pages needed no change: they
  say that the queue sends turns as the queuer on the session's login,
  which stays true.

My calls from the Preferences UI, 11 December 2026:

- A failed save shows "The model wasn't saved. Try again." under the
  picker, between the picker and the helper line. Reason: the mockups show
  no error state, and the words follow the other Preferences errors.
- While the picker follows the default model, a pick in All models takes
  the effort of the default model. A pick of a favourite takes the effort
  and fast mode of that favourite.
- An account reply without `mergeQueueChoice` reads as `null`, so a reply
  of the previous Worker works.
- The app `ModelPicker` gets optional `name` and `follow` props, and the
  menu rows get a `follows` option. The mockup pickers stay in the
  mockups, because they use Mokly wrappers and their styles are already
  shared.

Contract owners:

- [Merge queue: stack](../docs/protocol/merge-queue-stack.md#restack-turns).
- [Create a workspace: the preference](../docs/protocol/create-a-workspace-preference.md#account-settings).
- [Fast mode](../docs/protocol/fast-mode.md).
- The public guide [Pull requests](../src/marketing/docs/pull-requests.md).

## Milestone 1: Mockups

Tags: mockup

Depends on: none

The Preferences tab shows the merge queue model under New workspaces. A
queued workspace shows the new restack session in its session tabs.

- [x] Add the Merge queue model row to the Preferences mockup, with its
      "Same as default model" state, a saved model, and the reset.
- [x] Show a `Restack #<number>` session in the session tabs of a queued
      workspace mockup.
- [x] Run `npm run mockups:check`. Smoke-test the changed pages.
- [x] Update the design and the TODOs of this plan for each problem that
      the mockups show.

Evidence: `.context/merge-queue-restack-model/` holds the check log and
the screenshots.

## Milestone 2: Documentation and protocol

Depends on: 1

- [x] Update [Restack turns](../docs/protocol/merge-queue-stack.md#restack-turns):
      a new session for each restack, its model, title, and login, and no
      `open-session` wait. Give the section a status line for Milestone 3.
- [x] Add the Merge queue model to the Preferences text of
      `docs/protocol/create-a-workspace-preference.md`, and to the saved
      defaults of `docs/protocol/fast-mode.md` if it lists them.
- [x] Read every public guide and both legal pages in full. Update each
      sentence that restates the changed facts, such as line 216 of
      `src/marketing/docs/pull-requests.md`.

## Milestone 3: Worker

Depends on: 2

- [x] Add a migration with nullable `merge_queue_agent`,
      `merge_queue_model`, `merge_queue_effort`, and `merge_queue_fast`
      columns on `user_preferences`.
- [x] Return the saved merge queue choice, or `null`, in the account
      response. Add a save route that sets or clears it, with the checks of
      the default model route.
- [x] Change `acceptQueueFix` to create a new session with the queuer's
      merge queue model, then the default model, then the app default. Keep
      the `active-turn` and `agent-login` waits and the receipt.
- [x] Tests for the route, the fallback order, the new session, its title,
      and a replay of the same message ID.
- [x] Update the READMEs of `worker/chat/` and `worker/app-api/` where they
      describe the restack or the account routes.

## Milestone 4: Preferences UI

Tags: ui

Depends on: 3

- [x] Add the Merge queue section after New workspaces to
      `src/shell/account/PreferencesSections.tsx`, with the save and the
      reset, as the mockup shows.
- [x] Move the words of the section from
      `docs/mockups/src/components/settings/mergeQueueModelCopy.ts` and its
      styles from `MergeQueueModel.module.css` beside it to
      `src/ui/components/settings/`, as the
      [UI README](../src/ui/README.md) says. Give the app's `ModelPicker`
      the "Same as default model" trigger and first menu row.
- [x] Add the save to `src/app/account-preference-writes.ts` and the dev
      account routes. Read `mergeQueueChoice` in `readAccount` of
      `src/app/api/read-core.ts`. The Worker route is
      `PUT /api/account/merge-queue-model` with `{ choice: AgentChoice | null }`.
- [x] Tests for the section, the save, a failed save, and the reset.
- [x] Remove the status lines that link Milestone 4 from
      `docs/protocol/create-a-workspace-preference.md`,
      `docs/protocol/fast-mode.md`, and `docs/protocol/model-favourites.md`.
- [x] Check the row in a browser and save a screenshot under `.context/`.

Evidence: `.context/merge-queue-restack-model/ui/` holds the logs and the
screenshots.

## Milestone 5: Verification, commit, review, and pull request

Depends on: every other milestone

- [ ] Run the targeted tests and the complete gate named in `CLAUDE.md`.
- [ ] Commit with Conventional Commits and push the branch.
- [ ] Review the complete local diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request as the `finish-work` skill says. Its
      description into `main` starts with the `Needs an answer before
      merge` section. It also gives the decisions and the design calls of
      this plan with their dates, a permalink to this plan, and the
      follow-up items that the change adds.
