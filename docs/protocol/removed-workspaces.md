# Removed workspaces

This page belongs to [Life of a workspace](workspace-life.md), which
covers the archive and the restore of a workspace. It holds the
requirements and the decisions in force for an archived workspace after
the end of its Restore: its removal from the list, the data that the app
deletes and keeps, the direct links that still open it, and its bar. The
terms are those of the [architecture doc](../architecture.md#terms), such
as the stored picture. A decision number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. A
stored-picture decision number names a decision of the change that keeps
a stored picture of each chat picture.

- An archived workspace is removed when its Restore ends, 14 days after
  the Archive (decision 518). It then leaves the workspace list, the count
  of the Archived group, and each group of the command palette.
- Reason: the Archived group then does not grow with no end. The removal
  loses only the sandbox and the stored pictures of the chat, which are
  copies of picture files that live no longer than the files in the
  sandbox. All other data stays, as the next item says.
- The app deletes only the sandbox of a removed workspace and the stored
  pictures of its chat, as [Archive](workspace-life.md#archive) says. It
  keeps all the other data: the record of the workspace, the chat history
  of its sessions, and the record of each file attached to its messages.
  They stay until the org is deleted, as [Delete org](delete-org.md) says.
- The app stops serving the stored pictures of the workspace at the end of
  its Restore (stored-picture decision 2 B). This holds for the stored
  pictures of answers and of attached images, also without a kept
  sandbox. So the chat of a removed workspace shows each image of an
  answer as its label, and the chip of an attached image opens nothing.
  This holds from the end of Restore on, also in a tab that shows the
  chat at that time, with no reload, and an open stored picture closes.
- Reason: a stored picture then lives no longer than the file in the
  sandbox. Stored pictures for the life of the chat history, until the
  org is deleted, and for a fixed time, such as 90 days after the
  message, were not chosen.
- A scheduled cleanup then deletes the stored pictures and their records.
  It runs apart from the delete of the sandbox, also for a workspace
  without a kept sandbox and in a deleted org that is not purged yet. A
  failed cleanup keeps the records, and a later run deletes them. So the
  delete can come some time after the end of Restore, and no stored
  picture is served in that time.
- Reason: without a kept sandbox, the workspace object does not wake at
  the end of Restore, and the check at each read makes that end exact for
  each person. A delete in the archive alarm of the workspace object,
  beside the delete of the sandbox, was rejected. A workspace without a
  kept sandbox would then keep its stored pictures, and a failed picture
  delete would hold up the steps of the archive.
- The removal deletes no attached file. The app deletes its upload of
  each file after the sandbox has it, as
  [The upload](attachment-transfers.md#the-upload) says. So a
  file that reached the sandbox goes with the sandbox at the end of the
  14 days.
- A delete of the chat and the files, at the end of the 14 days or later,
  was rejected (decision 518). An org setting for the days in the list was
  left out, because the list follows the end of Restore.
- A removed workspace keeps the state archived. So each rule of an
  archived workspace holds for it, unless a rule says otherwise for a
  removed workspace.
- Every archived workspace is removed at the end of its 14 days, also in a
  suspended org and without a kept sandbox. Reason: the removal loses only
  the sandbox and the stored pictures, which live no longer than the files
  in the sandbox, so no case needs an exception.
- The removal does not wait for the delete of the sandbox, as the end of
  Restore does not.
- An open list leaves the workspace out from the end of its Restore, also
  without a reload.
- No action puts a removed workspace back in the list.
- Only a direct link opens a removed workspace (decision 519). A workspace
  link, its chip in a chat, a session link, and the run row of an
  automation still open its read-only chat.
- The last workspace of an org counts as a direct link (decision 522). So
  the tile of the org, Switch to org, and the Switch to rows of the
  palette still open a removed workspace that the person opened last, as
  [Opening an org](org-rail-order.md#opening-an-org) says.
- Reason: a link names the workspace by its ID, and the chat of the
  workspace stays. The last workspace names it in the same way, and its
  page says Removed.
- Opening the list of the org in place of a removed last workspace was
  rejected (decision 522), and so was forgetting the last workspace at
  Archive. Both change the memory of the org for little gain.
- While a removed workspace is open, no row of the list is selected, and
  the Archived group does not open for it.
- The agent tools read a removed workspace by its ID. Their workspace list
  leaves it out unless the call asks for it, as
  [List the workspaces](workspace-calls.md#list-the-workspaces) says.
- A link that shows only that the workspace was removed, with agent tools
  that act as if it does not exist, was rejected (decision 519). A link in
  a chat would then lead nowhere.
- A Removed view or filter in the list was rejected too, because the list
  then keeps the old archives that the removal takes out. A group of
  removed workspaces in the search of the palette was left out, as
  [Tabs and groups](command-palette.md#tabs-and-groups) says.
- The bar of a removed workspace has the title "Removed on" and the day of
  the removal. It says that the workspace left the list, and that the chat
  is read-only. It gives the state of the cloud computer, as
  [Archive](workspace-life.md#archive) says.
- The file and tool panels of a removed workspace have the title Removed.
- The header and the chips of a removed workspace keep the word and the
  mark of Archived. Reason: its state stays archived, also in the agent
  tools.
- The app says that the workspace is removed, and never that it is
  deleted (decision 520). Only its cloud computer is deleted. Reason: the
  app keeps the data, and "deleted" can read as a promise that the data is
  gone.
- "Deleted" with a note on the Privacy page was rejected for that reason.
  So was "deleted" with a real delete that an admin asks for. The title
  "Archived on" with a line on the day when the workspace left the list
  was rejected, because a reader can miss the change of state.
