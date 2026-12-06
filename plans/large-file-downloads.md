# Downloads of any size

Status: Active. On branch `calummoore/download-large-file-8scz`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

A file tab reads a file through the runner, or through the provider's
JSON file read when no runner is connected. Both reads stop at the read
limit of 5 MiB, `FILE_READ_MAX_BYTES` in `src/shared/files.ts`. The
download route `files/download` uses the same read, so a file over the
limit gets HTTP 413. The tab then shows "Open this file in the terminal"
and no Download. Download also loads the whole file into the memory of
the page before the save starts. On 4 December 2026 Cal opened a file of
5.3 MB and asked: "should be able to download a file of any size".

This change streams each download from the provider's own raw file
transfer, through the Worker, with no size limit. The browser saves the
file through its own download list. In the Mac app, the main process
starts that download, and the Worker reads the cookie of the Mac app on
a GET of the download address. The view of a file keeps the read limit
of 5 MiB. The diff tab does not change.

## Decisions

The brainstorm report, with every approach, is in
`.context/large-file-download/approaches.md`.

### 1. Files over 5 MiB cannot be downloaded: A

- Cal chose A on 5 December 2026.
- **Root question:** How does a member download a file of any size from
  the workspace's cloud computer to their own machine?
- **A, chosen.** The Worker asks the provider for a raw stream of the
  file and passes it to the browser. Boat gets one new fixed route,
  `POST /sandboxes/{id}/files/download-url`. E2B uses its existing envd
  route `GET /files`. No runner release is needed.
- **B, not chosen.** The runner's file server gets an exact-bytes
  download mode, which the Worker streams through the preview relay. It
  needs a runner release, and older runners keep the limit.
- **C, not chosen.** The cloud computer uploads the file in parts to the
  app's R2 storage, and the browser downloads that copy. The file moves
  twice, and the app keeps copies of workspace files.
- **D, added by the options check, not chosen.** The browser downloads
  straight from the provider through a short-lived signed address. Anyone
  who sees the address can read the file until it expires, and the
  provider sets the reply headers, so a file can show as a page in place
  of a save. The app rejected a presigned address for attachments for the
  same reason. It stays the fallback if long streams through the Worker
  fail the live check.
- **Left out:** the runner socket in parts, because B is better on each
  point. A higher limit, because a runner message holds at most 32 MiB.
  Slices through sandbox commands, because A is better on every point.
  The saved disk of a stopped computer, because E2B has no such read. A
  download flag on the files preview domain, because it must serve dot
  files where page scripts run, which HTML preview decision 2 D forbids.
  No change, because the terminal cannot move a file to the member's
  machine.
- **Shared assumptions:** a download needs a running cloud computer
  (`docs/protocol/workspace-tools.md`, file tabs). The bytes pass through
  the Worker (`docs/architecture/data-and-trust.md`). Download gives the
  bytes as they are on disk, with no secret filter
  (`docs/protocol/tokens-and-secrets.md`). Each member who can open the
  workspace can download it (`docs/protocol/isolation.md`).

### 2. Download holds the whole file in memory: D

- Cal chose C on 5 December 2026. The options check of the plan then
  found option D and a security problem in C, so the item was asked
  again. The report is in `.context/large-file-downloads/options-check.md`.
- Cal answered on 5 December 2026: "I just want this to work safely in
  the mac app and in the browser". D is the option that works in both
  apps with no new exception in the gate, so the plan applies D.
- **Root question:** How does a member save a file of any size, and see
  its progress, in a browser and in the Mac app? The options check added
  the progress, because the Mac app has no download list.
- **A, not chosen.** Keep the save from memory for every size. No
  progress shows, and very large files can fail.
- **B, not chosen.** A JSON check returns a one-use address, which the
  page opens as a download. It adds a new credential on the app host.
