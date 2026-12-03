# Workspace list marks

This page belongs to [Workspace life](workspace-life.md). A needs-input
decision names a decision of the change that keeps each open request
above the composer, as [The request stack](request-stack.md) says.

- The list mark of a workspace is a grid of 3 × 3 cells. It shows in the
  list, in the rows of the command palette, and in the chips. It means the
  same in each place.
- Its colour gives the [GitHub state](github-banner.md#the-github-state)
  of the workspace (list mark decision 1), in the colour that the pull
  request bar gives the same state. It is red when the checks failed,
  green when the pull request is ready to merge, and purple after the
  merge. It is amber for a merge conflict, changes requested, and a block.
  It is grey while the checks run and for a draft. While the agent needs
  input, the mark is blue instead, as a later item says.
- Reason: the mark and the bar of one workspace must never disagree. Cal
  chose the colours of the bar on 13 November 2026.
- Amber for running checks in the list was rejected. Amber would then mean
  both a wait and a state that needs someone on GitHub, and the bar shows
  running checks in grey.
- Without a GitHub state, the mark is dim grey. A grey mark with a GitHub
  state is brighter, so a draft does not read as a branch without a pull
  request.
- A mark shape for each state was rejected for the list. Reason: the list
  and the pull request bar can then disagree, and the user wants the
  checks at a glance.
- The motion of the mark shows whether the agent works (list mark
  decision 1). A light runs around the outer ring of cells while the agent
  works. The whole mark pulses slowly while the agent needs input. In each
  other state, the mark is still, unless a message waits for the start or
  the checks run.
- Reason: the pulse keeps needs input in the list, as decision 68 requires.
  A still middle column for needs input was rejected, because the user
  asked for a mark of one full colour.
- While the agent needs input, the mark is blue, in the accent colour of
  the app, whatever the GitHub state (the user's decision of 17 November
  2026). Reason: the user must act, and a pulse in the colour of the
  GitHub state did not stand out, mostly on a dim grey mark. The mark then
  does not show the GitHub state, and the pull request bar of the
  workspace still shows it.
- A pulse in the colour of the GitHub state was rejected, because the user
  asked for a blue mark when the workspace needs something from the user.
- A session tab whose session holds an open request also shows the
  needs-input form of the mark (needs-input decision 2 B). A tab shows no
  other form of the mark, and screen readers hear only "Needs input"
  there, as [The needs-input mark](tab-row.md#the-needs-input-mark) says.
- The light also runs around the ring while the checks run, also when the
  agent does not work (the user's decision of 11 November 2026). Reason:
  the light means that the workspace waits on something and the user does
  not need to act. While the agent needs input, the mark pulses, whatever
  the checks. An archived mark stays still.
- The light also runs around the ring while the workspace is starting
  and a message waits in its queue (the user's decision of 26 November
  2026). A start that no message waits on shows the still mark of the
  other states. Reason: a message that waits for the start is work in
  progress, but a start because a member opened the workspace is not, and
  a moving light then looked busy. A light for every start was rejected
  for that reason. A still mark for every start was rejected, because a
  workspace with a queued message then looked idle.
- A waiting message is a message that the agent has not received yet,
  also the first message of a new workspace. Every member sees the same
  mark in the list, the command palette, and the chips. The mark can show
  a new waiting message one list read late.
- With reduced motion, the ring stays lit while the agent works or a
  message waits for the start. The middle column stays lit in blue while
  the agent needs input. The other cells stay dim, so the state of the agent stays
  visible without motion. While only the checks run, every cell stays lit,
  so the mark does not read as an agent that works.
- With reduced motion, a starting workspace with a waiting message shows
  the ring of a working agent (the user's decision of 24 November 2026). Reason: a full grid
  matched a ready workspace with a pull request, so the start looked
  idle, and it matched a draft when the workspace had no pull request.
  A full grid and a new still shape for the start were rejected.
- Bold text alone marks unread output. A green mark for unread output was
  rejected, because green means a pull request that is ready to merge.
- An archived workspace shows a fainter grey mark, whatever its GitHub
  state. Reason: a chip of an archived workspace must show the archive, as
  [Chips](workspace-links.md#chips) says.
- In each place, screen readers hear the GitHub state in words before the
  state, such as "Checks failed, Working". Reason: only the colour shows
  the GitHub state, and a blue mark that needs input does not show it. For
  an archived workspace, they hear no GitHub state.
- A change of the GitHub state does not change the activity time of the
  row.
