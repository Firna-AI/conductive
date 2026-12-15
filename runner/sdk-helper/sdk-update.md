# Update the Claude Agent SDK

This guide gives the checks of each update of the Claude Agent SDK in the
[SDK helper](README.md).

The version of `@anthropic-ai/claude-agent-sdk` in `package.json` also pins
the `claude` program. The program comes from the platform package of the
SDK, such as `@anthropic-ai/claude-agent-sdk-linux-x64`. Its `--version`
gives the version of the program. The docs call it "the pinned `claude`
program". From 2.1.339, the program is compiled ahead of time with Bun. A
static read then finds only its text strings, not its logic.

At each update of the SDK:

1. Read the changelog of each program version after the old pin.
2. Check the start needs of the program on each provider, as the next list
   says.
3. Check each fact of the places below again with a probe. Give each fact
   the program version and the SDK version that the check used. Keep a
   fact that only an older program had as a fact of that version.
4. Search for "pinned `claude` program", "Claude 2.1.", "Claude Agent SDK
   0.3.", "claude-cli/", and "after each SDK update". Add each new place to
   the lists below.
5. Find each change that the changelog marks "rolling out". Check it with
   an online probe, or set its off switch. Offline probes get no remote
   feature flags, so they cannot show such a change.
6. Compare the type files `sdk.d.ts` of the old and the new SDK. Find each
   option whose default changes, and each option that becomes deprecated.
   Decide what the adapter sets for each such option, and record the
   reason. An example is `mcpServersDelivery` in 0.3.339. Its default
   `'initialize'` sends the MCP servers over stdin, not with
   `--mcp-config`.

Start needs of the program on Linux, from the changelog of 2.1.339:

- The program needs a stack limit of at least 540 KB.
- It can fail to start with `vm.overcommit_memory=2`, or with a data size
  limit (`ulimit -d`) under about 7 GB.
- On each provider, Boat, E2B, and Instabox, read
  `/proc/sys/vm/overcommit_memory` and the stack and data size limits of
  the runner service. Then run `claude --version` of the new release as
  the sandbox user.
- On 14 December 2026, 2.1.339 started on Boat, on an Instabox machine of
  the base snapshot, and on an E2B sandbox of the public `base` template.
  Each had `vm.overcommit_memory` 0, a soft stack limit of 8 MB or more,
  and no data size limit.
- The failures look like this. With `vm.overcommit_memory=2`, 2.1.339
  crashes at once with "oh no: Bun has run out of memory". With a stack
  limit of 512 KB, it fails with "RangeError: Maximum call stack size
  exceeded.".
- The adapter sets the error output of the program to `ignore`. When the
  output of the program ends cleanly, the turn fails with "The agent
  process ended.". When the program exits with a code other than 0, or
  with a signal, the SDK throws its own text, such as "Claude Code process
  exited with code 3". `src/providers/claude.ts` passes that text on
  through `failureCause`. Neither text holds the error output of the
  program. So the cause of a start failure, such as a memory refusal under
  `vm.overcommit_memory=2`, stays hidden.

Rules for a probe:

- Start the program through the SDK `query()`, with the options of
  `src/providers/claude.ts` and a `spawnClaudeCodeProcess` of the probe.
  Do not start the program alone. The SDK adds variables, such as
  `CLAUDE_CODE_SDK_READS_SESSION_STATE=1`, and it keeps some messages for
  its own use.
- Use a temporary home folder, a working folder outside the repository, a
  placeholder key, and `ANTHROPIC_BASE_URL` set to a local fake Messages
  API. Turn off the outside network. A `CLAUDE.md` in a parent folder
  changes the rules that the program loads.
- The program refuses `bypassPermissions` for the root user. In a user
  namespace, map back to a normal user.
- With no network, the program gets no remote feature flags. Name this
  limit with the result.
- Run each probe on the old and on the new program, so that each change
  shows.

Runner docs with facts of the pinned `claude` program:

- [Subagents](../subagents.md): the task messages of subagents, the count
  of a later run, and how long the program keeps a parked or a finished
  subagent.
- [Fast mode](../fast-mode.md): the fast mode fields, the account check of
  fast mode, and the speed fields of a refused fast request.
- [Behavior](../behavior.md): the drop texts.
- [Background work](../background-work.md): the session state flag,
  `parent_task_id`, the commands of a foreground subagent, the order when
  a parked subagent wakes, and the order of the fake SDK events.
- [Agent logins](../agent-logins.md): the profile pair and its lock, the
  gateway markers, the prompt cache time, and the descriptor pipe.
- [Agent input](../agent-input.md): the project folder of saved sessions.
- [Agent tools](../agent-tools.md): the MCP timeout of Claude, with the MCP
  servers over stdin.
- [Agent runner](../README.md): the home folders that Claude reads.

Code with facts of the pinned `claude` program:

- [skill-yaml.ts](src/providers/skill-yaml.ts): the retries of the native `SKILL.md` reader.
- [claude-calls.ts](src/providers/claude-calls.ts): the count of a later run, in the comment of `Count`.
- [claude-outcome.ts](src/providers/claude-outcome.ts): the drop texts.
- [claude-input-window.ts](src/providers/claude-input-window.ts): at most 64 inputs in one result.
- [claude-input.ts](src/providers/claude-input.ts): a `/word` at the start of a prompt.
- [claude-speed.ts](src/providers/claude-speed.ts): the speed of a fast turn. It reads `fast_mode_state` and `fast_mode_disabled_reason` of each result, `overageDisabledReason` of `rate_limit_event`, and the notification keys `fast-mode-overage-rejected`, `fast-mode-cooldown-started`, and `fast-mode-fallback-model-rejected`.
- [claude-transcript.ts](src/providers/claude-transcript.ts): the project folder of a saved session.
- [claude-subagent-progress.test.ts](src/providers/claude-subagent-progress.test.ts): the `Agent` tool runs in the background by default.
- [claude-orphan-task.test.ts](src/providers/claude-orphan-task.test.ts): the order of a parked subagent.
- [claude-client.test.ts](../../worker/model-gateway/claude-client.test.ts) and [http.test-support.ts](../../worker/model-gateway/http.test-support.ts): the `User-Agent` of the program.

Follow-up items in `plans/follow-ups/` with facts of the pinned `claude`
program: `claude-task-run-registry.md`, `claude-later-run-loses-steps.md`,
`claude-background-reply-event-order.md`,
`claude-ambient-change-starts-grace.md`,
`claude-attribution-names-claude-code.md`,
`claude-skips-repository-agents-md.md`,
`claude-reserved-skill-identities.md`, `claude-reserved-skill-folder.md`,
`claude-skips-large-rules-file.md`,
`linked-claude-skill-loses-precedence.md`,
`rules-file-imports-unlike-claude.md`, `claude-one-input-scheduler.md`,
`one-mcp-wait-for-both-agents.md`, `org-env-turns-off-agent-tls-checks.md`,
`subagent-progress-live-check.md`, and
`claude-start-needs-on-each-provider.md`.

Protocol docs also give reasons that rest on the behavior of Claude, such
as [Secret requests](../../docs/protocol/secret-requests.md),
[Image calls](../../docs/protocol/image-calls.md),
[Message lines](../../docs/protocol/message-lines.md), and
[Model gateway requests](../../docs/protocol/model-gateway-requests.md).
When such a fact changes, propose the change of the requirement as a
decision.
