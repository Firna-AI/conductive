# Tokens and secrets

This doc holds the requirements and the decisions in force for tokens and
secrets. It covers the workspace token, the GitHub tokens, the secrets that
users enter, and the agent logins that users connect. It belongs to
[Access and security](access-and-security.md), which covers sign-in, the
gates of the Worker, the request bodies, and the content security policy.
[Secrets](secrets.md) covers the secrets that agents use in one command,
after a member allows it. The terms are those of the
[architecture doc](../architecture.md#terms). A
decision number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. A gateway
decision number names a decision of the change that adds the
[model gateway](model-gateway.md), as that doc says. An own endpoint
decision number, such as own endpoint decision 9, names the dated record of
one decision of the change that adds the
[own endpoint logins](own-endpoint-logins.md). Its plan keeps these records
while the change is open. Its pull request keeps them after the merge. An
org login decision number, such as org login decision 4, names the dated
record of one decision of the change that adds the
[org logins](org-logins.md). Its plan keeps these records while the change
is open. Its pull request keeps them after the merge. A secrets decision
number names a decision of the change that adds [secrets](secrets.md), as
that doc says. An instabox decision number names a decision of the change
that adds Instabox as the third sandbox provider, as
[Workspaces and sandboxes](workspaces-and-sandboxes.md) says.

## The workspace token

- Each workspace has its own workspace token.
- With the token, the sandbox of the workspace can do these things:
  - connect its agent runner to the Durable Object of its own workspace
  - get a GitHub token for its own workspace
  - make the reads of the agent tools in its org, at any time: list and get
    the workspaces, list the repositories of its org image, the sections
    of its org, and the models of the app, list, read, and get the
    sessions, get the messages, and list the previews (decisions 257 and
    277)
  - make the writes of the agent tools in its org while a turn of its
    workspace runs: create, rename, move, and archive workspaces, start,
    rename, close, stop, and watch sessions, send messages, create and
    delete sections, and open and close previews (decision 277)
  - ask for a command on the Mac of the sender of a turn that runs now,
    through the agent tools
  - list the secrets of its org at any time, and run a command with the
    secrets that a grant allows while a turn of its workspace runs, as
    [Secret requests](secret-requests.md) says
  - make an image with the [image login](image-calls.md#terms) of the
    sender of a turn of its workspace, while that turn runs
- [Agent tool access](agent-tool-access.md) states the reach of these
  calls and the rights that each write uses.
- The token allows nothing else. It can never answer a request for a Mac
  command or for a secret, and it can never choose the Mac that gets a
  request.
- With the token, the sandbox gets the value of a secret only in the reply
  to a run call that a grant allows.
- Each write of the agent tools and each Mac command request acts for a
  sender. The Worker reads the sender of each such request from its own
  record of the turn that runs now.
- It never takes a sender from the sandbox, and it never uses the
  workspace owner in place of the sender.
- Reason: agent code runs in the sandbox, so a sender that the sandbox
  names can be false.
- At each such request, the Worker checks that the sender is still a
  member of the org of the workspace.
- [Agent tools](agent-tools.md#mac-commands) states the Mac command
  requests. [The sender](agent-tool-access.md#the-sender) states the
  sender of each write of the agent tools.

## GitHub tokens

[GitHub tokens](github-tokens.md) states the rules for Git, the GitHub CLI, and repository copies in image builds.

## Secrets that users enter

- The app stores the env var values, the values of the
  [secrets](secrets.md), and the agent logins encrypted. It also keeps the
  host of an own endpoint in plain text, as
  [Own endpoint logins](own-endpoint-logins.md) says.
- The values of env vars are write-only. The settings never return a
  stored value to the browser, whatever the mark of the env var.
- The value of a secret goes back to the browser only when an admin
  reveals it, one value at a time, as [Reveal](secrets.md#reveal) says
  (secrets decision 2 A).
- An admin marks each env var of the org as secret or not secret
  (decision 133). Each env var is secret until an admin clears its mark.
  The value of a secret env var is a secret value.
- An admin can change the mark of an env var without a new value.
- A changed mark applies at the next start of each sandbox, as a changed
  value does. The chat history and the start logs from before that start
  keep their text.
- The Durable Object of the workspace hides each exact copy of a secret
  value in the text that screens show from each runner event. It does
  this before it checks, stores, or sends the event. It uses the values
  and the marks of every start since the last cold boot of the sandbox, as
  each filter of secret values in this section does (instabox decision
  7 G).
- Reason: a program that kept running through a memory stop can still
  print an old secret value. So such a value stays hidden until the next
  cold boot, also after an admin changes it or clears its mark.
- The Durable Object does this for each runner, also for an older runner
  from an org image or a saved disk. It also hides a copy that consecutive
  text events of one answer split, as
  [Answer text secrets](answer-text-secrets.md) says.
- Reason: an org image or a saved disk can hold an older runner. A filter
  of secret values in the runner was rejected, because an older runner
  does not have it.
- The Durable Object also hides each value that a run with secrets used,
  as [The exact-copy filter](secret-requests.md#the-exact-copy-filter)
  says.
- With complete tool details, the Durable Object hides these copies before
  it cuts a long tool detail, as [Tool detail secrets](tool-detail-secrets.md) says.
- Risk: older runners and fallback connections still cut before the filter.
  So the start of a value that crosses the cut can show. The risk ends when
  both sides support complete tool details. A stopped workspace can keep an
  older runner with no time limit. Stored tool details keep their text.
- The app keeps the real path of each file, the real name of the default
  branch of each repository, and the real name of the base branch of each
  workspace. Reads, diffs, and the file lists use them. The browser gets
  these real values, so a secret value can show in the data that the
  browser gets and sends (decision 145).
- Screens show a separate label of each path and branch name. The label
  hides each exact copy of a secret value.
- Reason: a hidden path or branch name names nothing real, and two hidden
  paths can become equal. File IDs in place of real paths were rejected,
  because they change the file API.
- The runner hides the workspace token and each turn token that it got
  since it started, in the text that screens show. It does this before it
  saves or sends an event.
- It hides each whole copy of such a token, at any length.
- It also hides each run of 21 or more consecutive characters of such a
  token, from any place in the token. It counts each Unicode scalar value
  as one character.
- It also hides a whole token or such a run when consecutive text events
  of one answer split it.
- The rule does not check whether a run is secret. So it also hides a
  public run of 21 or more characters of a token.
- A run of 20 or fewer characters shows, unless it is a whole token or
  lies in a longer hidden run.
- Reason: with this rule, a cut or a change of text before the filter
  cannot show a long part of a token (the user's decision of 18 November
  2026). A rule that each cut runs after the filter, and a type for
  filtered text, were rejected. New code can still cut text before the
  filter.
- Reason: the limit is longer than each fixed public start of a token,
  such as `sk-ant-oat01-`. The longest such start has 20 characters. So
  text that holds only such a start does not change.
- Risk: a run of 20 or fewer characters outside a hidden run still shows,
  and so does a changed or encoded token. Several short runs, such as the
  lines of a wrapped token, can together show the token.
- Risk: an older runner, from an org image or a saved disk, hides only
  whole tokens until it updates, as [Updates](sandbox-software.md#updates)
  says. The rule changes no runner message, so such a runner keeps
  working. No filter in the Worker hides a part of these tokens.
- A start log hides each exact copy of a secret value and of the workspace
  token before a browser gets it.
- The Worker hides the secret values, the workspace token, and the turn
  tokens in the text of a skill tab before a browser gets it, as
  [The read](skill-tabs.md#the-read) says.
- The app does not hide the value of an env var that is not secret. So
  each reader of the chat or of a start log can see such a value.
- Reason: the admin knows which values are secrets. A length rule, where
  only values of 8 or more characters count, was rejected, because it
  guesses. A mask of every value was rejected, because it also hides
  short, common values, such as `1`, in ordinary text.
- Risk: the app hides only exact copies of a secret value. A changed or
  encoded value still shows. File content, diff content, and the terminal
  hide no value. So the file tab of the `SKILL.md` of a repository skill
  can show a value that its skill tab hides.
  The mark does not keep a value from the agent or from a member with a
  terminal, because each sandbox gets the env vars of its org.
- Risk: the runner does not hide secret values. So its saved events on the
  disk of the sandbox can hold them, as the agent sessions there do.

## Agent logins

- Each user connects their personal logins in Account settings. An admin
  connects the org logins of an org on the Agents tab of the org settings,
  as [Org logins](org-logins.md) says.
- A user connects Claude with a subscription token from
  `claude setup-token`, or with an Anthropic API key (decisions 24 and 37).
- A user can also connect each agent with an own endpoint, as
  [Own endpoint logins](own-endpoint-logins.md) says.
- A user connects Codex with a device code sign-in to their ChatGPT plan,
  or with an OpenAI API key (decision 175).
- The Agents tab of Account settings starts the device code sign-in. It shows the code,
  the OpenAI verification page, and the expiry. A code expires after 15 minutes.
- The Worker alone holds the pending device state, encrypted for that
  signed-in user. A poll reports waiting, connected, expired, or failed
  with a cause. The Worker removes the pending secret when the flow ends.
- An unfinished ChatGPT sign-in can complete only while the member's Codex
  login matches the login at its start.
  A removal or save of that login ends each unfinished sign-in with a
  cause that asks for a new code.
  A save followed by removal can restore an absent login before the next poll.
  That sign-in can still complete.
- When a poll gets no response, HTTP 429, or HTTP 5xx, the form waits and
  polls again until the code expires.
  Any other poll failure shows its cause.
- After a sign-in completes, each poll returns the current Codex login status.
  A removed login is disconnected. The sign-in state stays connected until expiry.
- Started sign-in exchanges and renewals keep their credential writes alive
  after the initiating request ends, within the Worker's background-task limit.
- The Worker stores the access token, refresh token, ID token, account ID,
  and expiry encrypted as one login. No browser response returns them.
- The real ChatGPT sign-in never enters a sandbox. A runner without its
  support gets no credential, as [Isolation](isolation.md#agent-logins-in-a-sandbox) says.
- Only the Worker renews this login. It renews before expiry and serializes
  renewals for each login. It saves the rotated refresh token before
  using the new access token. A refused renewal makes the login unusable
  with a cause, until the user signs in again.
- On the model gateway, a second OpenAI 401 after a successful renewal
  does the same. In an image call, a 401 after a successful renewal does
  the same only when the account check of OpenAI sends it. A refusal by
  an image route alone changes no login state, as
  [Renewal during a call](image-uploads.md#renewal-during-a-call) says.
- A late 401 for a token that a newer renewal or sign-in replaced saves
  no cause.
- A concurrent 401 never ends a renewal in flight. It waits for the
  newer login as [the model gateway](model-gateway.md#how-the-agents-reach-the-gateway) says.
- A copied login file was rejected. Its single-use refresh token would
  compete with the member's own Codex for renewal.
- Risk: OpenAI sends hosted apps to its Sign in with ChatGPT waitlist.
  This device code flow uses the sign-in of the Codex program instead
  (decision 175 changes decision 37). OpenAI can block this use.
- Anthropic gave the operator permission to use `claude setup-token`
  tokens (decision 37).
- Anthropic confirmed to the operator on 9 November 2026 that the
  [model gateway](model-gateway.md) can carry subscription tokens (gateway
  decision 1). OpenAI confirmed to the operator on the same day that the
  gateway can carry OpenAI API keys.
- That OpenAI confirmation covers API keys only. It does not cover a
  ChatGPT sign-in through the app.
- Risk: Anthropic plans to make bare mode the default, and bare mode reads
  no subscription login. A later release of the agent program can then
  stop the tokens.
- Risk: a revoked sign-in or a refused renewal stops later requests.
  So does a second OpenAI 401 on the model gateway after renewal, or an
  account check that refuses the renewed login in an image call.
  The member must sign in again. Sandbox code can still copy and spend
  the turn token while its turn runs.
- Risk: an admin of a ChatGPT workspace can enforce Codex settings, such as
  the approval policy, the sandbox mode, hooks, and the allowed MCP servers. On a
  sign-in to that workspace, these settings can replace the settings that
  the runner gives Codex. Hooks and MCP commands run in the sandbox of
  the org, with its access. A rule that moves Codex off the gateway fails
  the turn (decision 173).
- Risk: the email, account ID, and workspace name of the signed-in account reach
  the sandbox. Its processes and members with terminal access can read them.
- A sign-in inside a sandbox was rejected, because the login would stay on
  the disk of one workspace.
- A user's personal logins serve all of that user's orgs (decision 21). An
  org login serves only the members of its org (org login decision 1 B).
- The app uses a personal login only for the turns of the sessions that
  its owner started on it, with two exceptions. The Worker reads the
  model list of an own endpoint with its key, at the times that
  [Own endpoint logins](own-endpoint-logins.md) gives. An OpenAI API key
  or a ChatGPT sign-in also pays for the images of each turn that its
  owner sends in an org where it is the default login of its owner, as
  [Image calls](image-calls.md) says.
  The login itself never reaches a sandbox, as
  [Agent logins in a sandbox](isolation.md#agent-logins-in-a-sandbox)
  says. The GitHub token of a turn still belongs to its sender, as
  [GitHub tokens](#github-tokens) says.

### Own endpoint logins

[Own endpoint logins](own-endpoint-logins.md) holds these requirements.

### Org logins

[Org logins](org-logins.md) holds the requirements of the org logins, the
Agents tab of the org settings, and the default login of a new session.
