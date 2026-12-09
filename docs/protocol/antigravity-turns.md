# Antigravity turns

Status: the Antigravity turns are not built yet. [The runner messages milestone](../../plans/antigravity-agent.md#milestone-4-runner-messages), [the runner milestone](../../plans/antigravity-agent.md#milestone-5-the-runner-and-the-sdk-helper), and [the Worker milestone](../../plans/antigravity-agent.md#milestone-6-the-worker) build them.

This page belongs to [Agent runner](agent-runner.md). It holds the
requirements and the decisions in force for the turns of Antigravity, the
agent that runs Google's program `agy`. It covers the turns, the `agy`
process, and the sign-in files of each turn.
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
  [The sign-in files of a turn](#the-sign-in-files-of-a-turn).
- A runner that can run Antigravity lists the Google sign-in in the login
  kinds of its hello.
- `agy` runs with full access and no approval prompt, as Claude and Codex
  do. So the runner allows each permission request of `agy`.
- `agy` runs its own commands and file edits in the sandbox. The runner
  offers it no terminal and no file writes of its own. Reason: the agents
  work in the sandbox.
- `agy` gets the [workspace tools](agent-tools.md#workspace-tools), as each
  agent does. The runner asks `agy` to load these tools at once. Reason:
  `agy` loads the tools of a client's MCP server only on demand, unless
  the client asks for them at once.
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

## The `agy` process

- `agy` speaks ACP protocol version 1.
- The runner starts its pinned `agy` by the full path of that program.
  Reason: some images already have another `agy` on `PATH`.
- Each member has one lasting Google profile folder in each cloud
  computer, at `~/.conductive/antigravity/<SHA-256 of the member ID>/`.
  Only the sandbox user can read it.
- `agy` gets that folder as its Gemini folder, with an absolute path, and
  `antigravity-acp` as its app data folder. It keeps the conversations of
  the member there, so a later turn finds its ACP session.
- `agy` also keeps its token file in the app data folder, beside the
  conversations. No setting of `agy` keeps the two apart. `agy` ignores
  `GEMINI_HOME`. So the folder lasts, and only the sign-in files come and
  go, as [The sign-in files of a turn](#the-sign-in-files-of-a-turn) says.
- Each Google profile folder also holds a settings folder, `xdg-config/`,
  for its member. `agy` gets it as `XDG_CONFIG_HOME`, and keeps its
  `antigravity/` folder there. The name differs from `config/`, which
  `agy` uses for its own settings in the same profile folder.
- Before each start of `agy`, the runner links each top-level entry of
  `~/.config` into that settings folder, except `antigravity`. Reason: the
  tools that `agy` runs keep their settings through the links.
- The sign-in files are three files, all in the Google profile folder of
  their member:
  - the token file, `antigravity-acp/antigravity-oauth-token`
  - `antigravity/credential-user-scope` in the settings folder
  - `antigravity/plugin-secrets.json` in the settings folder
- Reason: the turns of two members in one cloud computer then never share
  or remove the sign-in files of each other. One shared
  `~/.config/antigravity/` was rejected for that reason.
- The environment of `agy` leaves out each inherited variable whose name
  starts with `GEMINI_`, `GOOGLE_`, `CLOUD_CODE_`, `AGY_`, `ANTIGRAVITY_`,
  or `JETSKI_`. It also leaves out `DBUS_SESSION_BUS_ADDRESS`.
- So the commands that `agy` runs do not get these variables either, also
  when an env var of the org has such a name. Examples are
  `GOOGLE_APPLICATION_CREDENTIALS` and the other `GOOGLE_` and `GEMINI_`
  variables. The Claude agent hides each `ANTHROPIC_` variable in the
  same way.
- An org that needs such a variable in an Antigravity turn sets it in the
  command or in a file.
- Reason: the env vars of an org reach each sandbox of the org, and such a
  variable can change the sign-in or the model route of `agy`. For
  example, `CLOUD_CODE_URL` sends the signed-in requests of `agy` to
  another server.
- The environment of `agy` sets `AGY_CLI_DISABLE_AUTO_UPDATE=true` and
  `AGY_CLI_FORCE_FILE_TOKEN_STORAGE=1`. Reason: the sandbox has a
  keyring, and `agy` tries the keyring before its token file. The sign-in
  must stay in the sign-in files.
- `session/new` carries the agent instructions in the field for extra
  system instructions that `agy` advertises,
  `_meta.antigravity.systemPrompt.append`. Their text and their place
  follow [Agent instructions](agent-instructions-delivery.md#how-each-agent-gets-them).
- After the start of a session, each `agy` process listens on two
  loopback ports. The port list of the sandbox leaves them out, as
  [Listening ports](listening-ports.md) says.
- A sign-in runs `agy acp --login`. Reason: the ACP sign-in of `agy` needs
  a display, which a cloud computer does not have.
- The one `agy` process of a sign-in lives from the address to the code.
  Reason: only that process can finish the sign-in that it started.
- `agy` waits for a code with no limit. So the runner ends the sign-in 15
  minutes after its start, as [Signing in](antigravity-sign-in.md#signing-in)
  says.

## The sign-in files of a turn

- The credential of each Antigravity turn carries the sign-in files of the
  login of its session. It carries no turn token. The
  [model gateway](model-gateway.md) has no Antigravity route.
- The runner writes the files into the Google profile folder of their
  member before `agy` starts. Only the sandbox user can read them.
- The sign-in files stay in a cloud computer only while at least one
  Antigravity turn of their member runs there.
- When `agy` exits, the runner sends the files back to the Worker when
  they changed, such as after a renewal of a token. This is the write-back.
- The runner then removes the sign-in files, when no other Antigravity
  turn of that member runs in that cloud computer. The Google profile
  folder and its conversations stay. This holds at each end of a turn.
- The Worker keeps the newest copy. It stores a write-back only when the
  write-back belongs to the current generation of the member. Reason: a
  turn that ends after a Sign out must not store the sign-in again.
- The runner treats the sign-in files as opaque bytes. It never reads
  their content, and it never calls Google with them. Reason: only `agy`
  uses the sign-in.
- Before its first connection, the runner removes each sign-in file that
  a crash left, in each Google profile folder. It keeps the conversations.
- Before a turn or a later message reaches a runner, the app checks that
  the runner can use a Google sign-in (decision 174). A runner that does
  not declare it gets no command and no sign-in files. The turn fails with
  a recovery cause, as [Messages](messages-and-attachments.md#messages)
  says.
- On a personal login, the workspace gives the sign-in files to the runner
  only while the starter of the session is a member of the org who is not
  suspended, as
  [Agent logins in a sandbox](isolation.md#agent-logins-in-a-sandbox) says.
