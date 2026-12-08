# Repository watch

This page belongs to [Files and changes](workspace-tools.md#files-and-changes).
It states how the agent runner watches the repository for changes. It
covers the watch after a restore, the folders that the runner cannot read,
and a watch that fails. The terms are those of the
[architecture doc](../architecture.md#terms).

## The watch

- The agent runner watches the repository, so that All files and Changes
  update live. It reports both lists, as [File reports](file-reports.md)
  says.

## After a restore

- After a start from a saved snapshot, the runner watches the live
  repository folder again when the app sees the end of the restore, and it
  scans the repository once. It uses the same signal as the terminal, as
  [The shell](terminal-shell.md#the-shell) says.
- Reason: a watch made before the restore ends stays on the old view of the
  disk, so the lists stop updating. A file that the provider writes inside
  the sandbox at the end of its restore was rejected, because the provider
  does not document it and can change it. A timer that compares the
  identity of the folder was rejected, because the app already has a
  documented signal for the end of the restore.

## Folders that the runner cannot read

- The runner skips each folder of the repository that it cannot read when
  it starts to watch that folder. It logs a warning for the folder, and it
  keeps running.
- A change inside a skipped folder, or below it, can miss the live update
  of both lists.
- Reason: a lasting failure must not stop the runner, for the reason that
  [The agent runner](agent-runner.md#the-agent-runner) gives for a failed
  read. A report of the skipped folders to the app was rejected, because
  it needs a new runner message and new app text (Cal, 2 and 7 December
  2026).
- The runner tries each skipped folder again about every 30 seconds. When
  it can read the folder again, it watches the folder again and scans the
  repository once.
- It logs one warning for each skipped folder, not one for each try.
- These rules hold also when the skipped folder is the repository folder
  itself.
- Reason: a permission repair then brings the live updates back without a
  restart, also for the repository folder (Cal, 7 December 2026).
- A retry only when a change event names the skipped folder was rejected.
  A repair does not always send such an event, and a skipped repository
  folder then needs a watch outside the repository.
- Timed scans while a folder has no watch were rejected. They repeat the
  cost of a scan, and each scan can fail while a file that Git lists is
  below the folder.
- The skip alone sends no `files.unavailable`. A failed scan keeps its own
  rule, as [Files and changes](workspace-tools.md#files-and-changes) says.

## A watch that fails

- When the watch fails, for example because the limit of file watches of
  the cloud computer is full, the runner keeps running.
- This holds also when the watch fails at the start of the runner. A watch
  error never stops the runner.
- The runner then scans the repository about every 30 seconds, so both
  lists still update, later than with a watch. At each such scan, it tries
  the watch again.
- When the watch works again, the timed scans stop.
- It logs one warning when the watch fails, not one for each try.
- Reason: a watch error at the start of the runner repeats at each
  restart. An exit on that error then keeps the workspace in the starting
  state (Cal, 7 December 2026).
- A retry of the watch alone, with a limit on the tries, was rejected,
  because a full watch limit fails again. The lists also stay old during
  the tries. A partial watch with a warning was rejected, because a change
  in a folder without a watch shows only when another change starts a
  scan.
