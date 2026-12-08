# Antigravity turns

Status: the Antigravity turns are not built yet. [The runner messages milestone](../../plans/antigravity-agent.md#milestone-4-runner-messages) and [the runner milestone](../../plans/antigravity-agent.md#milestone-5-the-runner-and-the-sdk-helper) build them.

This page belongs to [Agent runner](agent-runner.md). It holds the
requirements and the decisions in force for the turns of Antigravity, the
agent that runs Google's program `agy`.
[Antigravity sign-in](antigravity-sign-in.md) holds the Google sign-in and
the terms of this page. The terms are also those of the
[architecture doc](../architecture.md#terms). A decision number names a
dated record, as [Decision numbers](../architecture.md#decision-numbers)
says. An Antigravity decision number names a decision of the change that
adds the Antigravity agent, as
[Antigravity sign-in](antigravity-sign-in.md) says.

## The turns

- The runner runs each Antigravity turn with Google's unchanged program
  `agy`, through ACP (Antigravity decision 1 C). It never changes `agy`.
  It never calls a Google address itself.
- An Antigravity turn brings the sign-in files of the login of its
  session, and no turn token. The runner follows
  [The sign-in files of a turn](antigravity-sign-in.md#the-sign-in-files-of-a-turn).
- A runner that can run Antigravity lists the Google sign-in in the login
  kinds of its hello.
- `agy` runs with full access and no approval prompt, as Claude and Codex
  do. So the runner allows each permission request of `agy`.
- `agy` runs its own commands and file edits in the sandbox. The runner
  offers it no terminal and no file writes of its own. Reason: the agents
  work in the sandbox.
- `agy` gets the [workspace tools](agent-tools.md#workspace-tools), as each
  agent does.
- A message during a turn goes to `agy` as a new prompt, which `agy` reads
  as a steer. Reason: a cancel and a new start of the turn end the
  subagents of `agy`.
- A session keeps its ACP session. Each later turn resumes it.
- Skills and the org rules file reach `agy` through its supported folders.
  Reason: Google's terms permit skills and rules. The `/` list of a
  session with a Gemini model holds the skills that `agy` loads, as
  [Skill sources](skill-sources.md) says for each agent.
- A Gemini model that the Google account cannot use fails the turn with
  Google's cause.
- `agy` never updates itself. The sandbox runs the version that the
  repository pins, as
  [The Antigravity program](sandbox-software.md#the-antigravity-program)
  says.
