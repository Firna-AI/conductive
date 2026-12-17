# Shared machine layer

This folder owns guest-machine behavior that several sandbox providers can
reuse. It does not know a provider's control routes, traffic tokens, or D1
tables. Each provider supplies the transport operations through the small
interfaces in these modules.

The layer owns the detached command supervisor and its byte-offset status
reads, protected environment-file publication, private-port relay flow,
bounded file reads, provider-neutral identity validation, and recovery of a
machine identity after an uncertain allocation.

## Interfaces

- `MachineProcessRunner` runs a guest helper and yields validated process
  events.
- `MachineFileSession` reads file metadata, complete files, and byte ranges.
- `MachineEnvironmentTransport` runs the environment helper. It has two
  kinds. An upload transport uploads the env bytes between a root
  `environment_prepare` call and a root `environment_commit` call of the
  helper. An input transport gives the env bytes to one `environment_write`
  call of the helper on its standard input. That call runs as the machine's
  user. The helper runs its root steps through `sudo -n` with no input. An
  input transport declares the byte limit of its input, and the writer
  refuses a larger env file before any guest call.
- `MachinePortTransport` checks readiness, returns the private credential
  of the requested port, and publishes preview ingress metadata. Its
  optional relay serves localhost mode. A transport without it keeps the
  requested port, because its provider reaches loopback listeners itself.
- `MachineRecoveryOperations` resolves an allocation identity and completes
  its durable record.

## Development

Run `npm run test -- worker/sandbox` from the repository root with Node 24.
The runtime tests execute the shipped Python helpers in a temporary folder of
the test run, with [runtime.test-support.ts](runtime.test-support.ts). Provider tests supply
the transport implementations and verify the existing behavior.

### Key Code

- [commands.ts](commands.ts) supervises waiting and detached commands.
- [command-status.ts](command-status.ts) reads the state of a detached
  command. It reads the command record and the exit record at the same
  time, because one file read on Instabox takes about 2 seconds. A
  missing command record gives `lost` at once. The exit read, and its
  error, count only when the command record is valid.
- [command-output.ts](command-output.ts) reads stdout and stderr from saved
  byte offsets, after the exit record. It reads the sizes of both streams
  at the same time, then the new bytes of both streams at the same time.
  So a final status still holds all the output.
- [command-paths.ts](command-paths.ts) gives the guest paths of the
  supervisor's files and of a process stat file.
- [command-supervisor.py](command-supervisor.py) runs the detached process and
  writes its private runtime files.
- [environment.ts](environment.ts) publishes the protected env file and
  preview ingress metadata.
- [environment.py](environment.py) performs the atomic guest-file updates.
- [files.ts](files.ts) reads bounded file content and returns base64 data.
- [file-content.ts](file-content.ts) validates metadata and byte-range replies.
- [deadline-response.ts](deadline-response.ts) makes a body read that the
  request deadline aborts fail with `unavailable`.
- [ports.ts](ports.ts) runs the loopback relay and returns the shared port
  descriptor.
- [identity.ts](identity.ts) validates provider-neutral machine identities.
- [recovery.ts](recovery.ts) resolves a lost allocation without dispatching a
  second mutation.
