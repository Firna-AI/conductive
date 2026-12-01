# Wake-ups: delivery and ends

This page belongs to [Wake-ups](wake-ups.md), which states the wake-up
calls. It states how a wake-up reaches its session at its time, whose
rights it uses, and what happens when it can start no turn. It also
states what a Stop, a close, and an Archive do to the pending wake-ups.
[Wake-ups: the chat](wake-ups-chat.md) states what the chat shows. The
terms are those of [Wake-ups](wake-ups.md#terms) and of the
[architecture doc](../architecture.md#terms). A decision number names a
dated record, as [Decision numbers](../architecture.md#decision-numbers)
says. A wake-up decision number names a decision of the change that adds
the wake-up calls, as [Wake-ups](wake-ups.md) says.

## Delivery

- At its time, a wake-up reaches its session as a watch wake reaches its
  calling session. So the rules of [Delivery](session-watches.md#delivery)
  hold for it, with three exceptions. These rules cover the turn and the
  login of a [late answer](secret-late-answers.md#late-answers), the
  access checks at delivery, the pause during an org suspension, the
  retries, and the start of a stopped cloud computer.
- The exceptions are the sender of its message, as
  [The sender of a wake-up](#the-sender-of-a-wake-up) says, a closed
  session, as [Close](#close) says, and a wake-up that can start no turn,
  as [A wake-up that can start no turn](#a-wake-up-that-can-start-no-turn)
  says.
- Delivery also pauses while the org is deleted, as during an org
  suspension. After a Restore, delivery follows the current access checks,
  so a wake-up can fire late. When the app deletes the data of the org, its
  pending wake-ups go too.
- Reason: a Restore brings the org back as it was, as
  [Delete org](delete-org.md) says. An automation also runs once after a
  Restore for the times that it missed.
- The woken turn uses the current model, effort, and fast mode of the
  session. Reason: a late answer does the same.
- A wake-up that joins a waiting Claude turn keeps the deadline of that
  turn, as [The time limit](background-work.md#the-time-limit) says.

### The sender of a wake-up

- The message of a wake-up names its setter as its sender (wake-up
  decision 8 E). This holds also when the wake-up joins a running turn of
  another member. So the agent gets the
  [sender line](message-lines.md#the-sender-line) of the setter.
- A turn that a wake-up starts acts for the setter, under the login rules
  of the setter. So its GitHub token, its Mac requests, and the writes of
  its workspace tools follow the setter.
- A running turn that a wake-up joins keeps its own sender and the rights
  of that sender, as for a message of another member that joins a turn.
- After a stop or restart without an explicit Stop, a later turn of the
  session takes each unanswered wake-up. When the cloud computer stops,
  that later turn can start it again under the setter's current rights.
- After a failure, a later turn takes each unanswered wake-up that joined
  the failed turn. When a wake-up started the failed turn, the usual
  Try again rule applies. A failed turn that passes a wake-up to a later
  turn offers no Try again.
  [Messages](messages-and-attachments.md#messages) gives the retry rule.
- Refusal of an outdated runner fails the turn and ends its wake-up there.
- That later turn acts for the setter, also when messages of other members
  move with the wake-up. The messages and the wake-up keep their order.
- At delivery, the membership and session login checks apply to the
  setter. When the wake-up joins a running turn of another member, they
  apply also to the sender of that turn.
- The checks of the setter apply again before the agent gets the wake-up,
  also in a later turn. When the setter fails them then, the wake-up ends
  with the line of a wake-up that could not start. Other messages of that
  turn still reach the agent. If the wake-up supplied the first message
  and the turn could already have started, the app stops that turn before
  a later turn takes the remaining messages.
- Reason for wake-up decision 8 E: a later turn then never gives a
  wake-up the rights of a member who did not set it. The joined turn keeps
  its rights, as with a message of another member.
- A wake-up message that names the sender of the turn that it joins, as a
  watch wake does, was rejected. A later turn that takes the wake-up would
  then act for that member, who did not set it.
- A new run of the wake-up checks before a later turn takes the wake-up
  was rejected too. It is a larger change, and the checks of the setter
  before the agent gets the wake-up cover each path.
- A watch wake and a late answer keep their own rules, as
  [Delivery](session-watches.md#delivery) and
  [Late answers](secret-late-answers.md#late-answers) say.

### A wake-up that can start no turn

- One rule differs from a watch. A wake-up that can start no turn ends
  with an end line that says that it could not start (wake-up decision
  4 B). A watch sends nothing in that case.
- Examples are an archived workspace, a setter who left the org, a starter
  who no longer shares the login with the setter, and a login that is
  gone. A closed session is not such a case, because the wake-up opens it
  again, as [Close](#close) says.
- The line names the action that gets the agent going again, in the words
  of a [late request](secret-late-answers.md#late-answers), as
  [End lines](wake-ups-chat.md#end-lines) says.
- The wake-up then ends for good. A later Restore or new login does not
  bring it back. So the agent goes on only after that action and a new
  message.
- Reason for wake-up decision 4 B: a member saw the pending wake-up, so its
  loss with no word reads as a fault. A late request is the closest rule.
- A wake-up that ends with no line was rejected for that reason. A wake-up
  that stays pending until the session can start a turn was rejected,
  because it can then fire very late.

## Stop

- An explicit Stop drops each pending wake-up that the stopped turn set
  (wake-up decision 6 B). Each pending wake-up that an earlier turn set
  stays, with its Cancel.
- A wake-up that a Stop drops ends at once. It starts no turn, and it
  leaves no end line of its own. The stop line counts it, as
  [The note of a Stop](wake-ups-chat.md#the-note-of-a-stop) says.
- This holds for Stop in the chat, for `stop_session`, and for a close that
  stops a turn. A `stop_session` of a session with no running turn stops
  no turn, so it drops no wake-up.
- While a turn of a chain of wake-ups runs, its Stop also drops the next
  wake-up that the turn set. So a member stops the chain with Stop, as
  [No limit](session-calls.md#no-limit) says for a loop. Between two turns
  of the chain, a member ends it with Cancel.
- Reason for wake-up decision 6 B: a member presses Stop to halt the turn
  in front of them, and each pending wake-up has its own Cancel.
- Two other rules were rejected:
  - A Stop that drops each wake-up that the session set before it, as a
    Stop drops the wakes of watches, with a stop line that names them. It
    ends the planned work of earlier turns, such as a wake-up for next
    week.
  - The same rule with no line. It ends that work too, and a loss with no
    word reads as a fault.
- A Stop that drops no wake-up was left out, because a member stops a
  chain of wake-ups with Stop. A question before Stop was left out,
  because Stop asks none.
- Each other stop keeps each pending wake-up. Examples are the idle stop of
  the cloud computer, a restart of the software, and the end of a turn
  when the cloud computer stops. Reason: a wake-up exists to survive such
  a stop.
- A pending wake-up holds no turn. So it keeps no cloud computer running,
  as [The stop](stop-and-resume.md#the-stop) says.

## Close

- A close keeps each pending wake-up of the session. A close that stops a
  turn is also an explicit Stop, so it drops the wake-ups that the turn
  set, as [Stop](#stop) says.
- At its time, a wake-up of a closed session opens the session again and
  starts its turn there (wake-up decision 7 D). The session opens again
  for every member, as a reopen from the session history does.
  [The reopened session](wake-ups-chat.md#the-reopened-session) states
  what the chat shows.
- When its time comes while a close waits for the stop of a turn, the
  wake-up waits until that close ends. It then opens the session again.
- A closed session still refuses each tool message with HTTP 409 and the
  error code `session_closed`, as
  [Send a message](session-calls.md#send-a-message) says. Only a wake-up
  of the session itself opens it again.
- Reason for wake-up decision 7 D: a close of an idle session asks
  nothing, and members close tabs to tidy the row. So a close must not end
  planned work. The wake-up comes from a turn of the session itself, so it
  opens the session as a reopen from the session history does.
- Three other rules were rejected:
  - A wake-up that ends at its time with the line "could not start,
    because the session was closed". That line waits in a closed session,
    where nobody looks.
  - A close that ends the pending wake-ups at once, with the line of a
    cancel by the member who closed. It ends planned work, and the close
    asks no question.
  - A close that asks first when wake-ups wait, and then ends them. It adds
    a question to the close of an idle session, which asks none, and it
    still ends the planned work.

## Archive

- An Archive keeps the pending wake-ups of the workspace. The read-only
  workspace shows them with no Cancel.
- At its time, a wake-up of a workspace that is still archived could not
  start. Its end line names the Archive as the cause.
- Reason: the Archive does not end a wake-up. So a Restore before its time
  keeps the work.
