# File downloads

This page belongs to [Files and changes](workspace-tools.md#files-and-changes).
It states Download of a file of the workspace: the notice of a file over
the read limit, the check, the download address and its reply, the save in
a browser, and the risks of a long download.
[File downloads in the Mac app](desktop-app.md#file-downloads) states the
save in the Mac app.
[Orgs and workspaces](isolation.md#orgs-and-workspaces) states the routes
of each provider that a download uses.

The terms are those of the [architecture doc](../architecture.md#terms). A
decision number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. A download
decision number names a decision of the change that lets a member download
a file of any size. A design call named here is a design call of
5 December 2026 of that change. The
[mockup catalogue](../mockups/catalogue-attachments-and-files.md) draws a
file over the read limit at `app/files/too-large`, and a download that did
not start at its `not-started` variant.

## Download

- Download saves a file of the workspace on the machine of the member,
  with no size limit (download decision 1 A). Reason: Cal asked on
  4 December 2026 to download a file of any size.
- The header of a file tab offers Download after a read that gives the
  file. It also offers Download after a read that finds the file over the
  read limit.
- Each Download, also the Download of a diff tab, saves the file as this
  page states.
- While the cloud computer does not run, a file tab offers no Download,
  also when it keeps the file that it shows (design call). Reason: a tab
  reads nothing while the cloud computer does not run, as
  [Files and changes](workspace-tools.md#files-and-changes) says.
- Download gives the bytes of the file as they are on disk. It hides no
  secret value, as
  [Secrets that users enter](tokens-and-secrets.md#secrets-that-users-enter)
  says.

## A file over the read limit

- A file tab of a file over the read limit shows a notice in place of the
  text (download decision 1 A). The notice has the title "Download this
  file to open it", a line with the read limit and the size of the file,
  and Download.
- The line reads, for example, "Files up to 5 MB open here. This one has
  5.3 MB."
- The header offers Download too. Copy is off, because the app holds no
  text of the file.
- The title is the title of the notice of a binary file (design call).
  Reason: one state then reads one way. The line gives the limit, so the
  title names no limit.
- A picture over the read limit shows the same notice, and so does Source
  of an HTML file over the read limit (design call).
  [Pictures in file tabs](file-pictures.md) and
  [HTML file preview](html-file-preview.md) give their other rules.
- The view of a file keeps the read limit (design call). Reason: the goal
  is Download, and Boat's file read stops at 5 MiB.

## The check

- A press on Download first checks the file with
  `GET /api/orgs/{orgId}/workspaces/{workspaceId}/files/download-check?path=`
  (design call). The reply is `{ path, sizeBytes }`, with the size of the
  file in bytes.
- The check refuses as the download address does. A path with no file
  gets HTTP 404 with `file_not_found`, and a folder gets HTTP 400. While
  the cloud computer is not ready, each request gets HTTP 503 with
  `file_unavailable`.
- When the check fails, the header says "The download didn't start. Try
  again.", and nothing saves. Download stays, so a press tries again.
- Reason: a browser shows the page no error of a download that it starts.
  The check finds the common failures before the save starts.

## The download address

- After the check, the page opens the download address of the file:
  `GET /api/orgs/{orgId}/workspaces/{workspaceId}/files/download?path=`.
  The reply holds the raw bytes of the file.
- In a browser, the browser saves the file in its own download list, which
  shows the progress (download decision 2 D). The page stays.
- In the Mac app, the Mac app reads the download address itself and saves
  the file, as
  [File downloads in the Mac app](desktop-app.md#file-downloads) says.
- The page never saves a file from its own memory (design call). Reason:
  two ways to save need twice the tests, and they can fail in twice as
  many ways.
- The check and the download address have the access checks of the file
  read of a file tab. They need a running cloud computer, and they never
  start or resume it.
- The download reads the file through the provider of the cloud computer,
  also while the runner is connected (download decision 1 A). Reason: the
  runner sends a file as one message, which cannot carry a file of any
  size.
- The Worker passes the bytes on as they arrive. It never holds the whole
  file, and it keeps no copy.
- The download does not pass through the workspace Durable Object (design
  call). Reason: a deploy of the Worker resets the Durable Object, and the
  reset ends each of its open requests.
- The download address accepts a valid path from the top of the
  repository. A valid path is not empty and holds no NUL. No segment of
  it, split at `/`, is empty, `.`, or `..`. A path that is not valid gets
  HTTP 400 with `invalid_input`.
- The provider then reads that path in the repository folder by its own
  path rules (design call). So a download can give a file that the read of
  a file tab refuses, such as a file in `.git`. Reason: each member who can
  open the workspace reaches the same files in its terminal.
- The reply carries these headers (design call):
  - `Content-Type: application/octet-stream`
  - `Content-Disposition: attachment`, with the name of the file
  - `X-Content-Type-Options: nosniff`
  - `Cache-Control: private, no-store`
  - `Cross-Origin-Resource-Policy: same-origin`
- Reason: the bytes are untrusted, so they must never show as a page on
  the app's site.
- When the provider gives the length of the file, the reply carries it as
  `Content-Length`. So a body that ends early fails, and a cut download
  never looks complete.
- The download address passes the `Range` header of a request on to the
  provider, and answers HTTP 206 with `Content-Range` (design call). When
  the provider takes no ranges, it ignores `Range` and sends the whole
  file.
- Reason: a stop or a deploy can cut a long download. The browser can
  then continue it from where it stopped.
- When the provider gives an `ETag` or a `Last-Modified` header, the
  reply carries it, and `Accept-Ranges: bytes` when the provider takes
  ranges. The download address passes an `If-Range` header on to the
  provider (design call). Reason: a browser continues a cut download only
  with such a header, and `If-Range` makes sure that the rest comes from
  the same file.
- A cancel of the download also stops the read at the provider (design
  call).
- While a download runs, the Worker checks the access of its member again
  at most every 30 seconds. It ends the download when the member lost
  access, as the open tabs do under decision 70 (design call). Reason: the
  30-second rule of decision 70 then holds for a download too.

## Long downloads

- A running download is not activity of the workspace (design call). So
  it never keeps the cloud computer running. Reason: no open connection
  keeps a cloud computer running, as [The stop](stop-and-resume.md#the-stop)
  says.
- Risk: the stop of an idle cloud computer ends a download that still
  runs. A large file can take longer than the stop time while the member
  does nothing else in the workspace.
- Risk: a deploy of the Worker or an update of the Cloudflare runtime can
  end a download that runs. After a runtime update, Cloudflare gives a
  running request up to 20 minutes to finish.
- Risk: Boat does not document whether the end of its signed address ends
  a transfer that runs. A request with a range then gets a new address.
  [Orgs and workspaces](isolation.md#orgs-and-workspaces) gives the rules
  of that address.
- After such a cut, a browser can continue the download with a range. When
  the cloud computer stopped, the download can continue only after a
  Resume.

## Older software

- A Mac app from before download decision 2 saves a download from the
  memory of its page. Its page reads the download address, and it offers
  Download only for a file up to the read limit.
- The download address keeps its reply of raw bytes, so that this Download
  keeps working (design call).
- Risk: during a rollback, the previous Worker has no check address. Each
  Download then shows "The download didn't start. Try again." (design
  call).

## Options that were not chosen

- These options of download decision 1 were not chosen:
  - A download mode of the file server of the runner, which the Worker
    streams through the preview relay. It needs a runner release, and an
    older runner keeps the read limit.
  - A copy of the file in the app's storage, which the browser downloads.
    The file moves twice, and the app keeps copies of workspace files.
  - A download that the browser gets from the provider, at a short-lived
    signed address. Anyone who sees the address can read the file until
    it expires. The provider sets the reply headers, so a file can show as
    a page in place of a save.
  - A higher read limit, because a runner message holds at most 32 MiB.
- These options of download decision 2 were not chosen:
  - A save from memory for each size. It shows no progress, and a very
    large file can fail.
  - A check that gives a one-use download address. It adds a new
    credential on the app's host.
  - The save-file picker of the browser, because Safari and Firefox do
    not have it.
