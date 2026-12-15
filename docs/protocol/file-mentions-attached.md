# File mentions: chips of attached files

This page belongs to [File mentions](file-mentions.md), which states the
list of `@`, the chips of files and folders, Add to chat, the text of a
mention, and the removal of each chip of the composer. It states the
chip of an attached file in a sent message: its look, what a press on it
opens, and when it opens nothing. The terms are those of the
[architecture doc](../architecture.md#terms), such as the stored picture.
The [mockup catalogue](../mockups/catalogue.md) draws these screens at
`app/attachments/sent` and at `app/attachments/stored-copy`.

A decision number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. A
stored-picture decision number names a decision of the change that keeps
a stored picture of each chat picture.

- [The chip in the field](message-field-files.md#the-chip-in-the-field)
  states the chip of an attached file in the message field. This page
  states its chip in a sent message.
- A mention in a sent message whose path is the copy path of one of its
  files shows as the chip of that file (decision 262 D). The chip shows the
  icon of the kind of the file, its name, and its size.
- The chip shows in each chat, also in an archived workspace, because it
  comes from the message itself.
- A press on the chip opens the file tab of the copy, as a press on a file
  chip opens its file (decision 264 B). For a chip without a stored
  picture, the press can resume a stopped cloud computer, as the open of
  each file does.
- An attached picture file from 1 byte up to the read limit of 5 MiB has
  a stored picture, as
  [Stored pictures of attached images](attachment-transfers.md#stored-pictures-of-attached-images)
  says. While the cloud computer does not run, a press on its chip opens
  the stored picture with no resume, as
  [Stored pictures](file-pictures.md#stored-pictures) says
  (stored-picture decision 3 C). This holds also in an archived workspace.
- When the app keeps no stored picture of the file, or the browser cannot
  draw it, that press opens the file tab, and the chip acts as the chip of
  a file without a stored picture from then on. In a chat without the
  files of its workspace, the press then opens nothing.
- The sent message shows no picture of an attached image, and its chip
  keeps its look (stored-picture decision 3 C). Reason: the sent message
  keeps the look of decision 262 D. A picture in place of the chip, and a
  picture under the message, were not chosen.
- All files lists the copy, as it lists the other files of the
  [context folder](repository-folders.md#the-context-folder).
- When the tree report omits the copy, the chip still shows and opens it,
  because the chip comes from the message (Cal, 23 November 2026).
- Reason: the member sees the file again in the file tab, as each other
  file of the workspace. A chip that opens nothing was rejected, because
  the member then cannot see the file after Send.
- The chip opens nothing while its message has not gone out to the agent,
  such as while it waits for the cloud computer, or after the copy of its
  files failed. This holds also for a chip with a stored picture. Reason:
  the copy comes with the turn, and a message goes out only after its
  copy.
- In a chat without the files of its workspace, such as in an archived
  workspace, a chip with a stored picture opens it, and each other chip
  opens nothing.
- When the cloud computer does not hold the copy, such as after an agent
  deleted it, the file tab shows "This file moved or was deleted", as for
  each other file.
- A copy of the chip gives its mention, as for a file chip.
