# Startup script and env vars

This doc holds the requirements and the decisions in force for the
startup script and the env vars of an org in each sandbox. It covers who
changes them, when the startup script runs, the values that a sandbox
gets, and what a memory resume applies. It belongs to
[Workspaces and sandboxes](workspaces-and-sandboxes.md#startup-script-and-env-vars).
[Memory stops and cold stops](stop-and-resume.md#memory-stops-and-cold-stops)
states which stops keep memory. The terms are those of the
[architecture doc](../architecture.md#terms). A decision number names a
dated record, as [Decision numbers](../architecture.md#decision-numbers)
says. An instabox decision number names a decision of the change that adds
Instabox as the third sandbox provider, as
[Workspaces and sandboxes](workspaces-and-sandboxes.md) says.

## Who changes the settings

- Only an admin changes the install script, the startup script, the env
  vars, and the repositories (decision 57). Other members see them
  read-only.
- Only an admin changes the skills repository and its trust choice, as
  [The Skills section](org-skills.md#the-skills-section) and
  [Who changes the choice](org-skills-trust.md#who-changes-the-choice)
  say.

## The startup script

- The startup script runs in the sandbox of each workspace at each start
  and at each resume.
- At a memory resume, the startup script runs again only when no program
  that its last run started still runs (instabox decision 9 E).
- Reason: a program of the script never starts twice, and a script whose
  programs ended runs again.
- A run at every resume, a skip at every memory resume, a cold boot for a
  changed script, and a variable that tells the script whether memory was
  kept were rejected.
- When the saved script changed since its last run, a memory resume first
  stops each program that is left from that run. It then runs the new
  script. So a changed script applies at the next start or resume of each
  workspace.
- The Cloud computer tab says that the startup script runs in the cloud
  computer of each workspace when it starts or resumes, unless its
  programs still run (instabox decision 12 B). The earlier words, which
  said that it runs at each start and resume, were rejected.
- Bash runs the startup script.
- The startup script starts in the folder of the workspace's repository
  (decision 94).
- [Folder variables](repository-folders.md#folder-variables) says which
  scripts get the variable of each repository folder.

## Env vars

- Each sandbox gets the org's env vars at create and at each resume
  (decision 17). A changed value applies at the next start. A memory resume
  is such a start, as [A memory resume](#a-memory-resume) says.
- The note of the env vars on the Cloud computer tab says that changes
  reach the programs that start after the next start or resume. It also
  says that programs that kept running keep their old values (instabox
  decision 12 B).
- The earlier note, which said that changes apply at the next start, and
  a mark on each service that started before the last change were
  rejected.
- The app's own variables replace an org env var with the same name.
- The sandbox gets no org env var with the name of a value that the agent
  runner gives each agent process for its turn. These are the turn ID and
  the four Git author variables of
  [Commit author](github-tokens.md#commit-author) (decision 233). Reason: a
  shell that loads the sandbox's variables again would then replace the
  values of the turn.
- Builds and refreshes get none of the env vars, and no saved snapshot
  holds them. Reason: a saved snapshot keeps every file.
- The app gives each sandbox its values itself, because every sandbox
  starts with no secrets of its provider account.
- [Access and security](tokens-and-secrets.md#secrets-that-users-enter)
  says how the app keeps the values.

## A memory resume

- A memory resume gives the sandbox the env vars of the org and the app's
  own variables again, as each resume does (instabox decision 7 G).
- A memory resume never boots cold for a changed setting. The programs
  that agents started keep running.
- The app's own software reads its settings again in place. So a changed
  setting of the org, such as the skills repository or its trust choice,
  reaches it at the resume.
- A runner that cannot read its settings in place gets a restart of the
  app's own software at a memory resume, as the
  [automatic restart](restart-the-software.md#automatic-restart) does.
  That restart ends the programs that agents started under the runner, as
  each restart of the runner does. Reason: older runners still get the new
  settings.
- Each program that starts after the resume gets the new values. Examples
  are a new agent command, a new run of a service, and a new terminal
  shell.
- A program that kept running through the stop keeps the values of its own
  start. Reason: a running program keeps its environment, and the app
  cannot change it.
- The output filters hide the secret values of every start since the last
  cold boot, as
  [Secrets that users enter](tokens-and-secrets.md#secrets-that-users-enter)
  says. Reason: a program that kept running can still print an old secret
  value.
- A restart of the app's software at each memory resume, a cold boot when
  the env vars or another start setting changed, and a weekly cold boot
  were rejected. Reason: the programs that run must stay.
- A member who wants a fresh cloud computer uses
  [Restart](restart-the-software.md#restart) in the workspace header. It
  stops the cloud computer cold, and the start that follows applies every
  saved setting and runs the startup script (instabox decision 10 A).
