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
  message, and its image address exactly as the agent wrote it. So each
  message keeps its own picture when a later picture uses the same name.

A row holds the org, the workspace, the kind, the message ID, the source,
the media type, the size, the object key, the claim time, and the write
time. The message ID of an attached image is empty, and its source is the
file ID. The source of a picture of an answer is its address. The unique
key `(workspace_id, kind, message_id, source)` keeps one row for each key.
The table has no foreign key, so the previous Worker can still delete an
org.

The object key is `chat-pictures/` and a random token of 32 bytes from
`randomToken`. No request and no input names it. Each read takes it from
the row of the workspace.

## Writes

No production code calls the write yet.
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
  keeps that media type. Each other file gives `not_picture`.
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
- The reply is `ChatPictureResponse` JSON: `mediaType`, `sizeBytes`, and
  `content`, the bytes in base64. The app pipeline adds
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
