# Stored chat pictures

Status: Active. On branch `calummoore/store-chat-images-locally-muem`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

On 10 December 2026, Cal asked to "store images posted in chat, so they load
without the sandbox being started". Today both kinds of chat images need a
running cloud computer. An agent picture, a Markdown image of a picture file
of the workspace in an answer, is read live from the cloud computer, and only
while it runs. An attached image shows only as a chip, and the app deletes
its upload after the first transfer into the cloud computer. So pictures are
missing while a resume runs, in a tab whose cloud computer stopped, and in an
archived workspace.

This change keeps a stored copy of each chat picture in the app's own
storage, outside the cloud computer. The chat shows an agent picture from its
stored copy in each state of the cloud computer. A press on the chip of an
attached image opens its stored copy with no resume. The change does not
cover files other than picture files, pictures above the read limit of 5 MiB,
or messages from before the change.

Contract owners:

- [Pictures in answers](../docs/protocol/file-mentions-answers.md#pictures-in-answers).
- [Chips of attached files](../docs/protocol/file-mentions.md#chips-of-attached-files).
- [The upload](../docs/protocol/attachment-transfers.md#the-upload).
- [Removed workspaces](../docs/protocol/workspace-life.md#removed-workspaces).
- [Isolation](../docs/protocol/isolation.md).
- The [chat attachments guide](../worker/chat/attachments.md) and the
  [answer pictures guide](../src/chat/answer-pictures.md).

## Decisions

The brainstorm report, with every approach and its reasons, is in
`.context/chat-image-storage/approaches.md`.

- **Item 1, chat images need a running cloud computer: C** (Cal,
  10 December 2026). One picture store for both kinds of images. The app
  keeps a copy of each attached image, and the Worker copies each agent
  picture when its agent message ends. Not chosen: A, attached images
  only. B, agent pictures only. D, small copies of about 480 px of both
  kinds, which needs an image library in the Worker and blurs wide
  screenshots. Left out: change nothing, a resume for pictures, a read of
  a stopped disk, a cache on the device, a copy when a tab first shows a
  picture, a runner push or a sync of the context folder, and pictures as
  `data:` text in the answer. Reason: it covers both kinds of images with
  one store, one route, and one retention rule, and it needs no runner
  change. It reverses large-upload decision 3 for attached images, item 4
  of the plan "Pictures in Markdown" (no copy in app storage, Cal,
  17 November 2026), and the rules of screenshot decision 2 B and
  decisions 264 B and 265 B that refused a read from app storage.
- **Item 2, how long a stored copy stays: B** (Cal, 10 December 2026). A
  stored copy stays until the app deletes the cloud computer of the
  workspace, when the workspace is removed 14 days after its Archive. Not
  chosen: A, as long as the chat history, until the org is deleted. C, a
  fixed time, such as 90 days after the message. Reason: a stored picture
  then lives no longer than the file in the cloud computer.
- **Item 3, where an attached image shows its picture: C** (Cal,
  10 December 2026). The sent message shows no picture. The chip stays,
  and a press on it opens the stored copy with no resume. Not chosen: A, a
  picture in place of the chip. B, the chip and a picture under the
  message. Reason: the sent message keeps its look of decision 262 D.

## Design calls

Each is my call of 10 December 2026, with its reason. Cal saw the first
nine in the brainstorm report and raised no objection.

1. Size: only picture files up to the read limit of 5 MiB get a stored
   copy. A picture file is a PNG, JPEG, GIF, WebP, or SVG file, known by
   the extension with `pictureType`. A larger file keeps today's rules.
   Reason: one limit for each picture of the chat, and a smaller cap is a
   new rejection.
2. Copy first: the chat shows the stored copy when one exists, also while
   the cloud computer runs. It reads the live file only when no copy
   exists. Reason: the copy is what the message showed, it costs no read
   of the cloud computer, and a reused file name cannot show a newer
   picture.
3. Archived workspaces and suspended orgs show their stored copies.
   Reason: their chat stays readable, and their cloud computer does not
   run. A removed workspace has no copies, by item 2 B.
4. Older messages get no copy. Reason: the upload of an older attached
   image is already deleted, and an older answer keeps today's rules.
5. No cap and no quota. Reason: a cap is a new rejection, which needs the
   user. R2 storage costs about $0.015 for each GB each month.
6. The browser fetches the bytes and draws them from a `data:` address.
   Reason: the content security policy, also of the Mac app, then does not
   change.
7. Storage: the existing bucket `CHAT_ATTACHMENTS`, under the new prefix
   `chat-pictures/`, with one D1 table. The table has no foreign key to
   `orgs`. Reason: the purges and a sweep find each copy, and the previous
   Worker can still delete an org.
8. Secrets: the protocol doc and the Privacy page state that a stored
   picture can show a secret value. No filter. Reason: no exact filter for
   pixels exists, and the chat already shows pictures with no filter.
9. Agent pictures copy from each agent message when it ends, also from a
   message line of the work of a turn. Reason: an open message line shows
   pictures too, and the cloud computer runs at that time.
10. A press on a stored picture, an agent picture or the chip of an
    attached image, opens the file tab while the cloud computer runs, as
    today. While it does not run, the press opens the stored copy in the
    picture window of an expanded file tab, with no resume. On a phone,
    the stored copy opens on its own page. Reason: item 3 C asks for a
    press that needs no resume, and both kinds of pictures then act the
    same. This call replaces the call "a press opens the file tab, as
    today" of the brainstorm report for the case without a running cloud
    computer.
11. The Worker keys an agent picture by its workspace, its agent message
    ID, and its image address as the agent wrote it. It keys an attached
    image by its file ID. Reason: a chat without a file tree, as in an
    archived workspace, can then ask for its copies.
12. The Worker reads an agent picture with the existing file read of the
    cloud computer, from the Durable Object of the workspace, one picture
    at a time, after the message is saved. A failed read stores nothing
    and fails no turn. Reason: the copy is a side effect, and the chat
    keeps its live read when no copy exists.
13. An attached image gets its stored copy when its message is accepted,
    from the upload that R2 already holds, as a separate object. The
    deletion of the upload after the transfer does not change. Reason: a
    separate object survives the cleanup of the previous Worker after a
    rollback.

14. The chip of an attached image in an archived workspace opens its
    stored copy (11 December 2026, from the mockups). Today such a chip
    opens nothing. Reason: design call 10 opens the stored copy whenever
    the cloud computer does not run, and an agent picture does the same
    there.
15. Two terms (11 December 2026, from the mockups). "The upload" is the
    copy in the bucket that the app deletes after the transfer, which the
    docs called "the stored copy" before. "The stored picture" is the copy
    that this change keeps. Milestone 2 renames the old term in each doc
    and mockup text. Reason: one word for one thing.
16. Try again of a message whose file is gone from the cloud computer
    still fails with `attachment_missing` (11 December 2026). It does not
    put the stored picture back. Reason: the stored picture is for
    viewing, and the agent must read the file that the cloud computer
    holds.
17. An archived workspace without a kept cloud computer keeps its stored
    pictures until it is removed (11 December 2026). Reason: decision 2 B
    ties the stored pictures to the removal, when the app deletes the
    cloud computer for good.
18. The read route replies with JSON: the media type and the bytes in
    base64 (11 December 2026, Milestone 3). Reason: the browser already
    draws a file read in base64 from a `data:` address, the media type of
    the stored record is the one source of the format of a stored picture,
    from which the browser draws it and knows a drawing, and a JSON reply
    never opens as a page of the app, also for an SVG file. Not chosen:
    raw bytes as a download, which give the browser no media type.
19. The record claims its key before the object exists, and it gets its
    write time after the object (11 December 2026, Milestone 3). Reason: a
    write that loses a race writes no object, and each object without a
    record is a leftover that the sweep deletes at once. A write that does
    not finish within one hour counts as failed.
20. The removal deletes the stored pictures in the 15-minute sweep, and
    the read route stops serving them at the end of Restore (11 December
    2026, Milestone 3). Reason: the workspace object does not wake at the
    end of Restore without a kept cloud computer, and the read makes the
    end exact for each person. Not chosen: a delete in the archive alarm
    of the workspace object, beside the delete of the cloud computer. It
    covers only a workspace with a kept cloud computer, and it ties a
    failed picture delete to the archive steps.
21. An attached image has an empty message ID in its record, and one
    unique key of the workspace, the kind, the message ID, and the source
    serves both kinds (11 December 2026, Milestone 3). Reason: a file then
    has one stored picture, also when a later message sends it.
22. A write is accepted for a workspace until the end of its Restore,
    also when it is archived or its org is suspended, and refused in a
    deleted org (11 December 2026, Milestone 3). Reason: a picture can
    then be stored whenever it can be read.
23. A read whose query names no picture gets `404 not_found`, as an
    unknown picture does (11 December 2026, Milestone 3). Reason: one
    reply for each read that finds no picture. The app never sends such a
    query.
24. Design call 4 narrowed (11 December 2026, Milestone 4): a file of an
    older message gets a stored picture only while its upload still
    exists, such as while it waits for its first transfer. Reason: the
    cleanup tries the copy before it deletes any upload, and a marker for
    new files would need a migration for no gain. It replaces call 4 for
    attached images. Older answers still get no copy.
25. The copy of an attached image runs in the background after the
    message commits, from both admission paths, one copy at a time in
    each workspace object (11 December 2026, Milestone 4). Reason: the
    message never waits, and memory stays bounded.
26. Before the cleanup deletes an upload, it waits for one copy try of
    that file. Then it deletes the upload whatever the result (11 December
    2026, Milestone 4). Reason: the cleanup cannot get ahead of the copy,
    and the deletion stays bounded. It refines call 13.
27. The copy reads at most 5 MiB and 1 byte of the upload, and only for a
    picture file whose recorded size is at most 5 MiB (11 December 2026,
    Milestone 4). Reason: a 1 GB file never enters memory.
28. An agent picture is read only through the runner, never through the
    read of the provider (11 December 2026, Milestone 5). Reason: the read
    of the provider can reach a stopped cloud computer. Every runner that
    the Worker accepts answers this read.
29. Before a read of an agent picture, the copy checks that the workspace
    is ready or working, not archived, in the org, that the turn names
    the session, and that the sender of the turn is a current member of an
    active org (11 December 2026, Milestone 5). Reason: these are the rules
    of the read of the browser, with the sender as the reader.
30. The Worker finds agent pictures with the shared Markdown reading of
    the chat, so markdown-it joins the Worker bundle: about 261 KB more,
    or 80 KB more with gzip (11 December 2026, Milestone 5). Reason: the
    copy must find the same images as the chat. A second reader would
    drift.
31. An image of a file that the file tree of the chat does not list, such
    as an ignored file, still gets a stored picture when the file read
    finds it, and the chat shows it (11 December 2026, Milestone 5).
    Reason: call 2 shows a stored picture whenever one exists, and the
    member can open such a file in the file tab already.
32. An empty file, and a file whose path holds a secret value, get no
    copy, and a read of an agent picture ends after 65 seconds
    (11 December 2026, Milestone 5). Reason: the chat shows no picture of
    either file, and a read with no reply must not hold the queue.
33. A read that finds no stored picture runs again at the next need. The
    bytes of each image are still read once (11 December 2026, Milestone
    6). Reason: the copy of a live answer can arrive after the first read,
    and a read without a picture carries no bytes, so the reason of the
    read limit still holds. The protocol sentence changed to match.
34. After a 404, the chip of an attached image keeps today's press: the
    file tab, or nothing in an archived workspace. A failed stored read
    that is not a 404 does nothing, and the next press tries again
    (11 December 2026, Milestone 6). Reason: a network error must not
    cause a resume that the member did not ask for.
35. The box of an image that the tree does not list opens nothing while
    it loads, because its label is plain text (11 December 2026,
    Milestone 6). The protocol sentence changed to match.
36. A press in an open message line on a stored picture no longer closes
    the line (11 December 2026, Milestone 6). Reason: otherwise the line
    closed and no window opened.

## Milestone 1: Mockups

Tags: mockup

Depends on: none

The mockups show agent pictures from stored copies while the cloud computer
does not run, and the stored copy that a press opens.

- [x] Change `app/file-mentions/answers/stopped`: the answer shows its
      pictures from stored copies. Add a variant without a copy, which
      keeps the link.
- [x] Add an archived-workspace state of an answer with stored pictures.
- [x] Add the picture window that a press on a stored picture opens while
      the cloud computer does not run, for an agent picture and for the
      chip of an attached image in `app/attachments/sent`. Add the phone
      page.
- [x] Update the catalogue pages that describe these states.
- [x] Run `npm run mockups:check`. Smoke-test the changed pages.
- [x] Update the design and the TODOs of this plan for each problem that
      the mockups show. Design calls 14 to 17 record them. Screenshots:
      `.context/stored-chat-pictures/mockups/`.

## Milestone 2: Documentation and protocol

Depends on: 1

- [x] Update `docs/protocol/file-mentions-answers.md`, Pictures in
      answers: stored copies, copy first, archived workspaces, the press.
- [x] Update `docs/protocol/file-mentions.md`, Chips of attached files:
      the stored copy of an attached image and its press.
- [x] Update `docs/protocol/file-pictures.md`, the rejected read from
      storage.
- [x] Update `docs/protocol/attachment-transfers.md`, The stored copy:
      attached images keep a separate stored copy.
- [x] Update `docs/protocol/message-attachments.md`, the deletion rules.
- [x] Update `docs/protocol/workspace-life.md`, Removed workspaces: the
      removal deletes the stored pictures.
- [x] Update `docs/protocol/isolation.md` with the new read route.
- [x] Update `docs/architecture/data-and-trust.md` with the new stored data.
- [x] Read the Terms page and the Privacy page in full. Update each
      sentence that restates a changed fact, in
      `src/marketing/privacy.ts` and `src/marketing/terms.ts`.
- [x] Read each public guide in `src/marketing/docs/` in full. Update
      each sentence that restates a changed fact.
- [x] Give a status line to each protocol section that this milestone
      writes ahead of the code.

## Milestone 3: Picture store and read route

Depends on: 2

- [x] Add a migration with the table `chat_pictures`, with no foreign key
      to `orgs`.
- [x] Add the store: write, read, and delete, under `chat-pictures/` of
      the bucket `CHAT_ATTACHMENTS`. Design calls 18 to 23 record the
      choices of this milestone.
- [x] Add the read route, with the access rule of chat reads.
- [x] Delete the stored pictures of a workspace at its removal, at its
      purge, and at the purge of its org. Add a sweep for objects
      without a record.
- [x] Add tests for isolation, each deletion, and the previous Worker.
      Evidence: `.context/stored-chat-pictures/m3/`.
- [x] Update `worker/chat/attachments.md` or add a guide for the store.
      The guide is `worker/chat/pictures.md`.

## Milestone 4: Copies of attached images

Depends on: 3

- [x] Copy each attached picture file up to 5 MiB to the store when its
      message is accepted.
- [x] Add tests: an image, a larger image, a file that is not a picture,
      a repeated message, and a Try again. Evidence:
      `.context/stored-chat-pictures/m4/`.

## Milestone 5: Copies of agent pictures

Depends on: 3

- [x] Find the Markdown images of each finished agent message with the
      reading of the chat, and resolve each address as the chat does.
- [x] Read each picture file through the existing file read, and store
      it. Never start or resume the cloud computer.
- [x] Add tests: a copy, a web address, a missing file, a larger file, a
      stopped cloud computer, and a message line. Evidence:
      `.context/stored-chat-pictures/m5/`.

## Milestone 6: Chat shows stored pictures

Tags: ui

Depends on: 1, 4, 5

- [x] Agent pictures read the stored copy first, then the live file.
- [x] Agent pictures show from stored copies in a chat without a file
      tree, such as an archived workspace.
- [x] A press on a stored picture or on the chip of an attached image
      opens the stored copy while the cloud computer does not run.
- [x] Update `src/chat/answer-pictures.md`.
- [x] Check each changed state in a browser and save screenshots under
      `.context/stored-chat-pictures/`. Screenshots:
      `.context/stored-chat-pictures/m6/`, from the chat development page.
      The workspace shell and the real read route were not checked in a
      browser, because the local fake has no stored-picture route.

## Milestone 7: Mockup fix of archived file links

Tags: mockup

Depends on: 1

The mockup code of this branch shows a Markdown link to a file, not an
image, as its label only in a chat without a tree. The protocol and the
app show it as the agent typed it, as `docs/protocol/file-mentions-answers.md`
says.

- [x] In the mockups, read a chat without a tree with the reader of the
      app, and delete `docs/mockups/src/components/chat/treelessParts.ts`.
      Delete `plans/follow-ups/archived-chat-file-links-mockup-gap.md`.
- [x] Run `npm run mockups:check`. Check the archived pages. Screenshot:
      `.context/stored-chat-pictures/m7-archived.desktop.png`.

## Milestone 8: Verification, commit, review, and pull request

Depends on: every other milestone

- [x] Run the targeted tests and the complete gate named in `CLAUDE.md`.
      Logs: `.context/stored-chat-pictures/gate.log` and `gate-rerun.log`.
- [ ] Commit with Conventional Commits and push the branch.
- [ ] Review the complete local diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request as the `finish-work` skill says. Its
      description into `main` starts with the `Needs an answer before
      merge` section. It also gives the decisions and the design calls of
      this plan with their dates, a permalink to this plan, and the
      follow-up items that the change adds.

## Post-merge follow-up (non-blocking)

- [ ] Smoke-test on `conductive.build`, as
      `plans/follow-ups/stored-pictures-smoke-test.md` gives the steps: an
      agent picture and an attached screenshot in a tab that stays open
      through the idle stop, then after Archive, on desktop and on a phone.
