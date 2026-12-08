# Session watch lines

This page belongs to [Session watches](session-watches.md). It holds the
requirements and the decisions in force for the two lines that a watch
shows in the chat of the calling session. The wake line shows at the end
of the watched turn. The waiting line shows while the watch waits. The
terms are those of [Session watches](session-watches.md#terms).

A decision number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. A watch
decision number names a decision of the change that adds the watch call.
A waiting-line decision number names a decision of the change that adds
the waiting line. The [mockup catalogue](../mockups/catalogue.md) draws
the wake at `app/chat/wakes`, and the waiting line at
`app/chat/wakes/waiting`.

## The wake line

- The calling session shows the wake as one line of the app (watch
  decision 6 B). It is not a message of a member, so the chat shows no
  bubble and no sender for it.
- The line gives "A turn finished in", "A turn failed in", or "A turn
  stopped in", then the session chip of the watched session. The chip also
  names its workspace, as [Session chips](workspace-links.md#session-chips)
  says.
- When the end of the watched turn has an end reason, the line adds it
  after " · ". It uses the words of
  [What the chat shows](chat-and-events.md#what-the-chat-shows), such as
  "Background work stopped at the time limit".
- The line gives no other fact of the watched turn. It holds no error
  text, no part of an answer, no member who stopped it, and no secret
  value. The agent reads the watched session for its result.
- Reason: the line stays short, and the details stay in their session. A
  line with only the end and the chip was rejected. So were a line with
  the stored error text and a line with a part of the last answer.
- One shared text gives these words to the chat, the agent, a copy, and
  `read_session`. So the texts cannot drift apart.
- The agent, a copy, and `read_session` get the session link of the
  watched session in place of the chip, such as
  `A turn finished in https://app.conductive.build/orgs/<org ID>/workspaces/<workspace ID>/sessions/<session ID>`.
- A copy gives the line with no heading of a sender. Its link stays whole
  when the text shows as Markdown, as the link of a stop line does.
- The chat, its loaded history, and a copy show each wake once, at its
  place in the order of the events, as [Events](chat-and-events.md#events)
  says.
- A wake line starts a new part of its turn, as a message during a turn
  does. It never folds, as
  [The work of a turn](chat-and-events.md#the-work-of-a-turn) says.

## The waiting line

- While a watch waits, the calling session shows its waiting line
  (waiting-line decision 1 B). The line gives only "Waiting for a turn in"
  and the session chip of the watched session.
- Reason: only the Worker knows each way that a wait ends, so the line is
  never wrong. A line that the browser finds from the `watching` results
  of `watch_session` in the chat was rejected. It misses each watch that
  `conductive sessions watch` sets, and it stays when no wake comes.
- Each watch that waits has its own line, in the order in which the
  watches were set. Reason: each line then changes into its own wake line.
- The lines sit below the last item of the chat. While a turn of the
  calling session runs, they sit above the line that shows the time of
  that turn. Reason: a wake during a turn joins that turn there.
- At the wake, the waiting line of the watch goes away. The wake line
  shows at its place in the order of the events, above the waiting lines
  that remain. So with one watch, the wake line takes the place of the
  waiting line.
- An explicit Stop of the calling session removes its waiting lines at
  once and adds no line. Reason: that Stop drops their wakes, as
  [Stop](session-watches.md#stop) says.
- When the app sends no wake, as [Delivery](session-watches.md#delivery)
  says, the waiting line of that watch goes away, and no line takes its
  place.
- The session record of the calling session holds the watches that wait.
  Each tab gets that record from the session routes and the
  `session.updated` events. So every tab shows the same waiting lines.
- The waiting line is live state, not history, so it never folds. The
  history, a copy, and `read_session` hold no text for it. The agent gets
  no message for it.
- Reason: the agent set the watch itself, and a copy must not show a wait
  that ended long ago.
- No reply of the workspace tools gives the watches that wait. The
  replies of `create_session` and `send_message` give the session record
  without them. So no call lists a watch, as
  [Stop](session-watches.md#stop) says.
- When the Worker cannot add the watch to the session record, the call
  still gives the result `watching`. The wake still comes, with no waiting
  line before it. Reason: the line only helps the member, and the wake is
  the requirement.
