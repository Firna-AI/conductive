# Antigravity turns that no person typed

Status: the switch for turns that no person typed, its checks, and the Gemini models of automations are not built yet. [The Worker milestone](../../plans/antigravity-agent.md#milestone-6-the-worker) and [the app milestone](../../plans/antigravity-agent.md#milestone-7-the-app) build them.

This page belongs to [Antigravity sign-in](antigravity-sign-in.md). It
holds the requirements and the decisions in force for the turns that no
person typed and that run a Gemini model on a Google sign-in. That doc
holds the terms of the Google sign-in, and says what an Antigravity
decision number names. The terms are also those of the
[architecture doc](../architecture.md#terms). A decision number names a
dated record, as [Decision numbers](../architecture.md#decision-numbers)
says.

## Terms

- **Turn that no person typed:** a turn of one of these kinds:
  - a turn of an [automation run](automation-runs.md)
  - a turn of the first message of a `create_workspace` call or a
    `create_session` call
  - a turn of a `send_message` call to another session
  - a turn of a [watch wake](session-watches.md)
- **The switch:** the switch "Let turns that no person typed use your
  Google sign-in" in the Antigravity section of the Agents tab of Account
  settings.

## The switch

- Each Google sign-in has the switch, under the share setting
  (Antigravity decision 10 D). The switch is off by default.
- While the switch is off, no turn that no person typed runs on that
  Google sign-in. While it is on, such turns run Gemini models on it under
  the existing rules.
- The switch belongs to the Google sign-in. A turn uses the Google
  sign-in that the existing login rules choose, such as the sign-in of the
  automation owner or of the sender of the calling turn. The switch of
  that sign-in decides.
- Only the member who owns the sign-in sees and changes its switch.
- Each new sign-in starts with the switch off, also after a Sign out.
  Reason: the share setting starts off in the same way, as
  [The share setting](share-setting.md) says.
- Reason for the switch: Google's terms and FAQ set no limit on prompts
  that no person typed. They permit a call of `agy` as a tool or a
  subagent of another harness, and its headless mode. The switch lets each
  member choose whether such turns use their Google sign-in.
- Gemini models kept out of automations and create calls were rejected.
  Both allowed with no switch were rejected. Only `create_workspace`
  allowed was rejected.

## While the switch is off

- A `create_workspace`, `create_session`, or `send_message` call whose
  message would run on a Google sign-in with the switch off gets a
  refusal. Its cause names the switch by its label. Examples are a call
  that names a Gemini model, and a `send_message` call to a session with a
  Gemini model.
- A `create_workspace` call or a `create_session` call that names no model
  takes the default model that [Workspace calls](workspace-calls.md#create-a-workspace)
  and [Session calls](session-calls.md#start-a-session) give. That default
  belongs to one member. When it is a Gemini model and the switch of that
  member is off, the call takes the default choice of the app.
- Reason: these follow the existing refusal for a login that cannot be
  used, and a call that names no model keeps working.
- A watch wake that would start a turn on a Google sign-in with the switch
  off starts that turn, and the turn fails with the cause that names the
  switch.

### Automations

- The model picker of an automation offers the Gemini models, as each
  other model picker does.
- An automation with a Gemini model saves while the switch of its owner
  is off. Its form then shows a hint for its owner: "To run Gemini models,
  turn on “Let turns that no person typed use your Google sign-in” in
  Agents." Agents links to the Agents tab of Account settings.
- Another member reads the hint "Runs can use Gemini models after Cal
  turns on “Let turns that no person typed use your Google sign-in”." with
  no link. Cal stands for the owner.
- Each run of it fails at the start, before the create, and creates no
  workspace. For the owner, the cause reads "“Let turns that no person
  typed use your Google sign-in” is off in your account.", with Turn it
  on. Another member reads "… is off in Cal's account." with no action.
- Reason: the automation runs as soon as the owner turns the switch on,
  with no change. The Runs list names the real cause.
- Such a failed run counts toward the three failed runs in a row that turn
  an automation off (decision 513 B). Reason: it is a failed check before
  the create, as the other such failures are.
- The hint and the cause name the switch by its label. Only the owner gets
  the link to the Agents tab, as with the Connect Claude action of a
  failed run.
- When the default model of the owner is a Gemini model and the switch is
  off, a new automation gets the default choice of the app.

## Without a Google sign-in

- A member without a Google sign-in has no switch. A turn that no person
  typed on a Gemini model then follows the rules of a missing login, as
  for each agent.
- The default rule above treats such a member as a member whose switch is
  off.
- An automation with a Gemini model whose owner has no Google sign-in
  shows its owner the hint "To run Gemini models, sign in to Google in
  Agents." Another member reads "Runs can use Gemini models after Cal
  signs in to Google."
- Each run of it fails at the start with the cause "You aren't signed in
  to Google." and Sign in to Google. Another member reads "Cal isn't
  signed in to Google." Such a failed run counts toward the three failed
  runs in a row too.
- Reason: the switch shows only under a sign-in, so a hint that names the
  switch would lead to a tab without it.
- Sign in to Google of a failed run opens the Agents tab. It starts no
  sign-in there. Reason: the member chooses to spend the time of a sign-in
  computer.

## Risks

- Risk: while the switch is on, text that steers a turn that no person
  typed can make a command copy the sign-in files while that turn runs.
  An example is a comment on the pull request of an automation run.
- A copy has the reach that
  [Accepted risks](antigravity-sign-in.md#accepted-risks) states, also to
  the Google Cloud projects of the account (Antigravity decision 9 A).
  [Automation risks](automation-risks.md#risks-that-stay-open) states the
  other risks of automations.
- Risk: while the switch is on, such turns spend the Google AI plan of
  the member while no person watches.
