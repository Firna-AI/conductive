# Image generation tool for agents

Status: Active. [PR #723](https://github.com/Firna-AI/conductive/pull/723) is open as a draft. Cal asked for it on 5 December 2026, before milestones 8 to 10 are complete. The last commit of the work deletes this plan, as the `plans` skill says.

No agent in a Conductive workspace can make an image today. A Codex
session on an OpenAI API key gets no image tool from Codex. A Codex
session on a ChatGPT sign-in gets the built-in `image_gen` tool, but the
model gateway refuses its route, `POST /backend-api/codex/images/generations`.
A Claude session has no image tool at all. A local probe of Codex 0.167.0
showed each of these facts. Its log is in `.context/image-generation-tool/`.

This change adds one workspace tool, `generate_image`, for Claude and
Codex agents alike. The Worker makes the image with the Codex login of the
sender and the model `gpt-image-2`. The tool writes the image to a file in
the sandbox. The login never reaches the sandbox. The change does not cover
other image models, other image providers, transparent backgrounds, a
picture of the image in the tool row of the chat, or own endpoint logins.

## Decisions

- **Image decision 1, 4 December 2026.** Root question: how should agents
  in a workspace generate images? Cal chose C: a Conductive image tool for
  every agent. His words were "ok, lets go with C". The alternatives were:
  - A. No code. An OpenAI API key as an org secret, used through
    `run_with_secrets` and the fallback script of the Codex image skill.
    It was not chosen, because each org must store a separate key, and
    Claude agents get no tool.
  - B. The gateway forwards the Codex image routes for a ChatGPT sign-in.
    It was not chosen, because only Codex sessions on a ChatGPT sign-in
    benefit.
- **Image decision 2, 4 December 2026.** Cal set two limits on option C:
  "only add the tool if codex login is provided - uses gpt-image-2". So
  an agent gets the tool only when a Codex login can pay for the image,
  and the model is always `gpt-image-2`.
- **Image decision 3, 5 December 2026.** Root question: which model
  should the tool use, so that images keep working after OpenAI retires
  `gpt-image-2`? OpenAI lists the shutdown of `gpt-image-2` and
  `gpt-image-2-2026-04-21` in the standard API for 10 February 2027, with
  `gpt-image-2.6-sunburst` or `gpt-image-2.6-flare` as replacements
  (notice of 10 November 2026). Cal chose B, with both successors offered
  as a model choice in the tool call. His words were "81 = B (offer both
  as a model choice in the tool call)". This replaces the "always
  `gpt-image-2`" part of image decision 2. The alternatives were:
  - A. Launch with `gpt-image-2` and switch before 10 February. Not
    chosen: a second release and a second Terms change on a fixed date.
  - C. One model for each login kind. Not chosen: it changes the
    one-contract rule for both login kinds.
  - D. The model from one deployment setting. Not chosen.
- **Image decision 4, 5 December 2026.** Root question: how do image calls
  stay inside one isolate's memory for any number of calls at the same
  time? Cal chose D: "2 = D". The Worker streams each upload to OpenAI
  once, as it arrives, and keeps no copy. After a refused login on the
  paid request, the Worker renews the login and returns a retryable
  error, and the tool sends its files again. The alternatives were:
  - A. A cap of concurrent calls with a busy refusal. Not chosen.
  - B. A byte budget for each isolate with a busy refusal. Not chosen.
  - C. Streams with a retry copy in storage. Not chosen: it breaks the
    rule that the Worker keeps no copy.
- **Image decision 5, 5 December 2026.** Root question: when does a
  refused image request mark a ChatGPT sign-in as unusable? Cal chose D:
  "57 = D". The Worker saves the sign-out only when the account check
  refuses the renewed login. A 401 from the image route alone gives
  `image_login_refused` and changes no login state. The alternatives were:
  - A. Keep the rule, and save the sign-out after each second 401. Not
    chosen: an image-only refusal would sign the member out of chat.
  - E. One sender for every ChatGPT request. Not chosen.
