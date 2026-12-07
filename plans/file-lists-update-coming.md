# File lists show that an update is coming

Status: Active. On branch `calummoore/loader-during-update-cvn1`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

All files and Changes show the lists that the workspace saved while the
cloud computer is stopped or starts. Today they show no mark. On
2 December 2026, Cal looked at Changes during a resume. It showed one
changed file, and he read it as the final list. The header said Starting,
but nothing on the list said that a newer list was coming. The header can
also show Ready 25 to 30 seconds before the first scan of a new runner
process ends. The Worker reuses a ready flag that an earlier process saved
(`worker/chat/runner-hello.ts:46-48`), so a mark that ends at Ready misses
that time.

This change makes the Worker track, for each list, that the connected
runner still owes its first full report. The browser shows a spinner on
the tab of each such list and a calm row above its rows. While the sandbox
starts, before the runner connects, the browser shows the same mark from
the sandbox state. Changes also says when its latest list is unavailable,
as All files already does.

The change does not cover: the short time while the parts of a later
report arrive, a normal scan while the agent works, the time of a repair
after a first lost update, a stopped sandbox, and the fix of
`plans/follow-ups/runner-readiness-per-process.md`.

## Decisions

### 1. Changes looks final while a newer list is coming

- **Chosen:** C, by Cal on 7 December 2026.
- **Root question:** How does a member know that the Changes list is not
  yet up to date and that a newer one is coming?
- **Options:**
  - **A.** Browser only: a spinner and a row while the sandbox starts. It
    misses the time after the header shows Ready. Effort: Small.
  - **B.** A loader in place of the saved list while the sandbox starts.
    It reverses Cal's choice of 13 November 2026 to keep the saved lists
    readable. Effort: Small.
  - **C.** The Worker marks each list as due when the runner connects, and
    clears the mark at the first complete report of that connection. The
    browser shows A's spinner and row from that mark, and from the sandbox
    state before the runner connects. Effort: Medium.
  - **D.** Fix `plans/follow-ups/runner-readiness-per-process.md` first,
    then use A. Tools and waiting messages also wait for the scan. Effort:
    Large.
- **Left out:** change nothing, a runner "scan started" event, part
  progress such as "2 of 5", and the age of the saved copy. The brainstorm
  report in `.context/changes-freshness/` gives each reason.
- **Reason:** C alone covers the time after Ready, and it keeps the saved
  rows readable.
- This choice replaces the rejection, in
  `docs/protocol/workspace-life.md` "Start steps", of a notice on the
  saved lists. That rejection assumed that the saved copy is the latest
  one, and that the header Starting is enough.

### 2. Changes shows no notice when files cannot be read

- **Chosen:** B, by Cal on 7 December 2026.
- **Root question:** Should Changes also say when its latest list is
  unavailable?
- **Options:** **A.** Change nothing. **B.** Show "The latest list of
  changes is unavailable" under the lists, like the notice of All files.
- **Reason:** it is cheap, and the two lists then behave the same.

## Design

- **The due mark.** The Durable Object keeps a list state for each list:
  whether it is `due`, and for Changes also whether it is `unavailable`.
  Changes can be both. `unavailable` applies only to Changes, because the
  tree keeps its own mark.
  - The `hello` of a runner marks both lists as `due`, and it keeps
    `unavailable`. Each connection runs a full first scan
    (`crates/cnd-runner/src/runtime/connection.rs:72-80`).
  - A complete full report of a list clears its marks. A tree delta and an
    incomplete report do not.
  - `files.unavailable` clears the `due` mark of both lists, and it marks
    Changes as `unavailable`. Only a complete full changes list clears
    `unavailable`. A connect and a disconnect keep it.
  - `runner.ready` of that connection clears each `due` mark, because the
    runner sends it after its first reports
    (`crates/cnd-runner/src/reports/handler.rs:153-173`).
  - A failed repair of a list clears its `due` mark, because no report
    comes until a later scan.
  - A runner disconnect clears each `due` mark when the Worker sees it.
- **Transport.** A Worker event `files.lists` in the workspace stream
  carries the state of both lists each time it changes. The read state of
  both list routes, `FilesStateRead` of
  `src/shared/workspace-state-read.ts`, gets an optional `lists` field
  with the same value at its cutoff. Both are TypeScript-owned, because no
  runner sends them.
- **Compatibility.** An older app ignores the event and the field, as
  `parseFileEvent` of `src/files/api/parse-events.ts` ignores unknown
  events. Milestone 3 checks the chat parsers too. A previous Worker
  ignores the new storage key and sends neither, so the new app shows no
  mark from the Worker. Runners do not change. After a change by the
  previous Worker, the Worker rebuilds the state of the lists from the
  stored events before a read gives it, as the read state does. The
  previous Worker keeps the read mark of today, so Milestone 3 needs its
  own way to see such a change.
