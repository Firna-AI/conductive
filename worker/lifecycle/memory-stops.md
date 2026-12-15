# Memory stops

This guide describes how the Worker stops a sandbox with its memory and
resumes its programs. [Memory stops and cold stops](../../docs/protocol/stop-and-resume.md#memory-stops-and-cold-stops)
and [A memory resume](../../docs/protocol/startup-script-and-env-vars.md#a-memory-resume)
give the requirements.

## Stop modes

`SandboxProvider.stop` and `SandboxProvider.resume` take a `StopMode`:
`cold` or `memory`. `keepsMemory(kind)` in
[`accounts.ts`](../sandbox/accounts.ts) answers for each provider kind:
E2B and Instabox keep memory, and Boat does not. A Boat client refuses a
memory stop. The [sandbox README](../sandbox/README.md) gives the provider
calls of each mode.

Only the idle stop of the alarm asks for `memory`. Every other stop is
cold: a failed start, Archive, a suspension, an org deletion, the disk
retention restarts, and Restart. `stopWorkspaceSandbox` in
[`workspace-actions.ts`](workspace-actions.ts) uses a memory stop only
when the provider can keep memory. Before such a stop it runs
`timeout 60 sync` in the sandbox, so that a later cold boot that discards
the memory loses no write. A failed flush warns with
`memory_stop_unflushed`, and the stop goes on. The backstop of the
provider keeps memory too: Instabox pauses at its run limit, and E2B
creates each sandbox with `autoPauseMemory: true`.

## The memory mark

[`memory-data.ts`](memory-data.ts) keeps one `workspace_memory` row for
each sandbox that can hold the memory of its last stop. The ready phase of
each start on a provider that keeps memory writes it, and so does each
memory stop, before the provider call. Each cold stop that the lifecycle
starts deletes it first, and so does the deletion of the org.

A resume keeps the memory only while the workspace token from before
`kept_at` is still the live token. Archive, a suspension, and a failed
create revoke the token, so the next resume boots cold with no write to
the mark. The mark also tells the stop hooks whether a stop kept memory:
then the services, their records, and the catalogue stay, as the
[services area](../services/README.md) says.

Each read of a stopped workspace answers from the same rule. The list
read and `readWorkspace` select `programsKeptColumn`, in the statement
that reads the workspace, and `workspaceRecord` gives it as
`Workspace.programsKept`. `keepsSandboxMemory` and that column share one
SQL expression, so a read never says that the programs were kept when the
next resume boots cold. A workspace in another state has no answer. The
words of the stopped state need it, as
[The resume](../../docs/protocol/stop-and-resume.md#the-resume) says.

## The resume

The first machine phase of a resume reads the mark once, before the token
renews, and saves `resumeMode` in the start job. A Restart always boots
cold. The provider resume gets the mode, and it writes the env file at
each resume. A cold resume of a paused Instabox machine first discards
its memory with `discardMemory: true`, after its paused state is saved.
A cold E2B resume asks for a disk boot.

`recordRunningEnvironment` in [`start-environment.ts`](start-environment.ts)
records the environment of the start. A memory resume keeps the
environment of each earlier start since the last cold boot in
`workspace_kept_environments`, and a cold start drops them. One rule in
that file names the environments whose secret values a filter hides: the
running one and the kept ones. `runningOutputSecrets` reads them in one
statement, with `outputEnvironments`, because it runs for each output
event. The workspace list reads them in the statement of its workspaces,
with `outputEnvironmentsColumn`, for the branch labels of the merge queue.

At the ready phase, `resumeKeptMemory` of
[`memory-resume.ts`](memory-resume.ts) runs a probe in the sandbox. The
ready mark of the startup command lives on the tmpfs of `/run`, so only a
machine whose memory came back has it. A machine without it, such as an
Instabox start that reports `processesPreserved: false`, counts as a cold
resume, with the words of each resume and no notice. When the programs
came back, it runs `sudo -n -- timeout 60 conductive runner memory-resume`.
An exit other than 0, also from an older program, restarts
`conductive-runner.service` instead. The log record `runner_memory_resume`
names the path. A failed restart fails the start. The workspace stays in
Starting until the start ends, so no turn reaches the runner while it
reads its settings again. The provider calls run outside the chat queue,
so the runner can connect again meanwhile.

## The startup script

On a provider that keeps memory, the startup command runs the saved
script in the transient unit `conductive-startup.scope`, as the sandbox
user with the login environment and the env file, from
[`startup-unit.ts`](startup-unit.ts). It first stops the programs that are
left from an earlier run, and it records the digest of the script. At a
memory resume, the probe reports whether the scope still runs and the
digest of its script. The script runs again only when no program of the
scope runs, or when the saved script changed. Otherwise the step says
"Keeping your startup script running". After a memory resume, the
startup command does not restart the runner. Boat keeps the command that
runs the script directly.

## Restart

Restart stops the cloud computer cold in the first machine phase of its
start, as [Restart](routes.md#restart) says, so its resume never keeps
memory. Its start record keeps the kind `resume` and has `fresh: true`,
because older apps accept only `create` and `resume`.

## Tests

`memory-stop.test.ts` runs the stops on the fake Instabox server: the idle
stop of the alarm, which keeps the memory and each service, and the cold
stop of Restart, which ends them. `memory-resume-start.test.ts` runs the
resume there. That memory resume also checks that the filters still hide
the secrets of the start before the stop, and
[`list-facts.test.ts`](../merge-queue/list-facts.test.ts) checks the
branch labels of the workspace list after a memory start.
`durable-idle-stop.test.ts` checks that only the idle stop asks for
`memory`, and `memory-stop-flush.test.ts` that a failed flush warns and
the stop goes on. `resume-mode.test.ts` covers the mark of the ready
machine, a lost memory, and a kept startup script, with a fake command
runner and the real database. `memory-data.test.ts` covers the mark and
the kept environments, and `memory-resume.test.ts` the decisions of the
probe and of the runner. `programs-kept.test.ts` reads `programsKept`
through the list read and the detail read.
