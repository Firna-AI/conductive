# Restart

This doc holds the requirements and the decisions in force for Restart in
the workspace header, which restarts the whole cloud computer cold. It
also covers the automatic restart, which the Worker starts by itself for
an agent runner that stays away, and which restarts only the app's own
software in a running sandbox. It belongs to
[Life of a workspace](workspace-life.md#restart-the-software). The terms
are those of the [architecture doc](../architecture.md#terms). A decision
number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. A terminal
tabs decision number names a decision of the change that adds terminal
tabs to the Terminal tool, as [Terminal](terminal.md) says. A services
decision number names a decision of the change that adds services, as
[Services](services.md) says. An instabox decision number names a
decision of the change that adds Instabox as the third sandbox provider,
as [Workspaces and sandboxes](workspaces-and-sandboxes.md) says.

## Restart

- The state in the workspace header opens a menu with Restart, while the
  workspace is ready, working, needs input, or finished with unread output.
  On a phone the menu opens as a sheet. Cal asked for it on 16 November
  2026.
- The other states, and a read-only workspace, show the state as plain
  text. Reason: Starting already restarts, and the stopped and the error
  states keep their Resume and Try again bars.
- The menu has one Restart. Its note says "Ends every program and
  service, installs updates, then starts the cloud computer again with
  your files." The words name no provider, so that they stay true on
  each provider.
- Restart restarts the whole cloud computer cold (instabox decision 10 A,
  chosen by Cal on 8 December 2026). It is a cold stop of the sandbox,
  then a start, as
  [Memory stops and cold stops](stop-and-resume.md#memory-stops-and-cold-stops)
  says. The start that follows always boots cold, also on a provider that
  can keep memory.
- So Restart ends every process in the sandbox. It ends each agent turn,
  each process that an agent started, the shell of each terminal with its
  commands, and each [service](services.md#lifetime) with its definition,
  its log, and its record. It keeps the files, the agent sessions, and the
  chat.
- Reason: a member gets a fresh cloud computer with one control, also
  after a memory stop kept the programs for a long time. Restart only of
  the app's software, one Restart with a checkbox for a cold restart, and
  a second item "Restart computer" beside that Restart were rejected,
  because one reset control is enough.
- For Restart, instabox decision 10 A replaces Cal's decision 1 A of
  16 November 2026, which restarted only the agent runner, the preview
  relay, and the terminal service and kept the shells of the terminals. It
  also replaces the rule of services decision 19 A that Restart keeps each
  service. The [automatic restart](#automatic-restart) keeps those rules.
- Restart uses a start of the provider. Each such start counts toward the
  starts that the orgs of its provider account share, as
  [The provider](workspaces-and-sandboxes.md#the-provider) says.
- The start that follows is a resume. It gives the sandbox the settings of
  the org, its env vars, and the app's own variables, as each resume does.
  It runs the startup script, as
  [The startup script](startup-script-and-env-vars.md#the-startup-script)
  says. So Restart applies each saved setting of the org, such as a
  changed env var or a changed trust choice of the skills repository.
- That start keeps the start kind `resume` on the wire, with an optional
  field that marks a fresh start. Reason: older apps accept only `create`
  and `resume`. An app that does not know the field shows the start as a
  resume.
- Its start steps say "Ending every program", "Starting fresh with your
  files", and "Applying your startup script", as
  [Start steps](workspace-life.md#start-steps) says.
- Before the stop, the sandbox downloads the newest release of the
  [sandbox software](sandbox-software.md#updates), with a limit of 60
  seconds (Cal's decision 2 B of 16 November 2026). The start that follows
  then applies it.
- When that download fails, a toast says "Couldn't check for updates." with
  "The restart uses the installed software." The restart goes on with the
  installed release. Reason: a member who presses Restart usually wants
  the newest fix, and a failed download must not block the restart.
- The start runs the newest installed release of each part of the sandbox
  software, also the terminal service. So the workspace then offers
  terminal tabs when the new terminal service opens several shells, as
  [Older software](terminal.md#older-software) says.
- Every member of an org that is not suspended can restart a workspace
  whose owner is not suspended. Reason: a restart keeps the files and the
  chat, as a resume does.
- Restart always asks first, with "Restart the cloud computer?" The
  question says that Restart ends every program, service, and terminal
  command, and any agent turn, for everyone in the workspace.
  It also says that the files and the chat stay. Cancel changes nothing.
- Reason: Restart ends the programs of every member of the workspace.
- The question shows also while an agent works, and it does not refuse
  the restart then. Reason: a restart is a main way out of a stuck turn.
- The header and the row show Starting from the confirmation until the
  runner is ready again.
- An open terminal tab disconnects while the workspace shows Starting,
  and it offers Reconnect. Reconnect works again when the runner is ready,
  and it opens a new shell, as after each cold stop. Previews and the
  activity of the workspace also pause in that time. Cal chose this on
  16 November 2026, as option A of review item 2 of the Restart change.
- Terminal access during a restart was rejected for now, because it needs
  a stored restart flag and a migration. A tab that reconnects by itself
  after a Restart was rejected for the same choice. This holds only for a
  Restart: a connection that drops with no close of the server connects
  again once by itself, as [Terminal](terminal.md) says.
- The start after Restart has the time limit of each start, as
  [Time limits of builds and starts](workspace-life.md#time-limits-of-builds-and-starts)
  says.
- When the stop or the start of Restart fails, the workspace shows the
  error state with "The cloud computer didn't restart. Try again." Try
  again resumes the workspace, as after each failed start. Two failures
  keep their own words, as for each start: a start that passes its time
  limit, and a resume that the provider refuses for good, as
  [The line](disk-line.md#the-line) says. Reason: a refused resume needs
  an operator, so Try again cannot help.
- The Worker refuses a restart of a workspace in another state with HTTP
  409 and the error code `workspace_not_running`. The app shows the
  refusal in a toast: "Couldn't restart the cloud computer."

## Automatic restart

- The Worker restarts the software of a running sandbox by itself when its
  agent runner stays away while a message waits for it (Cal's decision of
  20 November 2026). This is the automatic restart.
- The runner is away from the moment that its connection to the Worker
  closes until it is ready again. That time is one away period.
- The Worker starts an automatic restart only when all of these hold:
  - A message waits for the runner in a session of the workspace.
  - The provider shows the sandbox as running.
  - The runner has been away for at least 3 minutes.
  - The oldest waiting message has waited for at least 1 minute.
  - No Restart, start, Continue, or repository change runs.
  - The state of the workspace allows a Restart, as [Restart](#restart)
    says.
  - The org and the owner of the workspace are not suspended.
- Reason: a waiting message must not wait with no end and no notice.
- A fix only in the runner, with no automatic restart, was rejected.
  Reason: it covers one cause, and a runner can also go missing in other
  ways.
- Reason for the two times: an
  [install at idle](sandbox-software.md#installs-at-idle) takes seconds,
  and the runner tries to connect again every second. So only a stuck
  runner stays away for 3 minutes.
- A running turn alone does not start an automatic restart. Reason: a
  runner that lost its connection can still run that turn, and a restart
  stops it.
- The automatic restart needs no action of a member, and it asks no
  question. It restarts only the app's own software, and it keeps the
  sandbox running (instabox decision 10 A keeps it as it is):
  - The header and the row show Starting until the runner is ready again.
  - The sandbox first downloads the newest release, with a limit of 60
    seconds. When that download fails, the app shows no toast, and the
    restart goes on with the installed release.
  - The Worker then restarts the agent runner, the preview relay, and the
    terminal service (Cal's decision 1 A of 16 November 2026, and terminal
    tabs decision 6 B). It does not stop or resume the sandbox, so it uses
    no start of the provider.
  - Each running turn ends, and so does each process that an agent started
    under the runner.
  - The shells of the terminals and the commands in them keep running. An
    open terminal tab disconnects while the workspace shows Starting, and
    its Reconnect attaches to the same shell.
  - Each [service](services.md#lifetime) keeps running, because it runs
    outside the unit of the runner.
- Reason for the download: a newer release can hold the fix of a broken
  release.
- When only the restart of the terminal service fails, the automatic
  restart still succeeds. The terminals stay as they were until a later
  restart or start. Reason: the agents and the previews work again, and a
  failed download also lets the restart go on.
- The automatic restart fails when the restart of the software fails, or
  when the runner is not ready 3 minutes after it began. The workspace
  then shows the error state with "The software didn't restart. Try
  again." Reason: the automatic restart restarts only the app's software,
  so the words of a failed Restart, which name the cloud computer, do not
  fit it.
- The Worker starts at most one automatic restart in each away period.
  After a failed automatic restart, a member uses Try again. Reason: a
  broken release must not restart in a loop, and the error state tells
  the members.
