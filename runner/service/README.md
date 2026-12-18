# Runner service

Status: the shared runner replaces the private Node and the SDK helper that this guide names. [Milestone 10](../../plans/shared-agent-runner.md#milestone-10-the-shared-runtime-in-conductive-runner) builds it, and [Milestone 12](../../plans/shared-agent-runner.md#milestone-12-release-parts-and-removal-of-the-old-runner) removes the helper.

The [agent runner](../README.md) runs as an unprivileged systemd service.
The [release installer](../../image/install.md#release-installation) installs
its unit. Installation enables services and starts none.

Boat restarts the enabled services after each resume and fork. On E2B and
Instabox, each create boots the sandbox from its disk, and so does each
resume that did not keep the memory of the sandbox. Then systemd starts the
enabled services. So the runner starts in each sandbox that starts from the
org image. A resume that kept the memory boots nothing. The runner process
goes on, and it reads its settings again in place, as the paragraph on
memory stops below says.
[Memory stops and cold stops](../../docs/protocol/stop-and-resume.md#memory-stops-and-cold-stops)
says which stops keep the memory.

The unit is [conductive-runner.service](../../image/release/conductive-runner.service).
It runs as `user`, after the network and the local update-apply unit.
Its launcher is [runner-start.sh](../../image/runner-start.sh).
The launcher loads `/run/ascii-secrets/env.sh`, the file of the variables
of the sandbox. Boat writes it on Boat, and the Worker writes it on E2B and
Instabox at each create and resume. The launcher then checks the workspace-ready
marker, workspace identity, and disk-retention setting.
It maps sandbox settings to the [runner configuration](../configuration.md).
It then runs `/opt/conductive/current/conductive runner` in the repository
folder, with the arguments of the launcher.

A stop that keeps the memory of the sandbox keeps the runner process too.
At the resume, the Worker writes the env file again and runs
`sudo -n conductive runner memory-resume`. The runner then ends each live
turn as stopped, saves its state, and closes its connection, as at SIGTERM.
It executes the launcher again in the same process, with only the variables
of the service start, so the launcher loads every other value from the new
env file. The runner keeps its process-start ID and connects again with the
new settings. The service does not stop, so systemd stops no process of the
service group. Services and terminals keep running in their own units.
Each program that starts later gets the new values, and a program that kept
running keeps its own.
A runner without this command, or one that does not connect again within
50 seconds, gets a restart of the service from the Worker.
[A memory resume](../../docs/protocol/startup-script-and-env-vars.md#a-memory-resume)
states the rules, and the [cnd-cli README](../../crates/cnd-cli/README.md#memory-resume)
gives the local socket and the variables that stay.

The Rust executable selects its private Node and SDK helper from its own
resolved release folder. Agent children cannot mix parts after `current` changes.
The state file stays at `~/.conductive/runner-state.json` across release changes.
The Rust reader accepts the Node state format.

The runner requests a background update check after each start.
The check timer also runs after boot and every 10 minutes.
A start never waits for the download of a newer release.
A start downloads only a missing part of the release that it starts, as the
[cnd-cli README](../../crates/cnd-cli/README.md) says.
The next start applies a complete newer release before the runner works.

While it runs, the runner also installs a complete newer release when its
workspace is idle, as
[Installs at idle](../../docs/protocol/sandbox-software.md#installs-at-idle) says.
It installs only when its own release is confirmed and the newer release is not rejected.
It closes its connection, then closes its helper processes and saves its state, as at SIGTERM.
It runs its executable's `update apply` through noninteractive sudo.
When `current` then names the newer release, it executes the new
`/opt/conductive/current/system/runner-start.sh` in the same process.
The service does not stop, so systemd stops no process of the service group.
When `current` did not change, the runner warns and connects again on its release.
[Release installation](../../image/install.md#release-installation) says when a
changed runner unit applies.

A new runner confirms its release only after its first valid `welcome`.
Its startup hook calls the resolved executable's `update started` through
noninteractive sudo. A process start alone clears no pending marker.
A later apply restores the previous executable and system files when a
new release remains unconfirmed. That previous release can still run Node.

The service restarts after failure, with a two-second delay.
So after an idle install, a new release that exits at its start restarts the service.
That restart stops each process of the service group, and its pre-start apply restores the previous release.
SIGTERM closes helper processes and ends running turns before the connection closes.
`KillMode=control-group` keeps its child processes in the service group.
`OOMPolicy=continue` keeps the service running when the kernel ends one of
those processes for lack of memory, as
[Out of memory](../../docs/protocol/agent-runner.md#out-of-memory) says.
The default policy, `stop`, would stop the service and end every running turn.

The [native manager](../../crates/cnd-services/README.md) runs each
[service](../../docs/protocol/services.md) in an independent system unit.
A stop, a restart, or a failed start of the runner ends no service.
Each service unit uses `User=user`, `Group=user`, `KillMode=control-group`,
`OOMPolicy=stop`, and `Restart=no`. Its user-side helper owns output pipes
and rotating logs. Standard output and error go to runtime files, not the journal.
A memory kill stops that service only, as
[Out of memory](../../docs/protocol/services.md#out-of-memory) says.
[Workspace startup](../../image/start.md) gives the build and retention gates.
