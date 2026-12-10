# Check subagent progress in a live turn

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-12-08, from branch `calummoore/sub-agent-no-activity-8j1p` (subagent progress in the chat).
- **Location:** None.
- **Reason:** The check needs the deployed Worker and app, and a cloud computer with the new runner.

- **Terms:**
  - **Subagent:** an agent that the main agent of a turn starts for a part of the task, with the Claude `Agent` tool or the Codex spawn tools.
  - **Progress line:** the muted line under the call line of a subagent, with the current step, the count of steps, and a clock.
- **Background:** Since this change, the call line of a subagent stays running while the subagent works, also in the background, and shows a progress line, as `docs/protocol/subagents-and-background-commands.md` says. A background command line stays "Running" until the command ends. A closed run of tool calls that holds a running call shows a spinner. The tests use fake SDK streams and fake Codex servers. A one-time probe ran the real Codex 0.170.0 App Server against a fake model. No test ran a real Claude or Codex model.
- **Task:**
  - Start a Claude turn that asks the agent to start a subagent in the background and a background command, such as `sleep 90`. Watch the chat while the turn waits.
  - Check that the `Agent` line says "Using Agent" with a progress line whose step count rises and whose clock moves, at most one change every 10 seconds.
  - Check that the background command line says "Running" with a spinner until the command ends.
  - Send a message during the wait, and check that the closed run shows a spinner on its line.
  - Check that each line ends as "Used" with its steps and duration when its work ends, and that Stop ends each running line as Stopped with its duration.
  - Start a Codex turn that asks the agent to start a subagent and wait for it with `wait_agent`. Check the same line. Then start one where the agent does not wait, and check that the line ends as Stopped at the end of the turn.
- **Impact if no action:** A difference between the pinned programs and the fakes, such as another order of task messages, stays unseen until a member reports it.
- **Needs:** The merged change deployed to `conductive.build`, a workspace whose cloud computer runs the new runner, and a Claude login and a Codex login.
- **Done when:** both turns show the lines as the protocol page says, or each difference has its own follow-up item.
