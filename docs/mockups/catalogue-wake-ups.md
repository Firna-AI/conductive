# The catalogue: wake-ups

This page belongs to [the catalogue](catalogue.md), which lists each path
of the catalogue, the rules of its folder pages, and the entries that
moved. This page gives `app/chat/wake-ups`, the wake-ups of an agent, and
its child pages. [Chat and automations](catalogue-chat-and-automations.md)
gives the other child pages of `app/chat`. [Wake-ups](design-turn-ends.md#wake-ups)
gives their design.

`app/chat/wake-ups` draws the wake-ups of an agent, from wake-up decisions
1 D, 3 B, 4 B, 5 B, 6 B, and 7 D. Its canonical screen has one pending
wake-up above the composer, after the turn whose agent set it. Its child
pages:

- `app/chat/wake-ups/pending` has three pending wake-ups, soonest first.
  Its `long` variant has a long text in two lines, and its `open` variant
  has the whole text after a press. Its `stopped` variant has the card
  above the bar of a stopped cloud computer, and its `member` variant has
  the card as Priya reads it, in her local time.
- `app/chat/wake-ups/fired` has the line of a wake-up that starts a new
  turn. Its `ended` variant has that turn after its end, with its work
  folded under the line. Its `during-turn` variant has the line that joins
  a turn that runs, and its `starting` variant has the line while the
  wake-up starts a stopped cloud computer.
- `app/chat/wake-ups/reopened` has a closed session that its wake-up
  opened again: its tab at the end of the row, with the wake-up line and
  the turn that runs. Its `history` variant has the session history
  before the wake-up, with the closed session first. Its `other-tab`
  variant has the tab that comes back while another tab shows, which
  stays shown.
- `app/chat/wake-ups/not-started` has the line of a wake-up that could
  start no turn, because the personal login of the session is gone. Its
  variants have an org login that is gone, a sender who left the org, and
  an archived workspace.
- `app/chat/wake-ups/cancelled` has the line of a Cancel, as the member
  who pressed it reads it. Its variants have the line as the others read
  it, one Cancel of three wake-ups, the Cancel of a member who left the
  org, and the "Cancelled from" line of a cancel through the tools.
- `app/chat/wake-ups/stop` has a Stop that cancelled the two wake-ups of
  its turn, while the card of a wake-up of an earlier turn stays. Its
  stop line says "You stopped the agent · 2 wake-ups cancelled". Its
  `one` variant has a Stop that ends a chain of wake-ups, and its
  `several` variant has a Stop that cancelled each of three wake-ups. Its
  `from-session` variant has a stop through the tools, and its `left-org`
  variant has the Stop of a member who left the org.
