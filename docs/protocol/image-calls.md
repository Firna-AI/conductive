# Image calls

This doc holds the requirements and the decisions in force for the image
call of the workspace tools. The call makes one image that the Codex login
of the sender pays for, and the tool writes the image to a file in the
sandbox. This doc covers who gets the call, its inputs, its model, its
refusals, the file and the reply, older runners and tools, and the risks.
[Image calls: the upload to OpenAI](image-uploads.md) covers the upstream
of each login, the body of the call and its stream to OpenAI, and the
renewal of a ChatGPT sign-in during a call. This doc belongs to
[Agent tools](agent-tools.md). The terms are those of
[Agent tool access](agent-tool-access.md#terms) and of the
[architecture doc](../architecture.md#terms).

A decision number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. An image
decision number, such as image decision 1, names the dated record of one
decision of the change that adds the image call. Its plan keeps these
records while the change is open. Its pull request keeps them after the
merge.

## Terms

- **Image login:** the Codex login that pays for the images of a turn. It
  is the [default login](org-logins.md#the-default-login) of the sender
  for Codex, in the org of the calling workspace, when that login is an
  OpenAI API key or a ChatGPT sign-in.
- **Image tool flag:** a field of the `turn` command that tells the agent
  runner that the sender of the turn has an image login.

## The call

| Call | MCP tool | CLI command | Route | Needs |
| --- | --- | --- | --- | --- |
| Make an image | `generate_image` | `conductive images generate` | `POST /v1/tools/images/generate`, with a `multipart/form-data` body | An active turn and an image login |

- Claude agents and Codex agents get the same call (image decision 1).
  Reason: the Codex login of the sender pays, so no org stores a separate
  key, and Claude agents get images too.
- An OpenAI API key as a secret of the org, used through
  `run_with_secrets`, was rejected. Each org must then store a separate
  key, and Claude agents get no tool.
- Gateway routes for the image tool of Codex were rejected. Only Codex
  sessions on a ChatGPT sign-in would then get images.
- Each call makes one image, with one of two image models of OpenAI, as
  [The model](#the-model) says. The call takes no count and no
  background.
- The call is a write. So it needs an active turn, and it acts for the
  sender, as [Agent tool access](agent-tool-access.md) says. Reason: the
  call spends the login of the sender.

## Who gets the call

- An agent gets the call only in a turn whose sender has an image login
  at the start of the turn (image decision 2). The `turn` command of such
  a turn carries the image tool flag, also when a wake, a late answer to a
  secret request, or an automation run starts the turn.
- The workspace tools of each turn follow the flag of that turn. A message
  that joins a running turn keeps the flag, as it keeps the sender.
- With the flag, the MCP server lists `generate_image`. Without it, the
  MCP server does not list the tool, and the CLI refuses the command with
  a message that names the missing Codex login. The CLI keeps the command
  in its help. Reason: an agent reads the MCP tool list to choose a tool,
  and the help of the CLI is static.
- The flag decides only what the agent sees. Each call uses the image
  login that the sender has at the time of the call. Reason: agent code
  can set the flag, and a login can change during a turn.
- The image login is the default Codex login of the sender, also in a
  Claude session and in a Codex session on another login. Reason: one rule
  then serves Claude and Codex sessions, as the default login already
  serves the sessions, the agent tools, and the automation runs.
- An own endpoint gives no image login, also as the org login. Reason: the
  app cannot know whether an endpoint serves the image API of OpenAI, so
  the call would fail for many endpoints.
- So a sender whose default Codex login is an own endpoint has no image
  login. Another Codex login of the sender does not take its place.
  Reason: the fixed order of the default login decides which login serves
  a member. So an admin who turns on "Use for every member" for a Codex
  org endpoint keeps the images of the org away from OpenAI.

## Inputs and limits

- The CLI takes the inputs as
  `conductive images generate --prompt TEXT [--model MODEL] [--size SIZE] [--quality QUALITY] [--reference PATH]... [--out PATH]`.
  The MCP tool takes the same inputs.
- The prompt holds 1 to 32,000 characters, because OpenAI takes up to
  32,000.
- The model is `gpt-image-2.6-sunburst` or `gpt-image-2.6-flare`, as
  [The model](#the-model) says.
- The size is `auto`, or a size in pixels as `WIDTHxHEIGHT`, such as
  `1024x1024`. The Worker checks the form, and OpenAI checks whether the
  model takes the size.
- The quality is `low`, `medium`, `high`, or `auto`. The default of the
  size and of the quality is `auto`.
- The call takes up to four reference images, as paths of files in the
  sandbox. Each is a PNG, JPEG, or WebP file. Together, the files hold at
  most 20 MiB, or 20,971,520 bytes.
- A call with reference images asks OpenAI for an edit of them. Reason:
  an image often must keep the composition of a sketch or a photo, and
  the image tool of Codex also takes reference images.
- An input outside these limits gets HTTP 400 with the error code
  `invalid_input`. OpenAI then gets no complete request, so the login pays
  for nothing, as [The stream](image-uploads.md#the-stream) says.
- The tools send the inputs as a `multipart/form-data` body of at most
  22 MB, as [The body](image-uploads.md#the-body) says.

## The model

- The call takes an optional model: `gpt-image-2.6-sunburst` or
  `gpt-image-2.6-flare` (image decision 3). The CLI takes it as
  `--model MODEL`, and the MCP tool as the field `model`.
- Reason: OpenAI deprecated `gpt-image-2`. Its notice of 10 November 2026
  shuts that model down in its API on 10 February 2027, and names these
  two models as the replacements.
- A launch with `gpt-image-2` and a switch before the shutdown was
  rejected, because it needs a second release and a second change of the
  Terms on a fixed date.
- One model for each login kind was rejected, because the two login kinds
  then no longer share one contract.
- One model for all calls, from a setting of the deployment, was rejected,
  because the agent then cannot choose the model for its task.
- Without a model, the call uses `gpt-image-2.6-sunburst`. Reason: OpenAI
  suggests it for detailed work, and the first task of the tool, the key
  frames of a launch video, needs detail.
- OpenAI suggests `gpt-image-2.6-flare` for fast iteration.
- Risk: no call with a real ChatGPT sign-in has checked yet that the
  ChatGPT image routes take these two models. Until such a check passes,
  a call on a ChatGPT sign-in can get `image_model_unavailable`.

## The upstream

[The upstream](image-uploads.md#the-upstream) states the routes of OpenAI
that each login calls, what each request carries, the reply, the end of a
call, and its deadline.

## Refusals

- The checks of each write apply, as
  [Tokens and turns](agent-tool-access.md#tokens-and-turns) and
  [The sender](agent-tool-access.md#the-sender) say.
  The workspace token, the calling turn, and the sender must still pass
  these checks right before the Worker sends the paid request to OpenAI.
  A token that fails the check gives HTTP 401 `workspace_token_invalid`.
- A sender without an image login gets HTTP 403 with the error code
  `image_login_required`. The message says that the sender needs a Codex
  login that is an OpenAI API key or a ChatGPT sign-in.
- Each error of OpenAI reaches the agent with an error code that keeps its
  meaning. Its message never holds the login.
  - OpenAI refuses an input, such as a size: HTTP 400 with
    `invalid_input`.
  - OpenAI refuses the prompt or an image under its content rules:
    HTTP 400 with `image_refused`.
  - OpenAI refuses the login: HTTP 403 with `image_login_refused`. The
    next entry is the one exception.
  - An image route refuses a ChatGPT sign-in with HTTP 401, in a call that
    is not a resend: HTTP 409 with `image_login_renewed`, after the Worker
    renewed the login. The tool then sends the call once more, as a
    resend.
  - OpenAI limits the rate, the quota, or the plan of the login: HTTP 429
    with `image_rate_limited`.
  - OpenAI does not offer the image model, including a `model_not_found`
    refusal or HTTP 404: HTTP 502 with `image_model_unavailable`. The
    message names the model of the call. It says that a retry with that
    model does not help, and that the other model can still work. A
    silent switch to the other model was rejected, because the agent
    chose the model.
  - OpenAI fails, does not answer, sends an incomplete PNG, or sends a
    JSON image reply above 32 MiB: HTTP 502 with `image_upstream_unavailable`.
- [Renewal during a call](image-uploads.md#renewal-during-a-call) states
  when a ChatGPT sign-in gets a renewal, when it becomes unusable, and
  when a newer login or a running renewal gives
  `image_upstream_unavailable`.

## The file

- The tool decodes the complete PNG, then writes it as a file in the
  sandbox. The reply never
  holds the image data. Reason: the data would fill the context of the
  agent, and the chat shows the image from its file.
- A call can name the path of the file. A relative path counts from the
  current folder of the call, as for [Start](service-calls.md#start).
- Without a path, the tool writes the file to the `images` folder of the
  [context folder](repository-folders.md#the-context-folder), as
  `.context/images/<time>-<short id>.png`. The short random ID keeps two
  calls apart. Reason: Git ignores the context folder, and All files
  lists its files.
- The tool creates each missing folder of the path.
- The tool never replaces a file. Before it calls the Worker, it refuses
  a path that exists and a folder where it cannot create a file. These
  checks avoid the known save failures before the paid request.
- A save can still fail after OpenAI made the image, for example when
  another process creates the path during the call. The error then says
  that the login paid for the image, why the save failed, and that a new
  call pays again.
- The file has mode `0644`, so that each user of the sandbox can read it.
- The reply gives the absolute path of the file, the width and the height
  of the image in pixels, and the revised prompt when OpenAI gives one.
  Reason: the chat reads an absolute path in the repository folder as a
  file of the tree, as
  [Files in answers](file-mentions-answers.md#files-in-answers) says.
- The chat shows the call as each other call of the workspace tools, with
  no picture. The agent shows the image in its answer as a Markdown image,
  because it picks the images that show its result, as for screenshots.
  [Pictures in answers](file-mentions-answers.md#pictures-in-answers)
  states how the chat shows it, also a file above the read limit.

## Tool descriptions

- The description of `generate_image` and the help of the CLI say that
  the call makes one PNG image, and that the Codex login of the sender
  pays for it. Reason: the agent then makes an image only when the task
  needs one.
- They name both models and the default. They say to choose
  `gpt-image-2.6-sunburst` for detailed work, and `gpt-image-2.6-flare`
  for fast iteration.
- They tell the agent to show each image in its answer as a Markdown image
  of the path that the reply gives.
- They say that a call can take several minutes. Reason: Claude stops a
  shell command after 2 minutes by default.
- The help of the CLI also says that the command works only in a turn
  whose sender has an image login.

## The agent programs

- A Codex session on a ChatGPT sign-in runs with the image tool of Codex
  off. Reason: the gateway refuses the route of that tool, so each of its
  calls fails, and `generate_image` takes its place.
- Each agent waits at least 10 minutes for a call of the MCP server of the
  workspace tools. Reason: Codex 0.170.0 stops an MCP call after 300 seconds by
  default, and an image can take two minutes or more.

## Older runners and tools

- The image tool flag is an optional field of the `turn` command. It needs
  no new runner protocol version.
- An older runner ignores the flag, so its agents get no image call. An
  older Worker sends no flag, with the same result.
- Older workspace tools list no image call, also with the flag. A cloud
  computer gets newer tools with its sandbox software, as
  [Updates](sandbox-software.md#updates) says.

## Risks

- Risk: an image login that is a ChatGPT sign-in spends the image limits
  of the ChatGPT plan of the sender. An OpenAI API key bills its account
  for each image.
- Risk: an org OpenAI API key pays for the images of each member whose
  default Codex login it is, as [Risks](org-logins.md#risks) says. An
  automation run makes images that its owner pays for, while no person
  watches.
- Risk: the app counts no image, and it sets no limit on the images of a
  login. Only the limits of OpenAI apply.
- Risk: while a turn runs, each process in its sandbox can make images in
  the name of that turn. So a member with a terminal there can spend the
  Codex login of the sender, also during a Claude session.
- Risk: OpenAI gets the prompt and the reference images. An agent can put
  code or other data of the org in them, also in a Claude session or in a
  session on an own endpoint.
- Risk: the confirmations of OpenAI in
  [Agent logins](tokens-and-secrets.md#agent-logins) name the model
  gateway, not the image call. No confirmation covers a ChatGPT sign-in
  through the app, so OpenAI can block this use.
