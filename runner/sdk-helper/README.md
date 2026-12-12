# SDK helper

The SDK helper runs Conductive's agents powered by Claude and Codex.
It is a Node 24 package below the [agent runner](../README.md).
The runner starts one helper child for each agent start.
The helper owns the SDK, agent process, and temporary credential cleanup.

## Interface

The runner writes JSON lines to stdin. The helper writes JSON lines to stdout.
The helper also reads the JSON-RPC lines that the Codex App Server writes to its stdout.
Each of these readers ends a line only at LF.
A JSON string can hold U+2028 and U+2029 raw, and `node:readline` also ends a line at them.
Rust defines these messages in [cnd-runner-interface](../../crates/cnd-runner-interface/README.md).
Its export command writes their TypeScript into `src/generated/`.
Import each generated type directly. Never edit generated files.

Requests start an agent, send input, change model, interrupt, close, warm the
Claude binary, scan skills, or read a skill. A scanner helper stays separate from agent
helpers. It returns metadata and private skill paths. Rust filters and
bounds that data before it saves a workspace report. Each agent send can
carry the latest private Codex skill paths.
Request IDs match response or error messages.
Agent events stream while a request waits. Result message lists retain their exact IDs and order.
Background note updates carry the work IDs that the active turn already named.

The start request carries the original active turn's tool context in
`options.tools`. Both adapters set `CONDUCTIVE_IMAGE_TOOL=1` for
`imageTool: true` and remove any inherited value for other turns.
Claude's stdio MCP child inherits the variable. Codex forwards it through
the `conductive` server's `env_vars` setting.
[Image generation](../agent-tools.md#image-generation) gives the timeouts.

A `skill.read` request takes a private scanned path or a leased org copy.
The helper selects the named org skill in that copy and gives the safe
view for the selected agent. The byte limit is at most 1 MiB.

Close cancels pending setup. It sends SIGTERM to each agent process.
After five seconds, a process that still runs gets SIGKILL.
The close response follows agent exit and temporary credential cleanup.
The runner then waits for helper exit. Stdin EOF and termination signals use the same cleanup path.

The helper writes no state file and logs no request bytes.
Agent events reach the runner's output filter before event storage or transmission.
That filter keeps tokens and partial text across helper starts.
Malformed or incomplete lines close the transport without reporting their contents.

The [behavior guide](../behavior.md), [login guide](../agent-logins.md), [Codex guide](../codex-logins.md),
[agent tools guide](../agent-tools.md), and [background work guide](../background-work.md)
give the adapter behavior and its limits. The behavior guide gives the continue message after a dropped answer.

Both adapters use the shared read line and file descriptions in
`src/providers/attachment-description.ts`. That helper also owns the
image input size limit. Codex uses the same image list for its image
inputs and the image sentence after the read line.
[What the agent gets](../../docs/protocol/attachment-transfers.md#what-the-agent-gets)
states the read line and the size rule.

## Org skills

Both adapters load org skills from a temporary view in
`~/.conductive/skill-sessions/turn-*/`. They do not load the raw snapshot.
The runner closes snapshot links before publication and keeps the source
snapshot until the helper closes. The view maps each support link to its
target inside the view. It walks physical directories, so a link to an
ancestor cannot cause a loop. It sanitizes every `SKILL.md`, including
nested files and linked instruction files. Close removes the view. The
runner's startup sweep removes views left by a killed helper.
View cleanup waits for Claude's discovery links as well as the exported files.

The frontmatter allowlist keeps `name`, `description`, `argument-hint`,
`arguments`, `disable-model-invocation`, `user-invocable`, `when_to_use`,
`version`, `license`, `compatibility`, and `metadata.short-description`.
These fields describe a skill or control its invocation. All execution,
tool-grant, model-setting, and unknown fields are omitted. Shell markers
in the body become ordinary inline or fenced code, except in Claude's view
of a trusted repository. This includes markers
before argument placeholders, which Claude expands after export. Scripts
and other support files remain available for an agent to choose to read or run.

The optional `HelperOptions.orgSkills` value of each start sets the trust policy.
Its `OrgSkills` fields are `repository`, `trustedRepository`, and `directory`.
The trusted name and directory can be absent.
Without the value, neither adapter loads org skills, and Claude keeps the
settings of the workspace. When its trusted repository does not match its
configured repository, the repository is untrusted. The Claude adapter
then sets `disableSkillShellExecution: true` in the SDK flag settings.
Those settings also carry effort and fast mode. Later model, effort, and
fast mode changes keep the restriction, and project settings cannot turn
it off. The restriction applies also before the first copy ends and when
no skill folder is selected. When both names match without regard to
letter case, the repository is trusted. Claude's view then keeps the
original inline shell syntax of each body, and the adapter omits the
setting. Omitting it keeps each restriction that Claude settings or a
managed policy supply. The Codex view filters shell markers for either
policy. Claude's additional directory holds only `.claude/skills` links
to the selected skill folders, so trust loads no separate custom slash
command, setting, hook, or agent of the repository.

Codex also reads `agents/openai.yaml`. The view keeps only its descriptive
`interface` fields (`display_name`, `short_description`, `icon_small`,
`icon_large`, `brand_color`, `default_prompt`) and
`policy.allow_implicit_invocation`. It omits MCP dependencies, install and
execution fields, and unknown fields. This also applies through support
links. Per-process settings disable each nested Codex skill.

One YAML reader follows each pinned agent's parsing and repair rules for
both workspace and org names. Workspace skills take precedence. Claude
keeps an org folder name as its discovery alias only if all its
characters are ASCII letters, digits, `.`, `_`, or `-`.
Other org folders get generated aliases that no workspace skill uses.
Their displayed names stay in the filtered
frontmatter. Workspace precedence uses these aliases and displayed names.
Codex uses the folder only as a fallback when the parsed name is empty.
It requires a description and limits names to 64 characters.
After shared folder selection, the first org skill in
path order with a given agent-shown name wins. Unusable names and duplicate
names produce warnings. Workspace skill files are unchanged.
[Org skills](../../docs/protocol/org-skills.md#what-loads) gives the loading
requirements, and
[Repository trust](../../docs/protocol/org-skills-trust.md#what-claude-and-codex-get)
gives the requirements of each trust policy.

The skills scanner lists the same org skills. Each `skills` request can
carry the `orgSkills` value with the leased current copy. The scanner makes
the choice of an agent start, reads each chosen `SKILL.md` of the copy, and
takes the name and the description from its safe view. It adds these skills
after the skills of each agent's own folders. A failed read also fails an
agent start, so the lists then hold no org skills, and the scanner warns. Each listed path is the `SKILL.md` of the copy. A
Codex start gives an org skill of a message the path of the skill in its
own view, by name, and leaves out an org skill that its view lacks.

## Development

Run from the repository root with Node 24:

```sh
npm ci --prefix runner/sdk-helper
npm --prefix runner/sdk-helper run typecheck
npm --prefix runner/sdk-helper test
npm --prefix runner/sdk-helper run build
cargo run -p cnd-runner-interface --example export_bindings
```

The build writes `sdk-helper.mjs`, `measure.mjs`, and `compare.mjs` into `dist/sdk-helper/`.
A local package link lets each bundle find the SDK packages.
The parent install command installs the helper. Root `runner:typecheck` and
`runner:test` scripts check only this package.
The root lint and format commands cover both packages.
Session tests call the shipped `HelperSession` with fake providers.
They control setup, process exit, and credential cleanup with explicit signals.

The [measurement guide](scripts/README.md) describes the first-start tools.
They start adapters directly with developer credentials. They do not measure the runner or the gateway.

## Release

`node runner/sdk-helper/scripts/package.mjs OUTPUT` builds a Linux x64 archive.
It prints the SHA-256 digest and writes `sdk-helper-<sha256>.tar.gz` into `OUTPUT`.
The archive holds the helper and measurement bundles, npm runtime packages, and their pinned agent programs.
The deploy publishes it as the `sdk-helper` release part.
The separate `node` part supplies Node.

The runner selects the helper from its pinned release folder at startup.
Development builds select `dist/sdk-helper/sdk-helper.mjs`.
The Rust runner drives the helper directly. The release contains no separate runner archive.

## Update the Claude Agent SDK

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

Start needs of the program on Linux, from the changelog of 2.1.339:

- The program needs a stack limit of at least 540 KB.
- It can fail to start with `vm.overcommit_memory=2`, or with a data size
  limit (`ulimit -d`) under about 7 GB.
- On each provider, Boat, E2B, and Instabox, read
  `/proc/sys/vm/overcommit_memory` and the stack and data size limits of
  the runner service. Then run `claude --version` of the new release as
  the sandbox user.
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

- [Behavior](../behavior.md): the task messages of subagents, the count of
  a later run, the drop of a finished task, the drop texts, and the fast
  mode fields.
- [Background work](../background-work.md): the session state flag,
  `parent_task_id`, the commands of a foreground subagent, the order when
  a parked subagent wakes, and the order of the fake SDK events.
- [Agent logins](../agent-logins.md): the profile pair and its lock, the
  gateway markers, the prompt cache time, and the descriptor pipe.
- [Agent input](../agent-input.md): the project folder of saved sessions.
- [Agent tools](../agent-tools.md): the MCP timeout of Claude.
- [Agent runner](../README.md): the home folders that Claude reads.

Code with facts of the pinned `claude` program:

- [skill-yaml.ts](src/providers/skill-yaml.ts): the retries of the native `SKILL.md` reader.
- [claude-calls.ts](src/providers/claude-calls.ts): the count of a later run, in the comment of `Count`.
- [claude-outcome.ts](src/providers/claude-outcome.ts): the drop texts.
- [claude-input-window.ts](src/providers/claude-input-window.ts): at most 64 inputs in one result.
- [claude-input.ts](src/providers/claude-input.ts): a `/word` at the start of a prompt.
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

## Key code

- [main.ts](src/main.ts) connects private stdin and stdout and handles process shutdown.
- [session.ts](src/session.ts) orders requests and cancels agent setup.
- [json-lines.ts](src/json-lines.ts) frames complete UTF-8 JSON lines.
- [text-lines.ts](src/text-lines.ts) splits UTF-8 input into lines at LF only, for both JSON-line readers.
- [process.ts](src/providers/process.ts) starts the Codex App Server and reads its output lines.
- [read-request.ts](src/read-request.ts) and [read-output.ts](src/read-output.ts) validate boundary data.
- [claude.ts](src/providers/claude.ts) and [codex.ts](src/providers/codex.ts) start the two adapters.
- [claude-calls.ts](src/providers/claude-calls.ts) maps the tool calls of the main Claude agent, and the tasks that they start.
- [codex-agents.ts](src/providers/codex-agents.ts) maps the subagents of a Codex turn to `Agent` call lines, with the steps of their threads.
- [tool-work.ts](src/providers/tool-work.ts) keeps each call line whose work goes on, with its progress, for any adapter.
- [skills.ts](src/skills.ts) caches skill discovery from Claude folders and the Codex app server or fallback folders.
- [skill-org.ts](src/skill-org.ts) lists the org skills of the copy for each agent.
- [skill-input.ts](src/providers/skill-input.ts) selects explicit Codex skill input from each message and maps org skills to the view of the start.
- [lifetime.ts](src/providers/lifetime.ts) waits for agent exit and removes credentials.
- [skill-view.ts](src/providers/skill-view.ts) exports and removes the safe org skills view.
- [skill-metadata.ts](src/providers/skill-metadata.ts) reads names and limits exported metadata.
- [test-support](test-support/) holds the fake SDK query, App Server, and provider fixtures.
- [Rust driver](../../crates/cnd-runner/src/helper/driver.rs) drives helper processes.
