# Saved file lists

Status: the state of each list, the mark of a newer list, the notice of
unavailable changes, and Changes without a saved list after a failed read
are not built yet.
[Milestone 3](../../plans/file-lists-update-coming.md#milestone-3-worker-list-state)
builds the state in the workspace,
[Milestone 4](../../plans/file-lists-update-coming.md#milestone-4-files-store)
reads it in the app, and
[Milestone 5](../../plans/file-lists-update-coming.md#milestone-5-panel)
builds the rest.

This page belongs to [Files and changes](workspace-tools.md#files-and-changes).
It states which copy of All files and Changes a member sees while the
sandbox does not run, while it starts, and after a failed read of the
files. It also states the marks of a list that is not the latest one, and
the state of each list that the workspace keeps for these marks. The terms
are those of the [architecture doc](../architecture.md#terms). A decision
number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. A file list
update decision number, such as file list update decision 1, names a
decision of the change that marks a saved list while a newer list is due.

## The saved copy

- The Durable Object keeps the last tree and the last changes, with their
  omitted totals. So both tabs still show them and their notices while
  the sandbox sleeps and while it starts again.
- Reason: Boat's API can run `git` and read files only while the sandbox
  runs, one request at a time, and with no live updates.

## A newer list is due

- While a newer list of All files or Changes is due, the list shows a mark
  over its saved copy (file list update decision 1 C, 7 December 2026).
- The mark is a small spinner after the name and the count of the tab of
  the list, and a row at the top of the list. The row says "Checking for
  newer files" on All files, and "Checking for newer changes" on Changes.
- The row stands above the summary of Changes and above the notice of a
  limited list, because the newer list can change them too. It has the
  calm style of the notice of a limited list, because nothing failed.
- A screen reader gets the words of the row as a status. The spinner of a
  tab gives the same words.
- The saved rows stay readable under the mark. A press on a row still
  opens its file or its diff. The mark shows on both screen sizes.
- A list is due from the connect of the runner until the runner sends its
  first complete report of that list, as
  [The state of each list](#the-state-of-each-list) says. So the mark also
  shows after the header shows Ready, until the first scan of the runner
  ends.
- Both lists also show the mark while the sandbox starts, and while a
  Resume runs, as [The resume](stop-and-resume.md#the-resume) says. The
  runner has not connected then.
- A Restart of the software keeps the sandbox ready. So during a Restart,
  only the state of each list shows the mark, from the connect of the new
  runner.
- A stopped sandbox and a sandbox with an error show no mark, also while a
  list is due. Reason: no newer list comes until a start.
- A list without a saved copy shows no mark. While the sandbox starts, the
  wait for the sandbox takes the place of that list, as
  [Start steps](workspace-life.md#start-steps) says.
- Reason: members read a saved list as the final list, and the header can
  show Ready before the first scan of a new runner process ends (Cal,
  7 December 2026). All files shows the mark too, because one scan gives
  both lists.
- Cost: the mark also shows for a short time after each new connect of the
  runner, such as after a deploy of the Worker.
- A mark only while the sandbox starts was rejected, because it ends at
  Ready, before that scan ends. A wait in place of the saved lists was
  rejected, because the saved lists can still be read.
- A runner event at the start of each scan was rejected. It changes the
  runner protocol, it adds a stored event for each burst of file changes,
  and the spinner then flickers. A count of the parts of a report was
  rejected, because the parts go out together after the scan. The age of
  the saved copy was rejected, because an age does not say whether a newer
  list comes.

## A failed read

- When the runner cannot read the repository, it sends `files.unavailable`
  (decision 109). The event holds no other data. A failed scan after a
  connect does not stop `runner.ready`, as
  [The agent runner](agent-runner.md#the-agent-runner) says.
- The workspace then marks the file tree as unavailable, and each open tab
  gets the mark. It also marks the latest list of Changes as unavailable,
  as [The state of each list](#the-state-of-each-list) says (file list
  update decision 2 B, 7 December 2026). The changes list keeps its last
  complete report.
- The tree that the workspace serves then carries `unavailable: true`. It
  keeps the entries, the revision, and the omitted entry count of the last
  tree. Before the first complete tree, it has revision 0 and no entries.
- These empty entries mean an unknown tree, not an empty branch.
- Only a complete full tree clears the mark. A tree delta and an incomplete
  full tree keep it.
- After a failed scan, the next scan that succeeds sends a full tree.
- The mark is never a replacement, and it never ends or fails a repair.
- All files then keeps the last tree, and a notice says that the latest list
  is unavailable. Before the first complete tree, All files says that the
  list is unavailable, in place of the tree.
- Changes then keeps its last complete list, and the notice "The latest
  list of changes is unavailable" shows under the lists. It follows the
  notice of All files, in the order of the tabs. Neither notice gives a
  time.
- Before the first complete list of changes, Changes says "The list of
  changes is unavailable" in place of its rows. No notice of Changes shows
  under the lists then.
- The notice of Changes ends at the next complete list of changes, as
  [The state of each list](#the-state-of-each-list) says. While a new
  runner scans, Changes shows the mark of a newer list and this notice
  together, as All files does.
- A limited list keeps its notice of omitted entries or files while its
  latest list is unavailable, and after a
  [failed repair](lost-workspace-updates.md) of the list. The notice of
  that state shows too, each notice in its own place.
- One list shows one notice under the lists. When a list has both a failed
  repair and a failed read, its notice gives the time of the failed
  repair, as
  [Notices of a failed repair](workspace-events.md#notices-of-a-failed-repair)
  says.
- Reason: the user can tell an old or unknown tree from the latest one. A
  failed scan with no mark was rejected, because the tab then shows an old
  tree as the latest one.
- Changes follows the same rules, because one read gives both lists. So
  both lists show the failure of that read in the same way. Changes with
  no notice was rejected for the reason above.
- A failed load with Try again, in place of the rows of Changes without a
  saved list, was rejected. Try again cannot give a list before the
  runner reads the files again.

## The state of each list

- Besides the last report of each list, the workspace keeps a state of
  each list. The state says whether a newer list is due. For Changes, it
  also says whether the latest list is unavailable. The tree keeps its own
  mark of a failed read, as [A failed read](#a-failed-read) says.
- The `hello` of a runner marks both lists as due. Reason: the runner scans
  the repository after each connect, and it sends `runner.ready` after
  that scan.
- These events end the due state of a list:
  - a complete full report of that list. A tree delta and an incomplete
    report do not.
  - `files.unavailable`, for both lists.
  - the `runner.ready` of that connection, for both lists. Reason: the
    runner sends it after its first reports.
  - a failed repair of that list. Reason: no report of that list comes
    until a later scan.
  - a disconnect of the runner, for both lists, when the workspace sees
    it. Reason: a runner that does not come back must not leave a mark
    with no end.
- `files.unavailable` marks the latest list of Changes as unavailable. Only
  a complete full changes list ends that mark. A connect and a disconnect
  of the runner keep it. So Changes can be due and unavailable together.
- Reason: a connect followed by a disconnect before the first scan ends
  gives no newer list. If the mark ended then, Changes would show an old
  list as the latest one.
- The workspace makes a `files.lists` event each time the state of a list
  changes. The event carries the state of both lists. So a later event
  replaces each earlier one, and a reader needs no rule for the order of
  the two lists.
- The workspace stores the event in the order of the events of the
  workspace. So each stream and each full replay carry it. No runner sends
  it.
- Each Files read gives the state of both lists at its cutoff, in its field
  `lists`, as
  [The state of a new tab](workspace-events.md#the-state-of-a-new-tab)
  says.
- A reader treats an unknown value of a state as no state. It refuses no
  event and no read because of such a value.

## Older apps and the previous Worker

- The runners do not change. The state comes from the events that each
  runner already sends.
- An older app ignores the `files.lists` event and the field `lists`, as
  [Older apps](workspace-events.md#older-apps) says. It shows no mark of a
  newer list and no notice of unavailable changes.
- The previous Worker keeps no state of the lists. It sends no `files.lists`
  event, and its Files reads have no field `lists`. Such a read still
  counts, as
  [The state of a new tab](workspace-events.md#the-state-of-a-new-tab)
  says. So with the previous Worker, the lists show the mark only while
  the sandbox starts or a Resume runs, and Changes shows no notice of a
  failed read.
- The state of the lists is part of the state of each Files read. So after
  a change by the previous Worker, a read waits until the workspace
  rebuilds that state from its stored events, as
  [The state of a new tab](workspace-events.md#the-state-of-a-new-tab)
  says.
- The stored events hold no connect and no disconnect of the runner. So a
  rebuilt state can miss a connect or a disconnect that the previous
  Worker saw. The next connect of the runner and its first reports
  correct it.
