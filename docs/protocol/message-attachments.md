# Message attachments

Status: stored pictures of attached images are not built yet, so no attached file has one. [Milestone 4](../../plans/stored-chat-pictures.md#milestone-4-copies-of-attached-images) builds them, and [Milestone 3](../../plans/stored-chat-pictures.md#milestone-3-picture-store-and-read-route) their deletion.

This doc holds the requirements and the decisions in force for the files
that a message carries. It covers the size limit, the upload, and the
storage of each file, and the files of a sent message.
[Files in the message field](message-field-files.md) covers the chips of
the files in the composer, their drop, and the send. It belongs to
[Messages and attachments](messages-and-attachments.md), which covers the
messages of a session. [Attachment transfers](attachment-transfers.md)
covers how each file gets into the cloud computer, and what the agent
gets.

The terms are those of the [architecture doc](../architecture.md#terms),
such as the upload and the stored picture. A
decision number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. A
large-upload decision number, such as large-upload decision 1, names a
decision of the change that lets a message carry files of up to 1 GB. The
[mockup catalogue](../mockups/catalogue.md) draws these screens at
`app/attachments`, in New workspace, and in the flow
`user-flows/drop-a-file`.

## Attachments

- Each file of a message can contain at most 1 GB, or 1,000,000,000 bytes
  (large-upload decision 1). Reason: the user asked for files of up to
  1 GB.
- The composer refuses a larger file before its upload, and names the
  limit. The Worker refuses a larger file too, at the start of its upload,
  with HTTP 413 and the error code `attachment_too_large`.
- The chip of each file shows its upload while it runs, as
  [The chip in the field](message-field-files.md#the-chip-in-the-field) says. A failed upload
  offers Try again and Remove. Send waits while a file uploads, and while a
  failed upload waits for Try again or Remove.
- The browser sends each file in parts, as
  [Attachment uploads](attachment-uploads.md) says. It sends a failed part
  again alone, up to three times. Try again of a failed upload sends only
  the parts that the Worker did not confirm, while the tab keeps the
  upload.
- Reason: a dropped connection then costs one part, not the whole file. A
  resume after a reload of the page was rejected, because a draft lives
  only in the memory of its tab.
- Risk: a reload of the page loses each upload that runs. A 1 GB upload
  over a 20 Mbit/s link takes about 7 minutes.
- Each attached file has a × that removes it, as
  [Remove a chip of the composer](file-mentions.md#remove-a-chip-of-the-composer)
  says. This × is the Remove of a failed upload.
- An upload works also before the cloud computer of its workspace exists,
  and while that cloud computer starts or is stopped (decision 132).
- The Worker stores each uploaded file in one R2 bucket of the app, outside
  the cloud computer (decision 132). This upload stays until the
  cloud computer has the file, as
  [The upload](attachment-transfers.md#the-upload) says.
- An attached picture file up to 5 MiB also gets a stored picture when the
  app accepts its message. The stored picture stays after the deletion of
  the upload, as
  [Stored pictures of attached images](attachment-transfers.md#stored-pictures-of-attached-images)
  says.
- Storage in the object of each workspace was rejected, because each file
  must then go in chunks. Uploads only into a running cloud computer were
  rejected, because a message to a new or stopped workspace could then not
  carry files at once.
- [Orgs and workspaces](isolation.md#orgs-and-workspaces) states
  which messages can use an uploaded file.
- When the turn of a message starts, each file of the message goes into
  the cloud computer of the workspace, as
  [The transfer](attachment-transfers.md#the-transfer) says.
- Each file goes to `.context/attachments/<digest>/<safe name>` in the
  folder of the workspace's own repository (decisions 242 and 262 D). The
  digest is 32 lowercase hexadecimal characters from the ID of the file
  only. So a file has one copy path for its life.
  [The context folder](repository-folders.md#the-context-folder) states the
  folder.
- The safe name keeps the ASCII letters, digits, dots, underscores, and
  hyphens of the original name. One hyphen replaces each run of other
  characters. It keeps at most 100 characters, with its extension in
  lowercase. An empty stem becomes `file`.
- The reply that completes each upload gives the copy path of its file in
  `path`. Each file of a sent message gives it too.
- Reason: the text of a message names each file by this path, as
  [The send](message-field-files.md#the-send) says. So Try again sends the same text, and no
  part of the app builds or rewrites a path. A digest of the IDs of the
  message and the file was rejected, because each new message, such as a
  Try again, then needs new paths in its text.
- The app deletes the files of a workspace with the workspace, also in the
  purge of a deleted org (decision 132). The stored pictures of a workspace
  go earlier, at the end of its Restore, as
  [Removed workspaces](removed-workspaces.md) says.
- A failed first start deletes no file of the first message. The files stay
  with the accepted message in the failed workspace, as
  [Create a workspace](create-a-workspace.md#a-failed-first-start)
  says. Try again uses them in the same workspace.
- The app deletes an unsent file 7 days after its upload (decision 132). A
  file is unsent while no accepted message uses it.
- When a send names a draft file that the app deleted, the composer shows
  that file as a failed upload. Its Try again uploads the file again from
  the device.

## Files of a sent message

- A sent message shows the chip of each file whose mention its text holds,
  as [Chips of attached files](file-mentions.md#chips-of-attached-files)
  says (decision 262 D).
- Each file of the message without a chip in its text shows under the
  message, with its name and its size.
- Try again sends the same text and the same files under a new message ID.
  Each mention still names the copy of its file, because the copy path
  comes from the file only. [Later messages](attachment-transfers.md#later-messages)
  states how Try again uses the copy in the cloud computer.
- [The title of a new workspace](workspace-and-session-names.md#the-title-of-a-new-workspace)
  and [Sessions](agents-and-sessions.md#sessions) state how a title names
  each file. [The text](session-transcripts.md#the-text) states how a
  transcript copy names it.