- The options check of the `implementation-review` skill did not run for
  these decisions. Cal had already answered them when they went into this
  plan.

## Design

### Terms

- **Image login:** the Codex login that pays for the images of a turn. It
  is the default Codex login of the sender in the org of the workspace, as
  [The default login](../docs/protocol/org-logins.md#the-default-login)
  says, when its kind is an OpenAI API key or a ChatGPT sign-in.
- **Image tool flag:** a field of the `turn` command that tells the runner
  that the turn has an image login.

### The flow

1. The workspace Durable Object starts a turn. It looks up the image login
   of the sender. When one exists, the `turn` command carries the image
   tool flag.
2. The runner gives the flag to the workspace tools of the agent process,
   as the env var `CONDUCTIVE_IMAGE_TOOL=1`. Each turn starts a new agent
   process, so the flag follows the sender of each turn.
3. With the flag, the MCP server lists `generate_image`, and the CLI
   accepts `conductive images generate`. Without it, the MCP server does
   not list the tool, and the CLI refuses the command with a message that
   names the missing Codex login.
4. The tool sends a multipart body to `POST /v1/tools/images/generate`,
   with the workspace token and the turn ID. The `request` part holds
   the prompt, size, and quality as JSON. Up to four `reference` parts
   carry raw image files.
5. The Worker checks the calling turn and the sender, as each write does.
   It looks up the image login again, because the login can change during
   the turn. Without one, it refuses with HTTP 403 and the error code
   `image_login_required`.
6. The Worker calls OpenAI with the image login and `gpt-image-2`:
   - An OpenAI API key calls `https://api.openai.com/v1/images/generations`,
     or `/v1/images/edits` when the call has reference images.
   - A ChatGPT sign-in calls `/backend-api/codex/images/generations`, or
     `/backend-api/codex/images/edits`, on the workspace backend that
     OpenAI selects. The call goes through the egress container, and it
     reuses the token renewal and the routing of the model gateway.
7. The Worker returns the image as base64 PNG data, with the revised
   prompt when OpenAI gives one. It keeps no copy.
8. The tool writes the PNG file to the path that the call names, or to
   `.context/images/<time>-<short id>.png` in the repository folder. The
   reply gives the path, the pixel size, and the revised prompt. It never
   holds the image data.

### Design calls

These calls date from 4 December 2026 unless a call gives another date.

- The image login is the default Codex login of the sender, also in a
  Codex session on another login. Reason: one rule then serves Claude and
  Codex sessions, as the default login already serves the sessions, the
  agent tools, and the automation runs.
- An own endpoint login gives no image tool. Reason: the app cannot know
  whether an endpoint serves the Images API, so the tool would fail for
  many endpoints. A later change can add it.
- The CLI keeps the command in its help, and refuses it without the flag.
  The MCP server hides the tool. Reason: the help of the CLI is static,
  and an MCP tool list is what the agent reads to choose a tool.
- The Worker checks the image login again at each call. The flag only
  decides what the agent sees. Reason: agent code can set the env var, and
  a login can change during a turn.
- The call takes reference images in the first version. Reason: the first
  task that needs the tool, the match-cut key frames of a launch video,
  needs a sketch and a photo with the same composition. Codex's own image
  tool also takes reference images.
- Limits: a prompt of up to 32,000 characters, as OpenAI allows. Up to
  four reference images, PNG, JPEG, or WebP, of up to 20 MiB together.
  `size` is `auto` or a `WIDTHxHEIGHT` that `gpt-image-2` accepts.
  `quality` is `low`, `medium`, `high`, or `auto`. The defaults are `auto`.
- Cal set the multipart transport and 22,000,000-byte route limit on
  5 December 2026. Raw references use less Worker memory than base64 JSON.
- On 5 December 2026 I chose one image retry after a ChatGPT 401 and
  renewal. Fresh account discovery uses the renewed login. A turn check
  before each paid request keeps a turn that ends during routing from
  starting image generation.
- A Codex session on a ChatGPT sign-in runs with
  `features.image_generation=false`. Reason: the gateway refuses the
  route of the built-in tool, so its calls always fail, and
  `generate_image` replaces it.
- The Codex settings give the `conductive` MCP server a tool timeout of
  10 minutes. Reason: Codex stops an MCP call after 300 seconds by default (Codex 0.170.0),
  and an image can take two minutes or more.
- On 5 December 2026 the Claude `conductive` MCP entry got a fixed
  `timeout` of 30 minutes. Reason: an inherited `MCP_TOOL_TIMEOUT`, from
  the org env vars or from the repository's Claude settings, could
  otherwise stop an image call early. A per-server value wins over each
  global limit, and 30 minutes keeps today's limit for long
  `run_with_secrets` and `run_mac_command` calls. This replaces the first
  call of the same day, which kept Claude's defaults.
- On 5 December 2026 I passed the flag in the helper's tool context from
  the first command of the active turn. A replacement helper keeps that
  value. Each agent start clears an inherited value when the flag is off.
- The agent instructions do not name the tool. The tool description and
  the CLI help say to show the image as a Markdown image in the reply, and
  that a call can take minutes. Reason: a session keeps the same agent
  instructions for its whole life, as
  [Session instructions](../docs/protocol/session-instructions.md) says,
  and the flag can change between two turns. The MCP server lists the tool
  only with the flag, so its description reaches exactly the turns that
  have it. This replaces the first call, a sentence in the instructions
  for each turn with the flag (5 December 2026).
- The route takes a `multipart/form-data` body: a `request` part with the
  inputs, and one file part with raw bytes for each reference image. The
  route has a body limit of about 22 MB. The reply is JSON with base64 PNG
  data. Reason: base64 JSON of 20 MiB of images is about 28 MB, and one
  Worker isolate has 128 MB for all its requests. Raw parts pass on to
  OpenAI with no decode. A lower limit of 7 MiB was not chosen, because
  two photos would not fit (5 December 2026).
- Error codes: an input refusal from OpenAI gives `invalid_input` (400),
  a content refusal `image_refused` (400), a refused login
  `image_login_refused` (403), a rate, quota, or plan limit
  `image_rate_limited` (429), and a failure or no answer
  `image_upstream_unavailable` (502). Reason: each keeps the meaning of the
  OpenAI error with no login data (5 December 2026).
- An own endpoint as the default Codex login gives no image tool, and no
  other Codex login pays. Reason: with "Use for every member" on, an admin
  can then keep the images of the org away from OpenAI (5 December 2026).
- The tool refuses an existing output path and an unwritable folder
  before it calls the Worker, so the known save failures cost nothing. A
  save that still fails after the paid request says that the login paid
  (review finding 85, 5 December 2026). It creates the
  missing folders of the path. A relative path counts from the current
  folder of the call. The reply gives an absolute path (5 December 2026).
- On 5 December 2026 I chose to write the PNG to a temporary file beside
  its destination. The tool publishes the file only if that path is free.
  This preserves a file created while the Worker makes the image.
- The Worker checks only the form of `size`. OpenAI checks the value,
  because the sizes that `gpt-image-2` accepts on the ChatGPT route are
  not verified (5 December 2026).
- The Worker cancels the request to OpenAI when the tool ends its call,
  as the model gateway does. Each request asks for an opaque background,
  as Codex's own tool does (5 December 2026).
- The tool row of the chat stays the generic row of a workspace tool. The
  agent shows the image in its answer. So the change has no screen and no
  mockup work.

### Compatibility

- The image tool flag is an optional field. An older runner ignores it, so
  its agents get no tool. An older Worker sends no flag.
- An older `conductive` program lists no tool, also with the flag.
- The route is new, so no older caller uses it.

### Risks to check

- The probe showed only the request of the ChatGPT image route, with a fake
  server. The answer shape, the sizes that it accepts, and the form of an
  edit request need a check with a real ChatGPT sign-in.
- An image login that is a ChatGPT sign-in spends the image limits of the
  plan of that member. An OpenAI API key bills its account per image. The
  org login rule changes, so the legal pages and the guides must say this.

Contract owners:

- [Agent tools](../docs/protocol/agent-tools.md) and
  [Agent tool access](../docs/protocol/agent-tool-access.md).
- A new protocol page, `docs/protocol/image-calls.md`.
- [Org logins](../docs/protocol/org-logins.md) and
  [Tokens and secrets](../docs/protocol/tokens-and-secrets.md).
- [Model gateway: requests and answers](../docs/protocol/model-gateway-requests.md),
  for the ChatGPT egress that the image call reuses.
- [Isolation](../docs/protocol/isolation.md).
- The [tools README](../tools/README.md), the
  [cnd-tools README](../crates/cnd-tools/README.md), the
  [Worker tools README](../worker/tools/README.md), the
  [model gateway README](../worker/model-gateway/README.md), and the
  [runner README](../runner/README.md).

## Milestone 1: Documentation and protocol

Depends on: none

The protocol docs state the image call, its access, the image login, and
the changed use of the org login. The legal pages and the guides say who
pays for an image.

- [x] Add `docs/protocol/image-calls.md`: the image login, the flag, the
      route, its inputs and limits, its error codes, the upstream of each
      login kind, the file that the tool writes, and the design calls
      above with their reasons.
- [x] Update the architecture pages where they say that the model gateway
      is the only path from a sandbox to a login, or that a turn bills only
      the login of its session: `docs/architecture.md`,
      `docs/architecture/components.md`, `data-and-trust.md`,
      `sandbox-software.md`, and `docs/protocol/automation-risks.md`.
- [x] Add the image route to "Request bodies" in
      `docs/protocol/access-and-security.md`.
- [x] Update `docs/protocol/agent-tools.md`: 28 Worker calls, with the
      image call in the list and a link to the new page.
- [x] Update `docs/protocol/agent-tool-access.md`: the image call is a
      write, and it uses the image login of the sender.
- [x] Update `docs/protocol/org-logins.md`: an org login also pays for the
      images of each turn whose sender takes it as the default login.
- [x] Update `docs/protocol/tokens-and-secrets.md` and
      `docs/protocol/isolation.md` where they say what a login pays for or
      reaches.
- [x] Add the new page to the index of `docs/protocol/README.md` and of
      the architecture doc, where they list pages.
- [x] Read the Terms page in `src/marketing/terms.ts` and the Privacy page
      in `src/marketing/privacy.ts` in full. Update each sentence that
      says what a login pays for, or what goes to OpenAI. Set the
      effective date of the Terms when its text changes.
- [x] Read each guide in `src/marketing/docs/` in full, and update each
      sentence that restates a changed fact, such as in `agent-logins.md`.
- [x] Check each relative link of each changed Markdown file.

## Milestone 2: The image tool flag in the turn command

Depends on: none. It changes no doc, and the design of this plan gives
its contract, so it runs beside Milestone 1.

The Worker finds the image login at each turn start and sends the flag.

- [x] Add an optional image tool flag to `RunnerTurn::Turn` in
      `crates/cnd-runner-interface/src/runner_commands.rs`, with
      `serde(default)`. Regenerate the TypeScript with
      `cargo run -p cnd-runner-interface --example export_bindings`.
- [x] Add one Worker function that gives the image login of a sender in
      an org: the default Codex login, when it is an OpenAI API key or a
      ChatGPT sign-in that the app can use. Reuse the default login code
      of the org logins.
- [x] Set the flag in each `turn` command that the workspace Durable
      Object sends, also for a wake, a late secret answer, and an
      automation run.
- [x] Add Worker tests: the flag for an API key, a ChatGPT sign-in, and an
      org login with its switch on. No flag for an own endpoint, a refused
      renewal, or no Codex login.

## Milestone 3: The Worker image route

Depends on: 2

- [x] Add `POST /v1/tools/images/generate` to the machine host routes and
      the token gate, in `worker/tools/`. Check the calling turn and the
      sender as each write does.
- [x] Check the inputs with the limits of the design calls. Refuse a bad
      input with HTTP 400 and `invalid_input`.
- [x] Call the API key upstream, with `gpt-image-2`. Use a JSON body for a
      generation and a multipart body for an edit.
- [x] Call the ChatGPT upstream through the egress container. Reuse the
      token renewal, the account header, and the routing of
      `worker/model-gateway/`. Build the two image paths in the tool
      route and keep them outside the turn-token gateway.
- [x] Map the OpenAI errors to Worker errors that keep their meaning,
      such as a content policy refusal or a rate limit, with no login data.
- [x] Add tests with fake OpenAI and ChatGPT servers: both login kinds,
      generations and edits, no login, a changed login, a refused input,
      and an upstream error.
- [x] Update `worker/tools/README.md` and `worker/model-gateway/README.md`.

## Milestone 4: The CLI command and the MCP tool

Depends on: 3

- [x] Add `generate_image` to `crates/cnd-tools/src/mcp-tools.json`. List
      it only when `CONDUCTIVE_IMAGE_TOOL` is `1`.
- [x] Add `conductive images generate --prompt <text>` with `--size`,
      `--quality`, `--reference <path>` up to four times, and `--out
      <path>`. Refuse it without the flag. Update `help.txt`.
- [x] Read the reference images from disk, check their type and size, and
      send them to the Worker.
- [x] Write the PNG file. Refuse to replace an existing file. Create the
      folder of the default path. Return the path, the size, and the
      revised prompt, never the image data.
- [x] Add Rust tests for both adapters: the hidden tool, the refusal
      without the flag, the default path, an existing file, the reference
      images, and a Worker refusal.
- [x] Update `tools/README.md`, `tools/calls.md`, and
      `crates/cnd-tools/README.md`. Change the count of Worker calls to 28.

Verification logs are in `.context/image-generation-tool/` with the prefix `m4-`.

## Milestone 5: The runner and the agent settings

Depends on: 4

- [x] Pass the flag from the `turn` command to the env of the `conductive`
      MCP server, for Claude and for Codex, in `runner/sdk-helper/` and in
      `crates/cnd-runner/`.
- [x] Give the `conductive` MCP server of Codex a tool timeout of 10
      minutes. Check the MCP tool timeout of Claude, and set it to 10
      minutes when it is shorter.
- [x] Turn off the built-in image tool of Codex with
      `features.image_generation=false`.
- [x] Add runner tests for the env var and the Codex settings.
- [x] Update `runner/README.md` and `runner/behavior.md`.

Verification logs are in `.context/image-generation-tool/` with the prefix `m5-`.

## Milestone 6: Verification, commit, review, and pull request

Depends on: every other milestone

- [x] Run the targeted tests, the complete gate `npm run check`, and the
      Rust checks named in `CLAUDE.md`.
- [ ] Smoke-test the tool in the local dev app from a Claude session and a
      Codex session. Use a real OpenAI API key and a real ChatGPT sign-in,
      which Cal connects. Check a generation, an edit with a reference
      image, and a session with no Codex login. Save the images and the
      log under `.context/image-generation-tool/`.
- [x] Commit with Conventional Commits and push the branch.
- [x] Review the complete local diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [x] Open the pull request. Its description gives the decisions and the
      design calls of this plan with their dates, a permalink to this plan,
      and the follow-up items that the change adds.

## Milestone 7: Documentation for image decisions 3, 4, and 5

Depends on: none

The protocol, the legal pages, the guides, and the READMEs state the
model choice, the streamed upload with its retry, and the narrower
sign-out rule.

Design calls of 5 December 2026, mine:

- The call takes an optional `model`: `gpt-image-2.6-sunburst` or
  `gpt-image-2.6-flare`. Without it, the call uses
  `gpt-image-2.6-sunburst`. Reason: OpenAI suggests it for detailed work,
  and the first use, the video key frames, needs detail. The CLI takes
  `--model`. The tool descriptions say when to choose each.
- The retryable error after a renewed login is HTTP 409
  `image_login_renewed`. The tool sends the same files once more on it,
  and gives the error to the agent after a second one.
- A bad input that the Worker finds while it streams aborts the upstream
  request before its end, so OpenAI gets no complete request.
- The tool sets `resend: true` in the `request` part of its one resend
  after `image_login_renewed`. On a resend, a 401 on the paid request
  gives `image_login_refused`, starts no new renewal, and saves no
  sign-out. Reason: this meets image decisions 4 and 5 together, and
  stops a loop of renewals and uploads for a login that the account check
  accepts and the image route refuses.
- `image_model_unavailable` names the model of the call and says that
  the other model can still work. Reason: an agent should not give up on
  images when only one model is refused.
- The protocol docs give two reasons that Cal did not state, as my calls:
  image decision 3 D was not chosen because the agent then cannot choose
  the model for its task, and image decision 4 A and B were not chosen
  because each refuses a call when the isolate is busy.

- [x] Update `docs/protocol/image-calls.md`: the model input and its
      default, the streamed upload and its checks, the retry, the new
      error code, and the sign-out rule of image decision 5.
- [x] Update `docs/protocol/tokens-and-secrets.md` for image decision 5.
- [x] Update the other protocol docs and READMEs that name `gpt-image-2`.
- [x] Read the Terms and the Privacy page in full, and the guides in
      `src/marketing/docs/`. Replace the model name with both successors.
      Set the effective dates.

## Milestone 8: The Worker for image decisions 3, 4, and 5

Depends on: none. The design of this plan gives its contract.

- [x] Add the optional `model` to the shared request type in
      `crates/cnd-runner-interface/src/tools/images.rs`, as a closed set of
      the two names. Regenerate the TypeScript.
- [x] Send the chosen model on both login paths. Keep the
      `image_model_unavailable` mapping.
- [x] Stream each upload once: run every check, the account routing, and
      the renewal before the first reference byte goes out. Pass the
      reference parts on as they arrive, as multipart for an API key and as
      streamed JSON data URLs for a ChatGPT sign-in. Check the part order,
      the count, the total size, and each file signature on the way. Abort
      the upstream request before its end on a bad input. Keep no copy.
- [x] After a 401 on the paid request, renew the login and answer HTTP 409
      `image_login_renewed`.
- [x] Save the ChatGPT sign-out only when the account check refuses the
      renewed login, with the guarded write through the task owner. Map a
      newer login or a running renewal to a retryable error.
- [x] Tests for each of these, with fake upstreams, and a memory test that
      shows that a call holds no whole upload.

## Milestone 9: The tool for image decisions 3 and 4

Depends on: 8

- [x] Add the `model` input to the MCP schema and `--model` to the CLI,
      with help and descriptions.
- [x] On `image_login_renewed`, send the same files once more.
- [x] Tests for both adapters.

## Milestone 10: Verification, review, and pull request

Depends on: 7, 8, and 9

- [ ] Run the complete gate and the Rust checks.
- [ ] Review the diff of milestones 7 to 9 with the `implementation-review`
      skill. Its `fix now` findings become `fix after merge`, except a
      critical finding, which goes to Cal.
- [ ] Delete this plan, and open the pull request.

## Post-merge follow-up (non-blocking)

- [ ] Make the video key frames of the Mokly launch film with the tool in
      production, as the first real use.
