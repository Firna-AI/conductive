# Automations

This page belongs to [the catalogue](catalogue.md). It gives the child
pages of automations.

`app/automations` lists the automations of Acme, which the Automations link below
New workspace opens. Its child pages:

- `app/automations/empty` has an org without automations.
- `app/automations/automation` has the owner's view of a saved automation,
  with the Capabilities icon in the bar of its prompt box. Under the box, a
  line names the secrets that its runs can use with no question, and the
  hint of its pull request triggers follows. Its child pages: `new` has a
  new automation, whose `org-login` variant has a
  new automation of Priya whose runs use the org login of Acme, from decision
  5 A of the org logins plan, whose `org-models` variant has its open
  model picker without the favourite on Fable 5.1, from decision 3 A, and
  whose `all-models` variant has All models open in the prompt, with the
  list of the agents, from OpenCode decision 9 D. `member` has
  the view of a member, with the secrets of the runs read-only and the pull
  request hint, whose `org-login` variant has the runs of Cal on the org
  login of Acme: "Runs use Acme's Claude login and Cal's GitHub access.",
  `admin` the view of an admin with Turn off and Delete and the secret of
  the runs of Priya read-only, `owner-left` an
  automation that moved, turned off, to Cal, the admin who got the
  workspaces of a member who left, `turned-off` an automation that turned
  off after three runs in a row failed, and `delete` the question that
  Delete asks first, because a deleted automation cannot come back. The first
  four were saved states of the page. They moved into their own folders
  and kept their paths, so the page shows only its canonical screen.
  `capabilities` has the Capabilities control of the owner open, with two
  secrets checked for each run workspace and the pull request hint, from
  automation capabilities decisions 1 A to 3 A. A phone opens the control
  as a sheet.
  `unavailable` has the page of an automation that the org no longer has,
  because it was deleted or the address is wrong, with Open Automations.
  `not-loaded` has the page after the read of the automation failed, with
  the load failure of the other lists of the app and Try again. The
  `read` state of the automation screen draws both. `repository-removed` has
  an automation that turned off when an admin removed its repository from the
  chosen repositories of Acme. While Acme does not choose that repository,
  the notice names it, for Cal and, in the `member` variant, for Priya.
  The `chosen-again` and `chosen-again-member` variants have the automation
  after an admin chose the repository again: it stays off until Cal turns
  it on, and the notice names no repository, because the page cannot tell
  that repository from another one that Cal saved.
- `app/automations/triggers` has the open Add trigger menu. Its child page
  `app/automations/triggers/schedules` has the Hourly, Daily, and Weekly
  editors with the time zone, and a custom cron that the form refuses.
  Its child page `app/automations/triggers/author-filter` has the author
  filter of a pull request trigger: Author is with the entry Members of
  Acme and a bot, the suggestions that offer that entry, and a login that
  the save refused.
- `app/automations/runs` has the newest 50 runs, in each state of their
  workspaces, with Show older runs at the end. Its variants have a failed
  run for each cause, skipped runs, and, as `saved` and `run-now`, the
  automation of the flow before and after Run now. In `failed`, a run that a
  check failed has no workspace, and a run whose first start or first
  turn failed opens its workspace. A phone shows a saved automation in two
  tabs, Automation and Runs. These pages open on the Runs tab, except
  `saved`.
- `app/automations/run-workspace` has the workspace of a pull request run,
  its start, and the workspace of a run of Run now. Its `start-failed`
  and `turn-failed` variants have the workspaces of the two failed runs
  of `app/automations/runs/failed` that kept their workspaces: a first start
  that failed, with Try again in the bar, and a first turn that failed,
  with Try again in the chat. It draws the workspace screen with its `run`
  state, which no other workspace page sets. The base branch of a pull
  request run is the head branch of its pull request, so its bar names
  that branch, and Changes lists only the work of the run. The run of Run
  now keeps `main`.