- **The client.** `FilesSnapshot` gets `listUpdates`, the state of each
  list. The store applies the read field above the floor of its list and
  each event in stream order. A missing field means no mark.
- **The panel.** A list shows the mark while its state is `due`, and while
  the sandbox starts or a Resume of the visit runs. A stopped sandbox and
  a sandbox with an error show no mark. The mark is a small muted spinner
  after the name and the count of the tab, and a quiet row at the top of
  the list, above the summary of Changes and the notice of a limited list.
  A list without a saved copy keeps today's wait. The mockups draw the
  mark at `app/files/changes/updating` and `app/files/updating`.
- **Unavailable changes.** While Changes is `unavailable`, the notice
  "The latest list of changes is unavailable" shows under the lists, with
  no age, as the notice of All files does. A failed read marks both lists,
  so this notice follows the notice of All files, in the order of the
  tabs. Without a saved copy, Changes says "The list of changes is
  unavailable" in place of its rows and shows no notice, as All files
  does. The mockups draw both at `app/files/changes/unavailable`.

Design calls, made by the agent on 7 December 2026:

- All files gets the same mark, because one scan feeds both lists.
- No mark shows while the sandbox is stopped, because no newer list comes
  until a resume.
- The row is calm, in the style of `ListNotice`, not the amber row of a
  failed repair. Its words are "Checking for newer changes" on Changes
  and "Checking for newer files" on All files. The mockups can change
  them.
- The Worker sends the whole state of both lists in each event, so the
  browser needs no order rule between the lists.
- A disconnect clears the mark, so a runner that never comes back leaves
  no spinner that never ends.
- A kept tab that still replays stored history shows no extra mark. The
  due state of the history covers the start, and replay is short.

Design calls of the mockups, made by the agent on 7 December 2026:

- The spinner of a tab follows its name and its count, in the muted
  colour. It speaks the words of the row of its list. Reason: the count
  stays next to the name, and a screen reader hears the same words in both
  places.
- The row has a spinner in place of the icon of `ListNotice`. It stands at
  the top of the list, above the summary of Changes and the notice of a
  limited list. Reason: the newer list can change the totals and the
  counts too.
- Changes without a saved copy says "The list of changes is unavailable"
  in place of its rows while it is `unavailable`, with the body of All
  files, "The list shows after a successful read." It shows no notice.
  Reason: decision 2 makes the two lists behave the same. Today such a
  Changes says that the list did not load, with a Try again that cannot
  help.
- A Restart keeps the sandbox ready, so only the `due` state of the new
  runner shows the mark then. Reason: the files do not change while the
  runner restarts.
- The words of the row stay as the design gives them. They meet the copy
  rules of the product.

Design calls of the documentation, made by the agent on 7 December 2026:

- Changes can be `due` and `unavailable` together, and only a complete
  full changes list clears `unavailable`. Reason: with one state for each
  list, the `hello` replaced `unavailable` with `due`. A disconnect before
  the first scan ended then cleared the notice with no newer list, so
  Changes showed an old list as the latest one. Decision 2 B makes Changes
  behave as All files, and the rule in force for the tree rejects that
  case.
- The state of the lists is part of the state of each Files read, so the
  rules of "The state of a new tab" in `docs/protocol/workspace-events.md`
  apply to it. Reason: that rule in force says that a read gives its state
  through its cutoff, and that a read waits for a rebuild after a change
  by an older Worker. A stale state after a rollback would break it. The
  stored events hold no connect and no disconnect, so a rebuilt state can
  miss them until the next connect.
- The saved copy, the mark, the failed read of both lists, and the state
  of each list with the `files.lists` event live on a new page,
  `docs/protocol/saved-file-lists.md`, which Files and changes links.
  `file-reports.md` links it from its opening paragraph. Reason:
  `workspace-tools.md` was at the length target of 250 lines, and the
  `documentation` skill splits a touched doc that passes it.
  `file-reports.md` would pass the target with the state too.

Contract owners:

