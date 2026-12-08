# Antigravity sign-in

Status: the Antigravity agent and its Google sign-in are not built yet. [The runner milestone](../../plans/antigravity-agent.md#milestone-5-the-runner-and-the-sdk-helper), [the Worker milestone](../../plans/antigravity-agent.md#milestone-6-the-worker), and [the app milestone](../../plans/antigravity-agent.md#milestone-7-the-app) build them.

This doc holds the requirements and the decisions in force for the Google
sign-in of Antigravity, the third agent of the app. It covers Google's
rules, the one sign-in of each member, the two places to sign in, the
sign-in computer, the sign-in files of each turn, Sign out, the loss of
access to an org, where the Gemini models run, and the accepted risks. It
belongs to [Tokens and secrets](tokens-and-secrets.md), which covers the
other agent logins. [Agents](agents-and-sessions.md#agents) covers the
agents themselves. The terms are those of the
[architecture doc](../architecture.md#terms) and the terms below.

A decision number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. An
Antigravity decision number, such as Antigravity decision 7, names the
dated record of one decision of the change that adds the Antigravity
agent. Its plan keeps these records while the change is open. Its pull
request keeps them after the merge. A design call is a decision that the
agent of that change made under the existing rules. The same record keeps
it.

## Terms

- **Antigravity:** the third agent of the app. It is Google's command-line
  program `agy`. It runs the Gemini models on the Google AI Pro or Ultra
  plan of the member.
- **ACP:** the Agent Client Protocol. A client sends prompts to an agent
  program and reads its events, as JSON-RPC over stdin and stdout.
- **Google sign-in:** the Antigravity login of one member. It is a
  personal login.
- **Sign-in files:** the files in which `agy` keeps a Google sign-in.
- **Google profile folder:** the folder of one `agy` process in a cloud
  computer. It holds the sign-in files of one turn or of one sign-in.
- **Sign-in card:** the card above the composer of a workspace that shows
  the steps of a Google sign-in.
- **Sign-in computer:** a short-lived cloud computer that runs only one
  Google sign-in.
- **Generation:** the number of one Google sign-in of a member. Each new
  sign-in of the member gets a new generation.

## Google's rules

- Clause 6 of the Antigravity Additional Terms, in force from 1 December
  2026, bans three uses:
  - Antigravity credentials, such as OAuth tokens, used directly in
    software outside the official program.
  - A changed or bypassed program, or the program used as a raw model
    proxy for another agent loop.
  - Entitlements shared, pooled, or resold across users.
- The clause permits the unchanged program through its supported
  interfaces. Examples are ACP, `agy -p`, MCP servers, skills, rules, and
  hooks.
- A violation suspends the Antigravity access of the member, with an
  appeal. It does not touch the Google account.
- The app runs only Google's unchanged `agy`, in the cloud computer,
  through ACP (Antigravity decision 1 C). The app never calls a Google
  model address itself. It never calls an internal API of Google.
- Reason: Google allows a Google AI plan only inside its own program.
- An own endpoint login for a Gemini model was rejected, because it uses
  no Google AI plan. `agy` with a Gemini API key through the model gateway
  was rejected for the same reason. It stays a later change.
- `agy` in a container on the app's servers was rejected. Reason: `agy`
  runs its tools itself, and the app's servers would keep the Google
  sign-ins. An "ask Gemini" tool on the app's servers was rejected for the
  same reason, and because Gemini would not be a model of the picker.
- A gateway that adds the Google sign-in to each model request, and a
  gateway that calls `agy` for each model request, were left out. Clause 6
  bans both.

## One sign-in for each member

- Each member has at most one Google sign-in (Antigravity decision 7 B). It
  serves each workspace of each org of the member, as decision 21 says for
  each personal login.
- The Worker keeps an encrypted copy of the sign-in files of each member,
  with the email of the Google account that `agy` reports. No response
  gives the sign-in files to a browser.
- Reason: Cal found a sign-in in each workspace unworkable. A sign-in in
  each workspace was rejected for that reason, also as a first release.
- A key that only the browser of the member holds was rejected. Reason:
  the browser must then be open at each start, and turns that no person
  starts would fail.
- The Google sign-in is the one exception to decision 120, which says that
  no agent login enters a sandbox (Antigravity decisions 1 C and 7 B). Its
  sign-in files reach a cloud computer only for a sign-in and for a turn,
  as this doc says.
- Antigravity has no org login. Reason: Google bans pooled entitlements.
- Antigravity has no API key login and no own endpoint login.
- The default login of a member for Antigravity is their own Google
  sign-in. The order of [The default login](org-logins.md#the-default-login)
  does not apply, because no org login exists.
- The share setting of a Google sign-in follows the Claude rule, as
  [The share setting](share-setting.md) says (Antigravity decision 2 A).

## Signing in

- A member signs in once. After that, no screen asks for a sign-in until
  the member signs out.
- A member starts the sign-in in one of two places (Antigravity decision
  8 C):
  - In a workspace, the sign-in card uses the cloud computer of that
    workspace.
  - In Account settings, Get started, and New workspace, the sign-in uses
    a [sign-in computer](#the-sign-in-computer).
- A sign-in only in a workspace was rejected, because a member could not
  sign in before a first workspace. A sign-in only in Account settings and
  Get started was rejected, because a member in a workspace would leave it
  to sign in.
- A sign-in in the Worker without `agy` was left out, because Google's
  terms ban it. A sign-in on the Mac of the member was left out, because
  only the Mac app could run `agy` there.
- The cloud computer runs the sign-in of `agy` in a new Google profile
  folder. The runner reads the Google sign-in address from `agy`, and sends
  it to the Worker. The Worker sends it only to the browser of that
  member.
- The member opens the address, signs in to Google, and pastes the code
  from Google's page. The Worker sends the code only to the runner of that
  sign-in. The runner gives it to `agy`.
- After the sign-in, the runner sends the sign-in files to the Worker. It
  then removes the Google profile folder. The Worker stores the files for
  that member, with the email of the Google account.
- The sign-in address, the code, and the sign-in files never go into the
  chat history, an event log, or a Worker log. Reason: each of them gives
  access to the Google account.
- Each new sign-in gets a new generation. It starts with sharing off, also
  after a Sign out, as [The share setting](share-setting.md) says.
- A sign-in ends 15 minutes after its start, in both places. Reason: one
  limit for both places, the life of a ChatGPT device code.

### In a workspace

- A member without a Google sign-in who picks a Gemini model sees the
  notice for a missing login, with Sign in to Google, as
  [Messages](messages-and-attachments.md#messages) says. Send stays off.
- Sign in to Google opens the sign-in card on the cloud computer of the
  workspace. The card shows the address, the code field, a wrong code, and
  the end of the sign-in.
- A pick of a Gemini model starts nothing. When the cloud computer does
  not run, the Sign in action of the card starts it. Reason: the member
  chooses to spend the cloud time.
- The sign-in also ends when the member picks a model of another agent.
  At its end, the card says that the link expired, with Try again.
- No message waits for the sign-in (Antigravity decision 6, closed as a
  design call). Reason: the existing rule of the notice for a missing
  login already keeps Send off.

### The sign-in computer

- A sign-in computer starts from the
  [software image](software-image.md#the-software-image). It starts with no
  env var, no token of a workspace, and no repository, as the build
  sandbox of the software image does. Reason: the software image holds no
  org data, and it exists before the first build of an org ends.
- On a provider account without a software image, such as `e2b`, a
  sign-in computer starts from the base image of that account. It then
  installs the newest release, as a first build there does. Reason: the
  software image lives only in the `boat` account, and the rule of a first
  build already covers the other accounts.
- It starts on the provider account of the org that the member uses: the
  open org, or the org of Get started.
- A person with no org gets the provider account that the weights pick for
  a new org, as [The account of an org](provider-accounts.md#the-account-of-an-org)
  says. Reason: Get started and Account settings can offer the sign-in
  before the first org exists.
- A sign-in computer belongs to no workspace and to no org image.
- It runs the program `conductive` in a sign-in mode. That program
  connects to the Worker with a one-time sign-in token. The token reaches
  only the sign-in routes of that member, and only for that one sign-in.
- The Worker deletes the sign-in computer at the end of the sign-in, at
  Cancel, and 15 minutes after the start of the sign-in. Reason: an unused
  computer costs money.
- The sign-in steps show that the start can take about a minute.

## The sign-in files of a turn

- The credential of each Antigravity turn carries the sign-in files of the
  login of its session. It carries no turn token. The
  [model gateway](model-gateway.md) has no Antigravity route.
- The runner writes the files into a new Google profile folder for one
  `agy` process, before `agy` starts. Only the sandbox user can read the
  folder and its files.
- When `agy` exits, the runner sends the files back to the Worker when
  they changed, such as after a renewal of a token. This is the write-back.
  The runner then removes the folder. This holds at each end of a turn.
- The Worker keeps the newest copy. It stores a write-back only when the
  write-back belongs to the current generation of the member. Reason: a
  turn that ends after a Sign out must not store the sign-in again.
- The runner treats the sign-in files as opaque bytes. It never reads
  their content, and it never calls Google with them. Reason: only `agy`
  uses the sign-in.
- Before its first connection, the runner removes each Google profile
  folder that a crash left.
- Before a turn or a later message reaches a runner, the app checks that
  the runner can use a Google sign-in (decision 174). A runner that does
  not declare it gets no command and no sign-in files. The turn fails with
  a recovery cause, as [Messages](messages-and-attachments.md#messages)
  says.
- On a personal login, the workspace gives the sign-in files to the runner
  only while the starter of the session is a member of the org who is not
  suspended, as
  [Agent logins in a sandbox](isolation.md#agent-logins-in-a-sandbox) says.

## Sign out

- The Antigravity section of the Agents tab of Account settings shows the
  email of the Google sign-in, the share setting, and Sign out. Without a
  sign-in, it shows Sign in to Google.
- Sign out removes the Worker's copy, and ends the current generation.
- A turn that runs at Sign out keeps its sign-in files until it ends. Its
  write-back stores nothing.
- After Sign out, the composer of the member shows the notice for a
  missing login for each Gemini model, in each workspace.
- Sign out does not end a copy outside the Worker. A removal of
  Antigravity's access in the Google account ends every copy.

## Loss of access to an org

- A person who loses access to an org gets no Antigravity turn there
  (Antigravity decision 4 E). A person loses access by a leave, a removal,
  a suspension, or a deleted account. So no sign-in files of that person
  reach the sandboxes of that org after the loss.
- A Google profile folder stays in a sandbox only while its owner passes
  the login access rule: a member of the org who is not suspended.
- When a person loses access to an org, the Worker first stops each
  running Antigravity turn on the Google sign-in of that person in the
  org. Only then does the runner remove the sign-in files. Reason: the
  model gateway stops the turns of the other agents at their next request
  in that case, and Antigravity has no gateway route.
- So a removal by the allowed list below never deletes the folder of a
  running turn of an allowed member.
- The Worker tells each runner which members may keep a Google profile
  folder. The runner removes each other folder at its hello and at each
  regular connection check. When the read of that list fails, every
  folder stays.
- The start command of each sandbox removes every Google profile folder
  before the startup script of the org runs. Reason: the sign-in files
  live in a sandbox only during a turn, so each folder at a start is a
  leftover of a crash.
- The Leave dialog shows a note to a person with a Google sign-in. The
  Antigravity section of the Agents tab shows the same note. The note says
  that a copy can outlive the removal, and that a removal of Antigravity's
  access in the Google account ends every copy. Reason: a copy made before
  the loss stays usable. Other people need no note.
- A removal that keeps the files and refuses the turns was rejected,
  because an admin's removal gives the person no time to sign out. A
  removal at a leave only was rejected, because it misses a suspension and
  a deleted account. A removal at each named cause was rejected, because
  the app has no event for some causes. A removal without the note was
  rejected, because the person would not learn how to end the copies.
- [When a member leaves](orgs-and-members.md#when-a-member-leaves) states
  the other effects of a leave.

## Where the Gemini models run

- Automations and the `create_workspace` tool cannot choose a Gemini model.
  The Worker refuses an automation or a create call that names one.
  Reason: Google's terms can limit prompts that no person typed.
- An automation run or a create call that names no model takes the default
  model of its owner. When that default is a Gemini model, it takes the
  default choice of the app instead. Reason: a refusal would fail runs
  and calls that worked before.
- Session calls, such as `create_session` and `send_message`, and the
  wakes of a watch follow the existing rules with a Gemini model.
- [Explain](explain.md#the-explanation) takes the saved default model of
  the member who presses it. With a Gemini model and no Google sign-in,
  Explain gets the refusal for a missing login.

## Accepted risks

- Risk: each process in the sandbox can read the sign-in files while a
  turn on them runs. So can each member of the org with a terminal there
  (Antigravity decision 1 C).
- Risk: a copy of the sign-in files works outside Conductive. It works
  until the member removes Antigravity's access in the Google account.
- Risk: Google can read the Worker's copy as the use of Antigravity
  credentials outside its program, which clause 6(a) bans. Google can then
  suspend the Antigravity access of the member. Cal accepted this risk on
  8 December 2026 (Antigravity decision 7 B).
- Risk: Google may flag one token that many cloud computers use.
- Risk: two copies can conflict when `agy` renews its token. The Worker
  keeps the newest write-back.
- Risk: while the owner shares a Google sign-in, other members spend it.
  Google's terms forbid that, as [The share setting](share-setting.md)
  says.
