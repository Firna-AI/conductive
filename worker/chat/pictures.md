# Stored chat pictures

The Worker keeps a stored picture of a chat picture in the private
`CHAT_ATTACHMENTS` R2 bucket, under the prefix `chat-pictures/`. D1 keeps
one row in `chat_pictures` for each stored picture. The browser reads a
stored picture through one read route of the Worker. No cloud computer
reads it.
[Stored pictures in answers](../../docs/protocol/answer-stored-pictures.md),
[Stored pictures of attached images](../../docs/protocol/attachment-transfers.md#stored-pictures-of-attached-images),
[Orgs and workspaces](../../docs/protocol/isolation.md#orgs-and-workspaces),
and [Removed workspaces](../../docs/protocol/removed-workspaces.md) give the
requirements.

## Keys and rows

`ChatPictureKey` in [chat-pictures.ts](../../src/shared/chat-pictures.ts)
names a stored picture in its workspace:

- An attached image has the kind `attachment` and its file ID. So a file
  has one stored picture, also when Try again or a later message sends it.
- A picture of an answer has the kind `answer`, the ID of its agent
  message in the chat, and its image address exactly as the agent wrote
  it. That ID holds the turn and the message ID of the runner, as
  `agentKey` of
  [item-keys.ts](../../src/shared/transcript/item-keys.ts) gives it, as
  the browser reads it. So each message keeps its own picture when a
  later picture uses the same name, also when the runner uses the
  message ID again in a later turn.

A row holds the org, the workspace, the kind, the message ID, the source,
the media type, the object key, the claim time, and the write time. The message ID of an attached image is empty, and its source is the
file ID. The source of a picture of an answer is its address. The unique
key `(workspace_id, kind, message_id, source)` keeps one row for each key.
The table has no foreign key, so the previous Worker can still delete an
org.

The object key is `chat-pictures/` and a random token of 32 bytes from
`randomToken`. No request and no input names it. Each read takes it from
the row of the workspace.

## Writes

The copies of [attached images](#attached-images) and of
[agent pictures](#agent-pictures) call the write.
`storeChatPicture` in [picture-store.ts](picture-store.ts) stores one
picture:

```ts
storeChatPicture(
  env: AppEnv,
  picture: ChatPictureWrite, // orgId, workspaceId, key, name, bytes
  dependencies: Pick<AppDependencies, 'now' | 'randomToken'>,
): Promise<ChatPictureWriteResult>
```

- `name` is the file name or path whose extension gives the format.
  `pictureType` of [file-view.ts](../../src/files/page/file-view.ts)
  decides whether it is a PNG, JPEG, GIF, WebP, or SVG file, and the row
  keeps that media type. Each other file gives `not_picture`. The read
  route gives that media type to the browser, the one source of the
  format of a stored picture.
- Bytes above `FILE_READ_MAX_BYTES`, 5,242,880 bytes, give `too_large`.
- The write first inserts the row with no write time. That row claims the
  key. A key that has a row gives `exists`, and the write puts no object.
  So a write that loses a race leaves no object.
- The insert accepts only a workspace of the org, in an org that is not
  deleted, before the end of its Restore. Each other write gives
  `unavailable`.
- Then the write puts the object and sets the write time, and gives
  `stored`. When a purge or the sweep deleted the row during the put, the
  write deletes its object and gives `unavailable`.
- A failed D1 or R2 call gives `failed` and the warning
  `chat_picture_store_failed`. The write then deletes its object and its
  row, so a later write can store the key. When that delete fails too, it
  logs `chat_picture_cleanup_retry`, and the sweep deletes what remains.
- The write never throws, so a failed copy fails no turn.

## Attached images

[attachment-pictures.ts](attachment-pictures.ts) copies the upload of each
attached picture file of an accepted message to its stored picture.
[The upload](../../docs/protocol/attachment-transfers.md#the-upload) and
[Stored pictures of attached images](../../docs/protocol/attachment-transfers.md#stored-pictures-of-attached-images)
give the requirements.

- `hasStoredPicture` of
  [picture-press.ts](../../src/chat/links/picture-press.ts), which the
  chip of the browser shares, takes a file whose name `pictureType`
  knows, from 1 byte up to `FILE_READ_MAX_BYTES`. Each other file, also an
  empty one, gets no copy and no read. The size of the record is the size
  of the upload, because the upload completion checks it.
- `copyAttachmentPicture` copies one file of a claimed record of the
  workspace, while its upload exists. A key that has a row needs no read,
  so Try again and a later message with the file read nothing.
- Otherwise it reads the upload with a range of `FILE_READ_MAX_BYTES + 1`
  bytes, so a larger object gives `too_large`. An empty upload gets no
  copy, so each read has a range, which R2 can refuse for an empty
  object.
- The copy never throws. A failed read logs
  `attachment_picture_copy_failed`, and a failed write logs
  `chat_picture_store_failed`. Nothing is stored then.

The copy runs at two times:

- After the admission: `send`, which Try again also uses, and the first
  message of a new workspace call `copyAttachedPictures` after the commit
  of the message. They give its promise to `waitUntil`, so the message,
  its transfer, and its turn never wait for the copy. A repeated message
  returns before the commit and copies nothing.
- `AttachmentPictureCopies` in the workspace object runs these copies one
  at a time, so they hold at most one picture in memory.
- Before the deletion of the upload: `deleteTransferredBytes` in
  [attachment-transfer-cleanup.ts](attachment-transfer-cleanup.ts) calls
  `copyAttachmentPicture` first, in the immediate cleanup after the message
  proof and in the scheduled cleanup. So the upload goes only after its
  picture is stored, or after one failed try.
- A copy from the admission can still run at that time. When its row
  exists, it has read the bytes, because the store adds the row only after
  the read. So the cleanup can delete the upload at once.
- When that copy has no row yet, the cleanup copies too. The first claim
  of the key wins, and the other write gives `exists`.
- A restart of the workspace object drops the queued copies. Their files
  have no row, so the cleanup copies them before it deletes the uploads.
- A restart can also stop a copy after its row exists. The cleanup then
  deletes the upload, and the sweep deletes the row after
  `CHAT_PICTURE_WRITE_LIMIT_MS`, so the file gets no stored picture.
- A file of a message from before the copies gets its stored picture at
  the deletion of its upload, when that upload still exists.
- The previous Worker deletes an upload without a copy. After a rollback,
  a file whose copy did not run gets no stored picture, and its message
  works as before.

## Agent pictures

[answer-pictures.ts](answer-pictures.ts) copies the picture files that each
saved agent message shows to their stored pictures.
[Stored pictures in answers](../../docs/protocol/answer-stored-pictures.md)
gives the requirements.

- `runnerEventStored` of the workspace object gives each event that the
  runner channel stored to `AnswerPictureCopies.stored`, after the commit
  and the confirm of the event. Each `assistant.completed` event gets a
  copy: the end of an answer, and of a message line in the work of a
  turn. A text without `![` holds no image, so it gets none.
- `AnswerPictureCopies` runs the copies of the object one after another,
  and gives each to `waitUntil`. So the chat events and the next turn
  never wait for a copy, and the object reads and holds one picture at a
  time. A restart of the object drops the queued copies.
- The keys come from the records of the Worker: the workspace of the
  lifecycle record of the object, the session and the sender of the turn
  record, and the turn and the message ID of the saved event, which
  `agentKey` joins.
- The copy reads nothing when the lifecycle state is not `ready`,
  `working`, `unread`, or `input`, when the turn record names another
  session, when `findFilesWorkspace` finds no workspace of the org that is
  not archived, or when `toolUser` finds no current member of an active
  org for the sender. These are the access rules of the file read of the
  browser, with the sender of the turn as the member.
- `answerPictureFiles` of
  [answer-picture-files.ts](../../src/chat/markdown/answer-picture-files.ts)
  finds the images as the chat reads them, with the repository folder that
  `workspaceRepositoryFolder` gives. The address of a key is the
  `InlineImage.href` of the image: the address as the shared parser reads
  it, before the chat decodes its `%` escapes and drops its line target.
- Only the tree is missing, so the file read decides whether a file
  exists. So an image of a file that the tree does not list, such as an
  ignored file outside the context folder, can get a stored picture.
- A key that has a row needs no read, so a repeated end of a message
  reads nothing. The keys of one path share one read.
- `readAnswerPicture` in [answer-picture-read.ts](answer-picture-read.ts)
  reads the file with `WorkspaceFiles.read`, the file read of the runner
  that is connected to the object, with the limit `FILE_READ_MAX_BYTES`.
  Each supported runner protocol has this read. A time limit of 65
  seconds, the limit of the file read of each provider, ends a read that
  gets no reply.
- Without a connected runner it reads nothing. It never uses the provider
  read of the browser route, so it never reaches a cloud computer that
  does not run.
- It filters the label of the reply with `filterFileResponse` and the
  filter of the labels of the file tree, `runnerOutputLabelFilter`: the
  secret values of the running cloud computer and each value that a run
  with secrets used. The workspace object gives that filter as
  `AnswerPictureWorkspace.labels`. The file content stays as the browser
  would get it. An SVG file is text, so its bytes are its UTF-8 text.
- A missing file, a file above the read limit, an empty file, and a file
  whose label hides a secret value store nothing and log nothing. The chat
  shows no picture of an empty file or of a file whose label hides a
  secret value.
- Each other failed read logs `answer_picture_copy_failed`, and the copy
  goes on with the next file. An error in a check, such as a failed D1
  read, logs the same warning and ends the copy of that message. A failed
  write logs `chat_picture_store_failed`. No warning holds a path or file
  content.

## The read route

`GET chatPicturePath(orgId, workspaceId, key)` reads one stored picture:
`/api/orgs/{orgId}/workspaces/{workspaceId}/chat-pictures` with the query
`kind=attachment&file={fileId}`, or
`kind=answer&message={messageId}&address={address}`.
`chatPictureRoute` in [picture-route.ts](picture-route.ts) serves it from
`routeChat` in the outer Worker, with no call to a Durable Object.

- It runs `gate`, the gate of the other app routes: sign-in, app access,
  and a member of an org that is not deleted. Then `findChatWorkspace`
  needs a workspace of that org. This is the access rule of chat reads, so
  an archived workspace and a suspended org keep their pictures.
- The reply is `ChatPictureResponse` JSON: `mediaType`, the format of the
  row, and `content`, the bytes in base64. The browser draws the picture
  with that media type, and knows a drawing, an SVG file, by it. The app pipeline adds
  `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`, as for
  each private read. The browser draws the picture from a `data:` address,
  so the content security policy does not change. The JSON reply keeps the
  bytes of an SVG file from opening as a page of the app.
- A key that names no row of that workspace gives `404 not_found` with
  "The picture is not available.". So do a row whose write did not finish,
  a workspace whose Restore has ended, and a query that names no picture.
  The reply never says whether another workspace or org holds the key.
- A workspace that is not in the org gives `404 workspace_not_found`, and
  a person who is not a member gives `404 org_not_found`, as on the other
  workspace routes.

## Deletion

Each delete removes the objects first and then their rows, through
`removeChatPictures`. So a failed delete keeps each row, and a later
delete retries it.

- The end of Restore: the read route stops serving the pictures of a
  workspace at the end of its Restore, 14 days after its Archive. The
  15-minute sweep then deletes them. This holds also for a workspace
  without a kept cloud computer, whose workspace object does not wake at
  that time, and in a deleted org that is not purged yet.
- The org purge: `deleteChatPictures(env, { orgId }, renew)` runs in
  `cleanupDeletedOrgs` after the attachment purge and before the D1
  records. The `deleteWorkspaceState` hook also deletes the pictures of
  each workspace. A failure keeps the org pending, and the next run
  retries.
- The sweep: `sweepChatPictures` in [picture-sweep.ts](picture-sweep.ts)
  runs as its own step of the 15-minute maintenance, with the warning
  `chat_picture_sweep_failed`. It deletes:
  - the pictures of each workspace whose Restore has ended,
  - the pictures of each workspace that is gone, such as after the org
    purge of the previous Worker, which does not know the table,
  - each row whose write did not finish within
    `CHAT_PICTURE_WRITE_LIMIT_MS`, one hour, with its object,
  - each object under `chat-pictures/` without a row. A row exists before
    its object, so such an object is left over from a failed write or a
    failed delete.
- The sweep lists the whole prefix in each run, as the attachment sweep
  does for `attachments/`. So its cost grows with the number of stored
  pictures.

## Verification

- [picture-store.test.ts](picture-store.test.ts) covers one picture for
  each key, the type and size limits, a lost race, a failed put, a purge
  during a write, and the workspaces that take no picture.
- [picture-route.test.ts](picture-route.test.ts) covers the JSON reply and
  its headers, a person who is not a member, another org, a key of another
  workspace, an archived workspace of a suspended org, and the end of
  Restore.
- [picture-cleanup.test.ts](picture-cleanup.test.ts) covers the sweep at
  the end of Restore with and without a kept cloud computer, a failed
  delete, the org purge of the previous Worker, an unfinished write, and
  an object without a row.
- [attachment-purge.test.ts](../members/attachment-purge.test.ts) covers an
  org purge that stays pending until the delete of its pictures succeeds.
- [attachment-pictures.test.ts](attachment-pictures.test.ts) covers the
  copy after the admission: an image, a larger image, a file that is not a
  picture, a repeated message, and Try again.
  [attachment-first-message.test.ts](attachment-first-message.test.ts)
  covers the first message of a new workspace.
- [attachment-picture-cleanup.test.ts](attachment-picture-cleanup.test.ts)
  covers the copy before the deletion of the upload: the order of the
  calls to R2, a failed copy, and the reads of each kind of file.
- [answer-picture-files.test.ts](../../src/chat/markdown/answer-picture-files.test.ts)
  covers which images of an agent message name a picture file, and how
  each address reads.
- [answer-pictures.test.ts](answer-pictures.test.ts) covers the copies of
  agent pictures: a relative and an absolute path, an SVG file, the images
  that show no picture, a file that the read does not give, a cloud
  computer that does not run, a message that the records do not hold,
  each message of a turn, two turns with the same message ID, a repeated
  end, one read at a time, and a path that holds a secret value.
- [integration/answer-pictures.test.ts](integration/answer-pictures.test.ts)
  covers the copies in the workspace object: each read through the runner
  after the confirm of its message, the chat events while a read waits,
  the stored pictures through the read route, and no stored picture of a
  file whose path holds a secret value of the start or a value that a run
  with secrets used.