- [Files and changes](../docs/protocol/workspace-tools.md#files-and-changes)
  and its page [Saved file lists](../docs/protocol/saved-file-lists.md).
- [Start steps](../docs/protocol/workspace-life.md#start-steps) and
  [The resume](../docs/protocol/stop-and-resume.md#the-resume).
- [File reports](../docs/protocol/file-reports.md) and
  [Workspace events](../docs/protocol/workspace-events.md).
- The [Files README](../src/files/README.md), its
  [store rules](../src/files/store.md), and the
  [files backend README](../worker/files/README.md).

## Milestone 1: Mockups

Tags: mockup

Depends on: none

The `app/files` pages draw the mark on both lists during a start and
after Ready, and the notice of unavailable changes.

- [x] Add `app/files/changes/updating`: saved Changes rows with the spinner
      on the tab and the row above the rows.
- [x] Add `app/files/updating`: the same mark on All files.
- [x] Add `app/files/changes/unavailable`: the notice of unavailable
      changes under the lists.
- [x] Align the existing pages that draw the same states:
      `app/shell/starting` shows the mark, and
      `app/chat/unavailable-files/saved-list`,
      `app/chat/unavailable-files/no-list`, and
      `app/files/limited/unavailable` show the state of Changes.
- [x] Run `npm run mockups:check`. Smoke-test the new pages.
- [x] Update the design and the TODOs of this plan for each problem that
      the mockups show.

Evidence: the check log and the screenshots `m1-*.png` are in
`.context/file-lists-update-coming/`.

## Milestone 2: Documentation and protocol

Depends on: 1

- [x] `docs/protocol/workspace-tools.md` "Files and changes": the due
      mark, when it starts and ends, its form, and the unavailable notice
      of Changes, also the state of Changes without a saved copy. Give a
      status line that links Milestone 5.
- [x] `docs/protocol/workspace-life.md` "Start steps" and
      `docs/protocol/stop-and-resume.md`: replace the rejection of a
      notice with the mark.
- [x] `docs/protocol/file-reports.md` and
      `docs/protocol/workspace-events.md`: the `files.lists` event and the
      `lists` field of the read state.
- [x] Read both legal pages and each public guide in full. Update each
      sentence that restates a changed fact, such as
      `src/marketing/docs/files-and-changes.md:12` and `:265`.

Evidence: the check logs `m2-*.log` are in
`.context/file-lists-update-coming/`.

## Milestone 3: Worker list state

Depends on: 2

- [ ] Add the list state to the files storage, with its rules of the
      design, in `worker/files/`. Keep each file under 300 lines.
- [ ] Set it at `hello`, and update it at complete reports,
      `files.unavailable`, `runner.ready`, failed repairs, and disconnects.
- [ ] Publish `files.lists` in the runner transaction, and add `lists` to
      the read state in `worker/files/list-reads.ts`.
- [ ] After a change by the previous Worker, rebuild the state of the
      lists from the stored events before a read gives it, as "The state
      of a new tab" in `docs/protocol/workspace-events.md` requires. The
      previous Worker keeps the read mark of today, so detect its change
      in another way. Test it.
- [ ] Add the shared TypeScript types in `src/shared/`.
- [ ] Check that each browser parser of the workspace stream, including
      the chat, ignores an unknown event type.
- [ ] Tests for each rule, beside the code. Update
      `worker/files/README.md`.

## Milestone 4: Files store

Depends on: 3

- [ ] Parse the event and the field in `src/files/api/`. Keep unknown
      values harmless.
- [ ] Add `listUpdates` to `FilesSnapshot`, with the floors of
      `src/files/store.md`.
- [ ] Tests for the read, the stream, a kept store, and an older Worker.
      Update `src/files/store.md`.

## Milestone 5: Panel

Tags: ui

Depends on: 1, 4

- [ ] Show the spinner on the tab and the row in `src/files/panel/`, from
      `listUpdates` and from the sandbox state that
      `src/shell/workspace/files/files-features.tsx` passes. Draw the row
      with `ListUpdateNotice` of `src/ui/components/files/ListNotice.tsx`.
      Give the tabs of `src/files/ui/LinkTabs.tsx` a spinner, as the
      mockup `LinkTabs` does.
- [ ] Show the notice of unavailable changes in `UnavailableLists`, only
      over a saved copy. Without one, Changes shows
      `changesListUnavailable` of `src/ui/components/chat/lostCopy.ts` in
      place of its rows.
- [ ] Mounted tests. Check the panel in a browser against the mockups, and
      save a screenshot under `.context/file-lists-update-coming/`.
- [ ] Update `src/files/README.md` and `src/files/screens.md`. Remove the
      status lines that link this milestone.

## Milestone 6: Verification, commit, review, and pull request

Depends on: every other milestone

- [ ] Run the targeted tests and `npm run check`.
- [ ] Commit with Conventional Commits and push the branch.
- [ ] Review the complete local diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request. Its description gives the decisions and the
      design calls of this plan with their dates, a permalink to this
      plan, and the follow-up items that the change adds.

## Post-merge follow-up (non-blocking)

- [ ] On production, resume a stopped workspace with a large repository.
      Check that Changes shows the mark until its new list arrives.