- **C, chosen.** A JSON check confirms the file. The page then opens the
  download address, and the browser's download list saves the file. The
  Worker also reads the cookie of the Mac app on a GET of the download
  address, as it does for a preview launch address. A cut download can
  start again. Risk: the cookie of the Mac app is `SameSite=None`, so a
  port preview in the Mac window can send blind GETs of the download
  path, and each one makes the Worker read a file from the provider. This
  works against the rule of `docs/protocol/desktop-sign-in.md` that a
  frame in the window cannot use the session of the Mac app.
- **D, added by the options check, recommended.** The browser saves as in
  C. In the Mac app, the main process reads the download address itself
  with `Origin: conductive-app://desktop`, as the preview launch does in
  `desktop/src/preview.ts`. The Worker already reads the cookie of the Mac
  app for that origin, so the gate does not change. The main process
  writes the file to the place that the member chooses in a save dialog,
  and it shows the progress on the Dock icon. Effort: Medium.
- **E, added by the options check, not chosen.** The Mac app hands the
  download to the default browser with a short grant. The browser shows
  progress, cancel, and resume. It adds a credential, as B does. Effort:
  Large.
- **Recommendation:** D, in place of the first choice C. D keeps the rule
  that a frame in the Mac window cannot use the session of the Mac app.
  Chosen.
- **Left out:** the browser's save-file picker, because Safari and
  Firefox do not have it. A save in the Mac app's main process through a
  bridge, because `docs/protocol/desktop-app.md` rejects a bridge into the
  page.

### 3. The Boat signed address has no live check: open

- **Root question:** How do we learn the real host, headers, ranges, and
  expiry of Boat's signed address before the merge?
- **A, recommended.** Cal approves the org secret `boat_read_only`, or
  `boat_read_write` when the read-only key has no `file.read`, for one run
  that asks for a signed address of a test file in this workspace's
  sandbox and reads it with `curl`. Effort: Small.
- **B.** Cal runs the same two `curl` calls on his Mac and gives the
  output without the address. Effort: Small.
- **C.** Merge without a live check and run it after the merge. Since
  design call 12 checks no host, the remaining risks are the reply
  headers, ranges, and the expiry of a long transfer.
- **Left out:** a check against the fake Boat server only, because the
  fake knows only what the docs say.

## Design calls

These are my calls, made on 5 December 2026 unless a line says otherwise.

1. Downloads have no top size limit. Reason: Cal asked for any size.
2. The view keeps the read limit of 5 MiB. Reason: the goal is Download,
   and Boat's JSON read still stops at 5 MiB.
3. One download path serves every size. The page never saves from memory
   again. Reason: two paths double the tests and the failure modes.
4. The download route reads through the provider also while the runner is
   connected. Reason: the runner sends a file as one JSON message, which
   cannot carry a file of any size.
5. The download route runs in the outer Worker, not in the workspace
   Durable Object. Reason: a deploy resets the object and ends its open
   requests, so a long download would stop. The route needs only D1 and
   the provider.
6. The route keeps its address, `files/download?path=`, and its reply of
   raw bytes. Reason: older Mac apps fetch that route and save the bytes
   from memory, so they keep working for each size that fits in memory.
7. The reply carries `Content-Type: application/octet-stream`,
   `Content-Disposition: attachment` with the file name,
   `X-Content-Type-Options: nosniff`, `Cache-Control: private, no-store`,
   and `Cross-Origin-Resource-Policy: same-origin`. When the provider gives
   a length, the Worker sends it as `Content-Length` through a
   `FixedLengthStream`, so a body that ends early fails. Reason: the bytes
   are untrusted and must never show as a page on the app's site. Updated
   after the options check, which found that a wrapped stream loses its
   length.
8. The check is a new route, `GET files/download-check?path=`. It reads
   the file information through the provider's existing `fileInfo`. It
   returns `{ path, sizeBytes }`, or the error replies of the download
   route: 404 `file_not_found`, 503 `file_unavailable`, or 400 for a
   folder. Reason: a navigation shows no error to the page, so the check
   keeps the header message "The download didn't start. Try again." for
   the common failures.
