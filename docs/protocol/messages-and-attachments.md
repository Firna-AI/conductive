# Messages and attachments

Status: the notice for a missing Google sign-in and the turns of Antigravity are not built yet. [The Worker milestone](../../plans/antigravity-agent.md#milestone-6-the-worker) and [the app milestone](../../plans/antigravity-agent.md#milestone-7-the-app) build them.

This doc holds the requirements and the decisions in force for the messages
of a session. It belongs to
[Chat and events](chat-and-events.md), which covers the agents, the
sessions, what the chat shows, and the events.
[Message attachments](message-attachments.md) holds the files that a
message carries.
[The title of a new workspace](workspace-and-session-names.md#the-title-of-a-new-workspace)
holds the title that a new workspace takes from its first message. The
terms are those of the [architecture doc](../architecture.md#terms). A
decision number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. An own
endpoint decision number names a decision of the change that adds the own
endpoint logins, and an org login decision number names a decision of the
change that adds the org logins, as
[Tokens and secrets](tokens-and-secrets.md) says. An Antigravity decision
number names a decision of the change that adds the Antigravity agent, as
[Antigravity sign-in](antigravity-sign-in.md) says.

## Messages

- The composer chooses the model, the effort, and the fast mode of each
  message, and with the model its agent (decision 19).
- A change to another model of the same agent stays in the session
  (decision 51).
- A model of another agent opens a new session with that agent, and the
  draft moves there with its files, each at its place in the text.
- A session with no message yet keeps a model of another agent. The
  session then changes its agent, and keeps its starter. The login check
  runs again for the new agent, and the first message takes the default
  login of the starter for that agent. The user asked for this change, so
  that an empty session opens no second tab. Reason: no agent conversation
  exists before the first message, so no history stays behind.
- Reason: neither SDK can switch agents inside one session. A hand-over of
  the transcript to the other agent was rejected. The user chose the way
  that Conductor works.
- When the sender cannot use the login of a session, a message starts a
  new session on the default login of the sender (decision 115).
  [The default login](org-logins.md#the-default-login) states that login.
  A Try again does the same.
- No sender can use the login of a session while the app cannot use that
  login. A login cannot be used, for example, after its starter leaves the
  org or removes it, or after an admin removes the org login.
- Another member also cannot use the personal login of a session while
  its starter does not share it (decision 116). Each member of the org can
  use the org login of a session.
- The workspace checks the login of the session again when it accepts each
  message. When no login serves the sender for the agent either, the
  workspace refuses the message and starts no session.
- The new session has none of the earlier history. Its record names the
  first session in `sourceSessionId`, and the chat links to it. The first
  session keeps its history and its login.
- A copy of the first conversation, and a move of the first session to
  another login, were rejected.
- The reply to a message or a Try again carries the record of the session
  that took it. A repeat of the same message gets the same session.
- The session record shows the result of the last login check in
  `loginAvailable`. Each tab gets a changed result. The check does not ask
  the provider whether it accepts the login.
- For an empty session, the same check names the starter's current default
  owner in `defaultLogin`, as [The default login](org-logins.md#the-default-login)
  says. Every reader gets that owner. The field is absent when no login
  serves the starter, and after the first accepted message fixes `login`.
- The same check shows in `loginShared` whether the starter shares a
  personal login with the other members. Every member reads the same
  value. Each tab gets a changed value. `loginAvailable` stays true for a
  login that only the starter can use. The org login has no share setting,
  so `loginShared` is true for a session on the org login.
- The workspace does not watch the logins or their share settings for
  changes. So a tab can show an old result until the next check.
- The record can already show that the login of the session cannot be
  used. The composer then says before the send that the message starts a
  new session. The composer of another member also says so when the
  starter does not share the login. When no login serves the member for
  the agent, the composer shows the notice of a missing login instead.
- Reason: the composer shows before the send which login a message uses. A
  record without the share setting was rejected, because the composer then
  names the login of the starter until the send.
- When a message runs on the login of another member, the composer names
  that member inside the message box, such as "Priya's login". A line under
  the box was rejected, because the box then moved between sessions.
- The label names an own endpoint login in the same way, such as "Priya's
  login". A label that names the host of the endpoint was rejected, because
  the members of an org trust each other with their logins (own endpoint
  decision 5).
- When a message runs on the org login, the composer names the org in the
  same way, such as "Acme's login". It does so for each member, also for
  the starter. It does so also for the first message of a new session or
  of a new workspace that takes the org login.
- The composer names no login when a message runs on the user's own login.
  A name for the own login was rejected, because it tells the user nothing
  new.
- The composer attaches files to a message, as [Attachments](#attachments)
  says.
- [The send key](create-a-workspace.md#the-send-key) gives the key that
  sends a message from the composer (decision 143 of PR #73).
- A message shows in the chat at once when the user sends it, and the
  composer clears at once. A message that the Worker refuses leaves the
  chat and goes back to the composer with its files, before any text that
  the user typed during the send. A notice says that it did not send.
  Reason: a message that stayed in the composer until the reply made each
  send feel slow.
- A send with no answer, or with a server error, can still reach the
  Worker. When the chat later shows that message, the message did send. The
  notice that it did not send then goes. The composer empties when it holds
  only that message, unchanged since the failure. A composer that the user
  changed keeps its text. Reason: a notice and a draft of a message that
  the chat shows tell the user to send it a second time.
- The composer shows a notice when no login serves the user for the agent
  of the chosen model (decision 33, org login decision 4). The user then
  has no usable personal login, and the org has no usable org login. The
  composer shows no such notice when the message runs on the login of
  another member or on the org login.
- For a Gemini model, the notice offers Sign in to Google. Send stays off,
  and no message waits for the sign-in (Antigravity decision 6, closed as a
  design call). In a workspace, Sign in to Google opens the sign-in card on
  the cloud computer of the workspace. In New workspace, it uses a sign-in
  computer. [Signing in](antigravity-sign-in.md#signing-in) states both.
- The first message of a new workspace creates the workspace, as
  [Create a workspace](create-a-workspace.md)
  says. The app accepts that message before the sandbox is ready
  (decision 14).
- A message from the agent tools follows these rules. Its text ends with
  the lines of [The `Sent by:` line](session-calls.md#the-sent-by-line).
- The app also accepts a later message while the sandbox is not ready
  (decisions 14 and 130). Examples are the first start, a resume, and the
  error state of a failed first start.
- The workspace keeps such a message, and gives it to the agent when the
  sandbox is ready. The agent of each session gets these messages in the
  order that the workspace accepted them (decision 130).
- A message that waits for the sandbox shows no label of its own. A label
  under each such message was rejected, because the start steps, or the
  bar of a failed first start, already show that the sandbox is not ready.
- A queue in the browser was rejected, because a closed tab would lose the
  message.
- Reason: a failed first start keeps its workspace and its queued messages,
  as [Create a workspace](create-a-workspace.md#a-failed-first-start)
  says. So members can add work at once, and an accepted message survives
  a reload of the tab. A hold of later messages in the composer until the
  first start succeeds was rejected for these reasons.
- While the login of the session can be used, a message that the starter
  sends during a turn joins that turn. A message of another member joins it
  too, on the org login or while the starter shares the login. Such a
  message goes to the agent at once, unless files must reach the cloud
  computer first, as [Attachments](#attachments) says. The agent reads it
  at its next tool call.
- The composer uses its placeholder to show that a message steers the
  running turn. It shows no steer hint under the message box.
  Reason: a hint under the box moves it when the user starts to type.
- In a turn without tool calls, the agent reads such a message when the
  turn ends.
- A message that the workspace accepted stays in its session, also when the
  login of the session is gone later. The same holds for a message of
  another member when the starter stops sharing the login later. A turn
  that needs that login then fails and names the cause. Try again can then
  start a new session.
- Stop interrupts the running turn. The chat shows an interrupted turn as
  stopped, not as an error.
- The chat names the member who pressed Stop: "Priya stopped the agent",
  or "You stopped the agent" to Priya (decision 72). The workspace
  records that member when the Stop request arrives. The runner cannot
  set it, because agent code runs on the same cloud computer.
- A turn that stops with no Stop request, such as when the cloud
  computer stops, shows "The agent stopped".
- A close of a session that stops its turn counts as a Stop of the member
  who closed the session. So the chat names that member too. Reason: that
  member confirmed the stop when the close asked first, as
  [Sessions](agents-and-sessions.md#sessions) says.
- When a turn gets more than one stop, its line names the first one.
- [Stops by the workspace tools](#stops-by-the-workspace-tools) states the
  line of a stop by an agent.
- While the login of the session can be used, the next message of the
  starter after a stop continues the same session. The next message of
  another member does the same, on the org login or while the starter
  shares the login.
- A turn that fails names the cause, and Try again retries the turn.
- A Claude turn does not fail at the first drop of its model answer, as
  [Dropped answers](dropped-answers.md) says.
- When the cloud computer cannot run a turn's login kind, the turn fails
  with a cause and sends no credential to its runner (decision 174).
- For a ChatGPT sign-in, the cause offers two ways to continue. An admin
  rebuilds the org image, then the member starts a new workspace. Or the
  member connects an OpenAI API key.
- For a Google sign-in, the cause offers the first way only. Reason:
  Antigravity has no API key login.
- The same rule applies to a message that joins a turn. A reconnect
  does not repeat a failed turn or send its credential again.
- Try again can retry only the newest turn of a session, and only when that
  turn failed (decision 97). It sends the retry message that the failure
  names.
- The session record names that message in `retryMessageId`. In every
  other case, the field holds null, also after a refused end. Each tab gets
  the record from the session routes and the `session.updated` events.
- A message or a Try again that starts a new session also sets
  `retryMessageId` of the first session to null.
- The chat shows Try again only on the failed turn whose retry message the
  record names.
- The retry route refuses each other message of the session with HTTP 409
  and the error code `retry_not_available`. The chat then says in plain
  words that only the newest failed request can run again.
- Reason: a tab that missed newer events can still show an older Try again.
  A check in the chat alone was rejected, because such a tab could send an
  older message again. The agent would then answer out of order.
- [The title of a new workspace](workspace-and-session-names.md#the-title-of-a-new-workspace)
  states how a small model of Workers AI names a workspace that has no
  name, from its first message (decision 184).

### Fast mode

- [Fast mode](fast-mode.md) states the Fast switch of the model menu, the
  models that show it, its changes, and who may turn it on. It also states
  the speed of a turn that cannot run fast, and the end of such a turn.

### Messages from the bar

- An [agent action](github-banner.md#agent-actions) of the pull request bar
  sends its fixed prompt as a message of the member who clicks, to the
  session that the member saw last, with its model, its effort, and its
  fast mode.
- It follows each rule of a message from the composer, and the draft stays
  as it is. The chat shows it as a message of that member, with no mark of
  the action. Reason: an action is a message (decision 220).
- [Merge latest](command-palette-actions.md#merge-latest) of the command
  palette sends its fixed prompt in the same way.

### Stops by the workspace tools

- A stop through the workspace tools names no member (decision 279). This
  holds for `stop_session`, and for each `close_session` that stops a
  turn.
- The chat shows "Stopped from" and the session chip of the sending
  session, as [Session chips](workspace-links.md#session-chips) says. The
  sending session is the session of the calling turn.
- The workspace records the sending session when the stop request
  arrives, as it records the member of a Stop. It takes that session from
  its own record of the calling turn, never from the call.
- Reason: the member whose message started the calling turn pressed
  nothing. The same chip names the session of a tool message, as
  [The `Sent by:` line](session-calls.md#the-sent-by-line) says.
- A line that names that member, as if the member pressed Stop, was
  rejected (decision 279). Members would then believe that a colleague
  stopped their agent. A line that names both the member and the session
  was rejected too, because the chip already tells the truth.
- The line names the sending session also when an agent stops its own
  session.
- The [mockup catalogue](../mockups/catalogue.md) draws the line at
  `app/chat/agent-stops`, with its words.

### Dropped answers

- [Dropped answers](dropped-answers.md) states what a Claude turn does
  when its model answer drops before it is complete.

## Attachments

[Message attachments](message-attachments.md#attachments) states the size
limit, the upload, the storage, the copy into the cloud computer, and the
deletion of the files of a message. It also states the files in the
message field, their drop, their place in the text, and the files of a
sent message.

## Workspace links

[Workspace links](workspace-links.md) states how each composer, sent message, and agent answer shows workspace links.
