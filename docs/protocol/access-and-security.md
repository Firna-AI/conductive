# Access and security

This doc holds the requirements and the decisions in force for sign-in,
the gates of the Worker, and the secrets. It also covers the isolation of
sandboxes, the terminal, and the port previews. The terms are those of the
[architecture doc](../architecture.md#terms). A decision number names a
dated record, as [Decision numbers](../architecture.md#decision-numbers)
says. A gateway decision number names a decision of the change that adds
the [model gateway](model-gateway.md), as that doc says. A large-upload
decision number names a decision of the change that lets a message carry
files of up to 1 GB. A dictation decision number names a decision of the
change that adds [Dictation](dictation.md), as that doc says.

These docs belong to this doc:

- [Isolation of orgs and sandboxes](isolation.md): the checks that keep
  the orgs apart, the app's Boat, E2B, and Instabox keys, what a sandbox
  holds, and
  the agent logins and the turn tokens in a sandbox.
- [Tokens and secrets](tokens-and-secrets.md): the workspace token, the
  GitHub tokens, the secrets that users enter, and the agent logins that
  users connect.
  - [Secrets](secrets.md) and [Secret requests](secret-requests.md): the
    secrets that agents use in one command after a member allows it, and
    Capabilities with Mac access.
- [Terminal, previews, and desktop](terminal-previews-and-desktop.md): the
  security of the terminal, the port previews, the proxies, and the
  desktop.
- [Attachment uploads](attachment-uploads.md): the upload of an attached
  file in parts, with the gate rules and the body limit of its routes.
- [Step timing](step-timing.md): the `Server-Timing` header of a reply,
  and what it may hold, and the job step records of builds, starts, and
  Continue.

## Sign-in

- Users sign in with GitHub only. The app offers no other sign-in.
- The app's GitHub App signs users in through its user authorization. One
  app then gives both the identity and the repository access.
- Cloudflare Access was rejected. Users sign in with GitHub, and Access
  cannot sign in inside a frame.
- Except during [open sign-up](sign-ups.md#open-sign-up), a new GitHub
  sign-in creates an account without app access, and the person waits on
  the waitlist (decisions 160 and 230).
  [Waitlist](waitlist.md) states what the person can reach and the ways in.
  A suspended account cannot sign in, as
  [Operator actions](operator-actions.md#sessions-and-sign-in) says.
- The sign-up check on the age and the email of a GitHub account was
  dropped (decision 48).
- Risk: all orgs on one provider account share that account
  (decision 80). Misuse by one user can get that account suspended, and
  that stops the sandboxes of every org on it.
  [Operator actions](operator-actions.md) states the suspension of a user
  and the address for abuse reports (decision 28).
- Each sign-in starts after an agreement to the current revision of the
  Terms (decision 28). A sign-in that starts without it shows a page with
  the agreement before GitHub.
- The agreement goes to the sign-in callback inside the signed sign-in
  state. A revision in the address of the callback counts for nothing.
- A sign-in creates a new account only with the agreement to the current
  revision.
- Each sign-in with the agreement records the revision. It records the
  time only when the stored revision differs, so a repeat keeps the first
  time.
- Each change to the words of the Terms gives a new revision, with no
  manual step. The user chose this on 20 November 2026. Reason: a manual
  revision was missed in five changes of the Terms.
- A changed revision of the Terms applies at the user's next sign-in,
  within 7 days for a user who keeps using the app (decision 126).
  Browser and Mac app sign-in sessions last at most 7 days.
- When the sign-in session ends while the app is open, the next refused
  request shows the sign-in in place of every screen. The app keeps no
  screen whose requests all fail. Reason: an error with only Try again
  gives no way to sign in.
- An open session needs no new agreement. A consent page that blocks the
  app at once was rejected (decision 126).
- The session lives in a signed cookie that is HttpOnly, Secure, and
  SameSite=Lax.
- The [Mac app](desktop-sign-in.md#the-sign-in-session) has a separate session
  cookie, with its own origin rule.
- The sign-in page and the footer of the marketing site link to the Terms
  and Privacy pages (decision 35).

## Hostnames and gates

- Each hostname has one gate. It runs before every route and every
  WebSocket upgrade.
- The gate of `app.conductive.build` checks the sign-in, a matching
  `Origin` header, and a JSON body for each write.
- Reason: an upgrade without an `Origin` check lets preview code open chat
  sockets.
- The gate also checks app access, as
  [What a person who waits can reach](waitlist.md#what-a-person-who-waits-can-reach)
  says (decision 161).
- The two attachment part routes take raw bytes in place of a JSON body
  (decision 144). [Attachment uploads](attachment-uploads.md) states their
  conditions.
- The transcription route takes the raw audio of a recording in place of
  a JSON body (dictation decision 3 A).
  [The route](dictation-route.md#the-route) states its conditions.
- Every other write needs a JSON body.
- The health check and GitHub sign-in with its callback need no sign-in.
  The callback checks its `state` value instead.
- The Mac app's public sign-in exchange also needs no sign-in.
  It checks the one-use handoff and its secret instead.
- A GET or HEAD read may come without an `Origin` header, because
  browsers send none on a read from the same site. A present `Origin`
  must match. Every write and every socket upgrade needs a matching
  `Origin` (decision 60).
- The hostname for machines is `api.conductive.build`. It serves the
  GitHub webhooks, the agent tools, the agent runner, the git credential
  helper, the [model gateway](model-gateway.md), the software image route
  of the deploy run, and the attachment downloads of the cloud computers.
  Its gate checks a webhook signature or a workspace token in place of the
  sign-in.
- The gate also accepts a one-use build grant, but only on
  `/v1/internal/image-source/credential`, the route that gives the Git
  command of a build its read token (decision 90).
- The gate also accepts a turn token, but only on the routes of the model
  gateway (decision 120). These routes accept no other credential.
  [The turn token](model-gateway.md#the-turn-token) states when a turn
  token works.
- The gate also accepts the token of a deploy run, but only on
  `/v1/deploy/software-image`, the route that builds the
  [software image](org-image.md#the-software-image). Each deploy run makes
  a new random token. The Worker keeps only its SHA-256 digest, and
  accepts it only for the Worker version of that deploy run, for 30
  minutes after that version was made.
- Reason: this token needs no stored secret and no setup. A shared secret
  in GitHub and in the Worker, a GitHub OIDC token, and a route with no
  credential were rejected.
- The route refuses a request with a cookie or an `Origin` header. While
  an older Worker version answers, the route says so, and the deploy run
  asks again.
- The gate also accepts a one-use download token, but only on
  `POST /v1/internal/attachments/download` (large-upload decision 5). That
  route gives a cloud computer one attached file, as
  [The transfer](attachment-transfers.md#the-transfer) says. The request
  carries the token as a bearer token.
- The Worker makes a new random token for each download. The token names
  one file, its workspace, and the sandbox of that workspace. The Worker
  keeps only its SHA-256 digest.
- A token works once, and only for 10 minutes after the Worker made it.
  Each new attempt of a download needs a new token.
- Reason: a copy of the token in the command history of the cloud computer
  is useless once its download starts. A presigned URL of the bucket was
  rejected, because it needs a new R2 key, and anyone who sees it can read
  the file until it expires. A signed token with no stored record was
  rejected, because it works again until it expires.
- The route refuses a request with a cookie or an `Origin` header. Before
  it sends the file, it checks each of these again:
  - the workspace still names that sandbox, and it is not archived
  - the org of the workspace is not deleted
  - neither the workspace owner nor the uploader is suspended
  - the uploader is still a member of the org
  - the file still belongs to that workspace
- Risk: code in the cloud computer can read the token for up to 10
  minutes. The token gives only one file that is on its way to that same
  cloud computer.
- Each route of `api.conductive.build` has a path under `/v1/`
  (decision 102).
- Paths without a version were rejected. Reason: a later change to the
  API can then use a new version.
- `machines.conductive.build` and `m.conductive.build` were rejected.
  Reason: these routes form an API, so their hostname starts with `api`.
- The Worker accepts a GitHub webhook only with a valid GitHub signature.
- The marketing site at `conductive.build` needs no sign-in.

The [Mac app](desktop-sign-in.md#the-worker-and-the-desktop-origin) states the
additional origin that the app gate accepts.

## Request bodies

Decision 93 puts the default body limit at the Worker entry.
A limit in every route was rejected because a new route can forget it.
A lint was rejected because a read through another name escapes it.

- Every request body that the Worker reads or forwards has a byte limit.
  The limit covers every route on every hostname, also without sign-in.
- By default, a request body can contain at most 1 MB, or 1,000,000 bytes
  (decisions 65 and 93).
- The app gate answers an access rejection before a body read or size check.
  A protected app write with a valid `Origin` but no sign-in gets HTTP 401
  with `sign_in_required`, even when its body exceeds the limit.
- A route that needs more declares its limit at the Worker entry.
  All other routes get the default, also routes added later.
- The GitHub webhook limit is 26 MiB, or 27,262,976 bytes.
  GitHub's [25 MB payload maximum](https://docs.github.com/en/webhooks/webhook-events-and-payloads#payload-cap) is the reason.
- The limit of the [model gateway](model-gateway.md) is 100,000,000 bytes
  (gateway decision 3).
- Reason: Cloudflare accepts a request body of at most 100 MB on a zone of
  the Free or Pro plan. The limit is not above that cap, whether Cloudflare
  counts 100 MB as 100,000,000 or as 104,857,600 bytes. So the Worker's
  own HTTP 413 answer comes first.
- A higher limit, such as the 128 MB that Anthropic's API accepts, was
  rejected, because it needs a zone of the Business or Enterprise plan.
- The limit of `POST /api/feedback` is 10 MB, or 10,000,000 bytes
  (decision 271). Its JSON body carries the screenshots of the message in
  base64, as [The routes](feedback.md#the-routes) says.
- Reason: a larger JSON body holds more memory, and an isolate has 128 MB
  for all of its requests.
- The limit of `POST /api/orgs/{orgId}/transcriptions` is 5 MB, or
  5,000,000 bytes (dictation decision 3 A). Its body carries one recording
  of at most five minutes, as [The route](dictation-route.md#the-route)
  says. A larger body gets HTTP 413 with the error code
  `recording_too_large`, in place of `body_too_large`.
- Reason: five minutes of speech at 64 kbit/s, the bit rate that the page
  asks for, take about 2.4 MB. A bit rate of about 20 kbit/s within the
  default limit was rejected, because Safari may not keep it, and the text
  may be worse.
- The limit of `POST /v1/tools/images/generate` is 22 MB, or 22,000,000
  bytes. Its multipart body carries up to 20 MiB of reference images as
  raw bytes, as [The body](image-uploads.md#the-body) says.
- Reason: the images and the prompt fit below that limit. Base64 text in
  a JSON body would be a third larger. The Worker passes the images on to
  OpenAI as they arrive, as [The stream](image-uploads.md#the-stream)
  says.
- The Worker counts the bytes that arrive. It does not rely on the
  `Content-Length` header for the limit.
- The Worker stops reading a body as soon as the body passes its limit.
- A body above its limit gets HTTP 413 with the error code
  `body_too_large`. The error says "The request is too large. Send less
  data."
- A WebSocket upgrade has no body. The Worker drops a body sent with one.

### Attachment uploads

[Attachment uploads](attachment-uploads.md) states the two routes that
take the parts of an attached file as raw bytes (large-upload decision 1).
It also states their body limit of one part, and their gate rules.

## Content security policy

Decision 67 applies the prepared policy to both apps now.
Deferring the web policy was rejected because the app has few screens now.
Later screens add the frame and connection sources that they need.

- The web app and the Mac app use the same content security policy.
- Scripts and fonts load only from the page's own origin.
- Styles can also use inline values.
- Images can also use data URLs and `https://avatars.githubusercontent.com`.
- Network calls reach only the page's own origin and the configured app
  origin, with its matching WebSocket origin.
- Frames load only from the page's own origin, the configured app origin,
  and the configured HTTPS frame origins.
- Pages use no plugin objects or base elements.
- Other pages cannot frame the app.
- Forms submit only to the page's own origin.

## Agent logins in a sandbox

- [Agent logins in a sandbox](isolation.md#agent-logins-in-a-sandbox)
  states how a turn uses a login, and its risk. It also states the turn
  tokens and their risks.
- [The share setting](share-setting.md) states the share setting of a
  personal login.

## GitHub tokens

- [GitHub tokens](github-tokens.md) states how Git, the GitHub CLI, and
  repository copies get their GitHub tokens. Outside a turn, the GitHub CLI uses the workspace owner's account.