9. The page starts the download with a link to the absolute download
   address, with the `download` attribute. Reason: in a browser, a link
   on the same origin saves the reply and never replaces the page. In the
   Mac app, the main process gets the navigation, as call 10 says.
10. In the Mac app, a navigation of the trusted main frame to the exact
    download path of the configured Worker origin becomes a download. The
    main process cancels the navigation and starts the download itself.
    Each other download keeps the current rules. Reason: the Mac app sends
    every other `/api/` navigation to the system browser, which has no
    session of the Mac app. The main process reads the address with
    `Origin: conductive-app://desktop` and `credentials: include`, as the
    preview launch does, by item 2 D.
11. The gate does not change, by item 2 D. The Mac app reads the download
    address with its own `Origin`, which the gate already accepts.
12. The Boat signed address stays in the Worker. The Worker accepts it
    only when it is HTTPS with no user name or password, and it sends no
    key, cookie, or header of the browser to it. A redirect from it is an
    error, and the Worker never passes its `Location` on. The Worker does
    not check the host, because Boat does not document it, and a wrong
    guess would break every Boat download. Updated on 5 December 2026,
    after the options check found that risk. It asks for a
    time to live of 300 seconds. Reason: anyone with the address can read
    the file until it expires. The live check of Milestone 3 confirms the
    host, the reply headers, and whether the expiry ends a running
    transfer.
13. The Worker passes the request's abort signal to the provider, so a
    cancelled download stops the provider read.
14. The too-large state of a file tab keeps its size line and adds a
    Download button. The header offers Download too. Copy stays off.
    The title is "Download this file to open it", the title of the notice
    of a binary file, and the size line stays word for word. Reason: one
    state reads one way, and the `product-ui` skill keeps a limit out of a
    headline. Changed after the mockups, from the first proposal "This file
    is too large to show here".
15. A picture over the limit and an HTML file over the limit get the same
    Download. Reason: they show the same too-large state.
16. A stopped cloud computer follows the current tab rule: the tab shows
    its state with Resume, and no Download. Reason:
    `docs/protocol/workspace-tools.md` says a tab reads nothing while the
    sandbox does not run.
17. A running download does not keep the cloud computer awake. The
    protocol records the risk that the stop time can cut a long download.
    Reason: decision 293 lets no open connection keep a computer awake.
18. The provider applies its own path rules for a download. The Worker
    keeps today's check of the relative path and the repository root
    under `/home/user`. Reason: the fallback read of Boat already does
    this, and each member reaches the same files in the terminal.
19. During a rollback, the previous Worker has no check route, so the
    header shows "The download didn't start. Try again." Reason: the check
    fails, so nothing saves.
20. The E2B stream does not use the deadline of 65 seconds of
    `EnvdSession.send`, which also covers the body. The deadline covers
    the reply headers only. It keeps `X-Access-Token` and the user of
    today's read. Reason found by the options check: a download that runs
    longer than 65 seconds would stop.
21. The route passes a `Range` header of the browser to the provider and
    gives back `206` with `Content-Range`. Reason: a deploy gives open
    streams at most 20 minutes, so a cut download must be able to start
    again from where it stopped. The live check confirms that Boat's
    signed address takes ranges. Without them, the route ignores `Range`
    and sends the whole file.
22. The Boat path is checked live before the merge, because design call 3
    moves today's small downloads onto it too. Reason found by the options
    check: a wrong host rule would break every Boat download.
23. On a page up to 480 px wide, the status line of the file header goes
    on its own line at the end of the header, as Reload and Open of an
    HTML page already do. Reason found by the mockups: on a phone, "The
    download didn't start. Try again." left one letter of the path.
24. While a download runs, the Worker checks the access of its member
    again at most every 30 seconds, and it ends the download when the
    check fails. Reason found by the docs milestone: decision 70 ends
    access within 30 seconds, and decision 117 names the desktop stream as
    its one exception. Option A, a second exception, was not chosen,
    because Cal asked for downloads that work safely.
