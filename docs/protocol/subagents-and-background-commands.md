# Subagents and background commands

Status: only the limit and the filters of the current step are built. [The Claude progress milestone](../../plans/sub-agent-progress.md#milestone-4-claude-progress), [the Codex progress milestone](../../plans/sub-agent-progress.md#milestone-5-codex-progress), and [the app milestone](../../plans/sub-agent-progress.md#milestone-6-the-progress-line-in-the-app) build the progress line of a subagent. [The Claude progress milestone](../../plans/sub-agent-progress.md#milestone-4-claude-progress) and [the app milestone](../../plans/sub-agent-progress.md#milestone-6-the-progress-line-in-the-app) build the running line of a background command. [The app milestone](../../plans/sub-agent-progress.md#milestone-6-the-progress-line-in-the-app) builds the spinner on a closed run. [The Claude progress milestone](../../plans/sub-agent-progress.md#milestone-4-claude-progress) and [the Codex progress milestone](../../plans/sub-agent-progress.md#milestone-5-codex-progress) build the Stopped end of a call when its turn ends.

This page belongs to [Chat and events](chat-and-events.md). It holds the
requirements and the decisions in force for the line of a tool call whose
work goes on: a call that starts a subagent, and a call that starts a
command in the background. It adds to
[The work of a turn](chat-and-events.md#the-work-of-a-turn). The terms are
those of the [architecture doc](../architecture.md#terms). A background
work decision number names a decision of the change that keeps a turn open
for background work, as [Background work](background-work.md) says.

## During a background wait

- While a Claude turn waits for its
  [background work](background-work.md#background-work), the running lines
  of this page show that the work goes on. The chat still shows no separate
  line and no workspace state for the wait (background work decision 3).
- The user chose this exception to decision 3 on 2026-12-08. Reason: a
  member who sees only the time of the turn cannot tell what still runs.

## The progress line of a subagent

- A subagent is an agent that the main agent of a turn starts, such as
  with the Claude `Agent` tool. The call that starts it stays running
  while the subagent works, also when the subagent runs in the background.
- Such a call has a muted progress line under its line. While the
  subagent works, the progress line gives the current step, the count of
  steps, and a clock that moves, such as
  "Reading src/app.ts · 14 steps · 12m 3s".
- The count of steps counts the tool calls of the subagent and of each
  subagent that it starts. A zero count is left out, so before the first
  step the progress line gives only the clock.
- The clock has the format of the time of the running turn, such as
  "12m 3s".
- After the subagent ends, the progress line gives the count of steps and
  the duration, such as "14 steps · 27m 28s". The call line gives its usual
  end, such as Failed.
- The current step is the text that the agent program gives. No model
  writes it. It has the same filters as the detail of a tool call, as
  [Tool detail secrets](tool-detail-secrets.md) says.
- After those filters, the chat keeps the longest start of the current step
  that fits 256 bytes. The count is that of the detail of a tool call in
  [The agent runner](agent-runner.md#the-agent-runner). The cut never splits
  a character, and nothing counts the rest. Reason: the current step is one
  line, and each change of the progress is a stored event. The 64 KiB
  limit of the detail was rejected, because one line needs no more.
- The progress of a call changes at most once in 10 seconds, apart from
  its start and its end. Reason: each change is a stored event.
- A subagent of a Codex turn gets the same call line, with the target
  `Agent`, and the same progress line.
- A call with no progress has no progress line. The fold of an ended turn
  keeps the progress line of each call.
- A copy and `read_session` give the line of such a call without its
  progress line, as for any tool call in
  [Session transcripts](session-transcripts.md). Reason: a transcript
  stays short and stable.
- The user chose this progress line on 2026-12-08. Reason: a member who
  sees only the time of the turn cannot tell what a subagent does. The
  progress in the detail of the call line was rejected, because its clock
  cannot move. A live line that is not history was rejected, because
  nothing of it stays after the turn. The tool calls of the subagent under
  its call were rejected, because they store 2 to 3 events for each step
  and add the most clutter. A summary that a model writes was rejected,
  because it spends more model requests on the login of the member.
- The user chose the same line for Codex on 2026-12-08. Reason: the chat
  shows the work of both agents in the same way. A line for Claude only,
  with Codex in a later change, was rejected.

## Background commands

- A call that starts a command in the background stays running, with its
  spinner, until the command ends. It has no progress line.
- The user chose this on 2026-12-08. A running line for subagents only was
  rejected, because a wait for a command then still shows nothing.

## A closed run of tool calls

- The line of a closed run of tool calls shows a spinner while a call in
  it runs. An open run shows no such spinner, because each running call
  shows its own. The user chose this on 2026-12-08. A closed run with no
  spinner was rejected, because it hides work that still runs.

## The end of a turn

- When a turn ends while the subagent or the background command of a call
  still runs, that call ends as Stopped. This holds for each end, such as
  Stop, the time limit of background work, or an error. A subagent call
  keeps its count of steps and its duration. Reason: no line runs after its
  turn.