25. The reply carries the `ETag` or `Last-Modified` of the provider when
    it gives one, and `Accept-Ranges: bytes` when the provider takes
    ranges. The Worker passes `If-Range` on to the provider. Reason found
    by the docs milestone: Chromium continues a cut download only with
    such a header.
26. The download rules live on a new page, `docs/protocol/file-downloads.md`,
    because `workspace-tools.md` was over the length target. The check and
    the download address never start or resume the cloud computer. An
    invalid path gets HTTP 400 with `invalid_input`. In the Mac app, a
    frame or a request for a new window cannot start a download.

Contract owners:

- [Files and changes](../docs/protocol/workspace-tools.md#files-and-changes).
- [File downloads](../docs/protocol/file-downloads.md).
- [Pictures in file tabs](../docs/protocol/file-pictures.md).
- [Isolation](../docs/protocol/isolation.md).
- The [files README](../src/files/README.md) and [screens](../src/files/screens.md).
- The [Worker files README](../worker/files/README.md) and the
  [sandbox README](../worker/sandbox/README.md).
- The [Mac app README](../desktop/README.md).

Replaced ways:

- The save from memory, `fetchedDownload` and `saveFromMemory` in
  `src/files/page/fetched-download.ts` → a link to the download address.
  Consumers: `browserTargets` in `src/files/page/file-actions.ts`,
  `useFileTargets` in `src/shell/workspace/files/workspace-files.ts`, the
  development page and the tests that inject `fetchedDownload`, and the
  blob rule of `desktop/src/downloads.ts`. Moved in Milestones 4 and 5.
  Deleted in Milestones 4 and 6.
- The download route's read through the runner and the JSON read of the
  provider, with the read limit → the provider stream. Consumer: the
  download branch of `worker/files/handlers.ts`. Moved and deleted in
  Milestone 3.

## Milestone 1: Mockups

Tags: mockup

Depends on: none

The too-large state of a file tab gets Download, and the header offers
it.

- [x] Add `app/files/too-large`: a file tab of a file of 5.3 MB, with the
      too-large state, its size line, and a Download button. The header
      shows Download, and Copy is off.
- [x] Add a variant where the download didn't start, with the header
      status "The download didn't start. Try again."
- [x] Update the note of `app/files/image` so that an image over the read
      limit offers Download.
- [x] Run `npm run mockups:check`. Smoke-test the changed pages.
- [x] Update the design and the TODOs of this plan for each problem that
      the mockups show.

Evidence: `.context/large-file-downloads/mockups/`.

## Milestone 2: Documentation and protocol

Depends on: 1

- [x] `docs/protocol/workspace-tools.md`: the read limit holds for the
      view only. A download has no size limit, reads through the provider
      also while the runner is connected, and saves through the browser's
      download list. Record the risk that the stop time can cut a long
      download.
- [x] `docs/protocol/file-pictures.md`: an image over the limit offers
      Download.
- [x] `docs/protocol/isolation.md`: the Boat download address route, and a
      streamed file with no byte budget that the Worker never holds whole.
- [x] `docs/protocol/desktop-app.md`: the main process starts a download
      for a navigation of the main frame to the download path.
- [x] Read both legal pages and every public guide in full. Update
      `src/marketing/docs/files-and-changes.md`, which says that downloads
      have a 5 MiB limit and need a read that fits first. Update each other
      sentence that restates a changed fact.

## Milestone 3: Streamed download route in the Worker

Depends on: none. The design calls give the whole contract, so this
milestone runs beside Milestones 1 and 2.

- [ ] Add `downloadFile(sandboxId, path, signal)` to `SandboxProvider`. It
      returns the raw body stream and its length when known, or the
      errors of `readFile`.
  - [ ] Boat: the fixed route `POST /sandboxes/{id}/files/download-url`
        in `worker/sandbox/routes.ts`, then a GET of the signed address
        with the rules of design call 12. Add it to the fake Boat server
        and the provider contract tests.
  - [ ] E2B: a streamed read of the envd route `GET /files`, with no
        response budget and the deadline of design call 20. Add it to the
        fake E2B server and the contract tests.
  - [ ] Pass `Range` through, as design call 21 says.
- [ ] Live check of the Boat signed address with a Boat key and a real
      sandbox: its host, its reply headers, `Range`, and a transfer longer
      than its time to live. Save the result under
      `.context/large-file-downloads/`. Waits for item 3.
- [ ] Add a download handler in the outer Worker for `files/download` and
      `files/download-check`. It runs the same gate and workspace access as
      today's files handler. Take `files/download` out of the object routes
      in `worker/features/paths.ts`.
- [ ] Delete the download branch of `worker/files/handlers.ts`.
- [ ] Check access again at most every 30 seconds during a download,
      and end it when the check fails (design call 24). Pass the
      validators and `If-Range` (design call 25).
- [ ] Tests: a file over the read limit streams whole, the check gives
      its size, a missing file, a folder, a stopped sandbox, a foreign org,
      and a cancelled download.
- [ ] Update `worker/files/README.md`, `worker/sandbox/README.md`,
      `worker/sandbox/response-limits.md`, and
      `worker/sandbox/e2b/README.md`.

## Milestone 4: Download in the file tab

Tags: ui

Depends on: 3

- [ ] Replace the save from memory with the check and a link to the
      download address, as design calls 8 and 9 say. Keep the header
      states.
- [ ] Show Download in the too-large state and in the header of a file
      over the limit, also for a picture and an HTML file, as the mockups
      show.
- [ ] On a narrow page, put the status line of the file header on its own
      line, as design call 23 says.
- [ ] In Preview, an HTML file over the read limit shows its page. Its
      header offers Download too.
- [ ] Move the development page and the tests from `fetchedDownload` to
      the new download, and delete `fetched-download.ts`.
- [ ] Update `src/files/README.md` and `src/files/screens.md`.

## Milestone 5: Download in the Mac app

Depends on: none. It changes only `desktop/`, and the download address
that it watches already exists, so it runs beside Milestones 3 and 4.

- [x] Add the `download` action of design call 10 to
      `desktop/src/navigation.ts`, with tests.
- [x] The main process reads the address with the Origin of the Mac app,
      asks for the place in a save dialog with the file name as default,
      streams the body to a temporary file beside it, and renames it when
      the body ends. It shows the progress on the Dock icon. When the read
      fails, it removes the temporary file and shows a message box: "The
      download didn't finish. Try again."
- [x] Update `desktop/README.md`.

Calls of the implementor, 6 December 2026: the Dock shows the latest
active download, the save dialog opens before the request, a matching
redirect starts no download, and an empty or unsafe name saves as
`download`. The new file gets mode 0600. Not tested: the native save
dialog and the Dock progress on a real Mac, because this cloud computer
has no macOS and no `xvfb-run`.

## Milestone 6: Remove the save from memory in the Mac app

Depends on: 4, 5

The page stops saving from memory in Milestone 4, so the blob rule of the
Mac app goes only after it. Until then, Download of a small file keeps
working in the Mac app.

- [ ] Delete the blob rule of `desktop/src/downloads.ts`, which the
      bundled page no longer uses, with its tests. Update
      `desktop/README.md`.

## Milestone 7: Verification, commit, review, and pull request

Depends on: every other milestone

- [ ] Run the targeted tests, `npm --prefix desktop ci`,
      `npm ci --prefix runner`, and `npm run check`.
- [ ] Smoke-test the web app with the local Worker: download a file over
      5 MiB from the fake provider, and check the download list.
- [ ] Commit with Conventional Commits and push the branch.
- [ ] Review the complete local diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request. Its description gives the decisions and the
      design calls of this plan with their dates, a permalink to this plan,
      and the follow-up items that the change adds.

## Post-merge follow-up (non-blocking)

- [ ] On the deployment, download a file of about 1 GB from a Boat
      workspace and from an E2B workspace, in a browser and in the Mac app.
      Check its SHA-256 and its progress. Cut one download in the browser
      and start it again.
