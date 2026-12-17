# Instabox sandbox client

This adapter implements `SandboxProvider` through the Instabox REST API.
Desktop and fork return safe typed rejected promises.
[The app's Instabox account](../app-accounts.md#the-apps-instabox-account) gives account setup.
The [sandbox requirements](../../../docs/protocol/workspaces-and-sandboxes.md#the-provider)
give the account assignment and provider boundary.
[The app's Instabox key](../../../docs/protocol/provider-keys.md#the-apps-instabox-key)
gives the rules for the key, the port tokens, and the command records.

## Configuration

An entry in the JSON `SANDBOX_PROVIDER_SETTINGS` Worker variable has these fields:

```json
{
  "instabox": {
    "kind": "instabox",
    "baseSnapshotId": "<base snapshot ID>"
  }
}
```

The key is the Worker secret `SANDBOX_PROVIDER_KEY_INSTABOX`, with no JSON.
An entry of the older `SANDBOX_PROVIDER_ACCOUNTS` secret has the same fields and `apiKey`.
[Provider settings and keys](../../../docs/deployment/provider-settings-and-keys.md) gives the rules.

The parser keeps an entry with a key and a snapshot ID that is a safe route segment.
It warns without printing a malformed entry.
Composition also requires D1 and `BOAT_KEY_ENCRYPTION_KEY`.
Every call goes to the fixed origin `https://api.instabox.sh`, with `X-API-Key`.
Port origins use the fixed domain `instabox.tech`.
A machine ID is a DNS label with an optional `m_` prefix.
Its port host is `<port>-<ID without m_>.instabox.tech`.

## Fixed routes

| Use | Route |
| --- | --- |
| Create | `POST /v1/machines` |
| Read, run limit, disk | `GET` and `PATCH /v1/machines/{id}` |
| Delete | `DELETE /v1/machines/{id}`, with `X-Confirm-Delete` |
| Start, stop, and suspend | `POST /v1/machines/{id}/start`, `/stop`, and `/suspend` |
| Operation | `GET /v1/operations/{id}?wait=25s` |
| Command | `POST /v1/machines/{id}/exec` |
| File content | `GET /v1/machines/{id}/files/content` |
| Private port | `POST /v1/machines/{id}/ports` |
| Snapshot | `POST /v1/machines/{id}/snapshots`, `GET` and `DELETE /v1/snapshots/{id}` |

Each change of a machine or a snapshot sends an `Idempotency-Key`. The list
has no route for the port agent, the desktop, a fork, or a key.

## Lifecycle

Create sends the app's idempotency key as `Idempotency-Key`, so a retry gets the first reply.
The body has no `env`, no Vault, no stored secret, and no disk size.
It names the snapshot from the D1 map, or the base snapshot.
The machine name is a readable part of the app's name and a digest of the account and the key.
Metadata holds the labels, `conductive_account`, `conductive_request`, and `conductive_name`.
The create turns the idle pause off and sets the run limit from the auto stop time.
The client then waits for the operation with bounded long polls.
It grows `/data` to 55 GiB with `PATCH` when the disk is smaller.
It writes the env file and returns `ready`.
The create reports five parts to the `CreateObserver` of the caller: `snapshot`, `dispatch`, `boot`, `disk`, and `environment`.
`boot` holds the operation wait, the machine read, and the check that the machine is ready. The job step records of a workspace start save each part, and builds save none, as [Step timing](../../../docs/protocol/step-timing.md#job-step-records) says.
A replay that finds the machine stopped returns that state without guest setup.
A machine that still boots after the wait gives 503, and the caller tries the create again.
Instabox replays a failed create operation for the same key.
So a retry of the same start gets the same failure, and a new start attempt uses a new key.

`get` maps the state: `running` and ready is `ready`; `creating`, `starting`,
`resuming`, and a running machine that is not ready are `provisioning`;
`stopping`, `suspending`, and `deleting` are `archiving`; `stopped` and
`suspended` are `archived`; `error` is `error`; a deleted machine is 404.
A `cold` stop uses `/stop`, and a `memory` stop uses `/suspend`, which keeps the running programs.
A machine that refuses a stop because it is stopped, paused, or stopping returns its state.
Resume waits for an operation in progress, starts the machine unless it runs, waits until it is ready,
moves the run limit, and writes the env file. A `memory` start on a paused machine brings back its memory.
A `cold` resume of a paused machine first stops it with `discardMemory: true`, so its old programs never run.
Instabox accepts that stop only after `storage.synced`, so before it the client answers 503 and the caller tries again.
Instabox reports `runtime.processesPreserved` after a start, and the client does not read it.
A probe of the ready mark in `/run` decides whether the programs came back, as [the resume](../../lifecycle/memory-stops.md#the-resume) says.
Delete sends the confirm header, treats 404 as done, waits for the operation, and removes the port tokens.

Instabox has no movable stop deadline. Its `maxRunMinutes` pauses a machine after that much of its
current run, also while it is busy. So `setAutoStop(ttl)` sets the limit to the run so far plus `ttl`,
from the reply's `Date` header. A machine that does not run keeps its state and gets no change.
The idle pause stays off, so no pause comes from Instabox's own idle check.
This backstop pause keeps memory, as [Memory stops and cold stops](../../../docs/protocol/stop-and-resume.md#memory-stops-and-cold-stops) says.

The internal `allocationMode: 'cleanup'` does no guest setup.
It finds a live machine by its unique name. Otherwise it replays the same create, which binds the key.
A failed create without a machine, or a snapshot record that is missing, pending, or deleted,
throws `ProviderAllocationAbsent`.

## Commands and files

Exec runs as the machine's user. A root helper runs with `sudo -n`, because the app's user has passwordless sudo.
Only a helper of the machine's user gets command input, because a sudo policy with input logging records the input of a root command.
Every command sends `noHistory: true`.
A guest call first reads the machine. A machine that does not run gives 409, because a command or a file read would wake it.

`runCommand` is one streamed exec with `Accept: text/event-stream`, as `user` in `/home/user`, with a 600-second limit.
The shared helpers run through [launcher.py](launcher.py). It prints the process ID of the helper first, because exec reports none.
A helper without a deadline, the detached supervisor, runs in a session of its own. So a closed stream cannot end it.
Output on stderr before the start line comes from `sudo` and is dropped.

Detached status reads the supervisor files of the [shared machine layer](../machine/README.md) at saved byte offsets.
One file read takes about 2.3 seconds, so the shared layer makes the reads of each step at the same time.
The download route reads as root and names the file in `X-Instabox-File-Path`.
A read through a link returns the target of the link. A reply that names any other file is refused.
`fileInfo` is a one-byte range read: 206 gives the size, and 409 `not_a_file` a folder.
The route answers the range of an empty file with 200 and no body. A 200 with a body is refused.
The API file of Instabox gives 416 with `Content-Range: bytes */0` for that range, and no path header.
The client reads that reply as an empty file too. It checks the path only when the reply names one.
A process stat file reports size 0 on the download route, so a `cat` command reads it.
One guest call of the shared [environment helper](../machine/environment.py) writes the env file `/run/ascii-secrets/env.sh`, because one guest call costs about 2 seconds.
The call runs as the machine's user, with the values on its command input. Its root steps run with `sudo -n` and get no input, so no root command gets the values.
The comments of the helper and of the shared writer give the order of the steps and the cleanup after a failure.
The values enter neither the arguments nor the output of a process.
The command input is at most 1 MiB. The Worker refuses a larger env file before any guest call.

## Private ports and previews

`privatePort` publishes the port with `access: "private"`. AES-GCM encrypts the token before D1 stores it.
The encryption context binds the account, the machine, and the port. A stored token needs no call.
Instabox shows a token only once, and a new token ends the old one. So a caller without a stored token
first claims the port in D1, with a lease of 90 seconds, three times the deadline of one request.
Only the claimant publishes the port and saves its token. Each other caller reads the saved token,
or gets 503 while the lease lasts and tries again. The save checks that the claim is still the caller's
and that its lease lasts, so a slow caller never replaces a newer token.
A claimant that fails keeps its claim until the lease ends, so none of its requests can still change the token after a new claim.
A port that is private already gives no token again, so the claimant asks for a new one.
A publish reply must name the fixed port origin.
The credential is the cookie `__Host-instabox_port_auth`. The proxies strip that cookie and the `_token` query name.
The Instabox port proxy also removes that cookie, and it keeps the app's other cookies and its `Authorization` header.
The [live check](../../../image/instabox/live-check.md) fails when one of these facts does not hold on the path that uses it.
The Worker never installs the port agent of Instabox.
Localhost mode keeps the port. The preview relay port registers itself as its alias in the ingress file,
with the machine ID without `m_` and `instabox.tech` as its identity.
The port proxy reaches `127.0.0.1`. It sends `Host: 127.0.0.1:<port>` and the public name in `X-Forwarded-Host`,
so the preview relay accepts that form for `instabox.tech`, as the [relay README](../../../crates/cnd-relay/README.md) says.

## Snapshots

The D1 map holds each app snapshot name with its source machine, Instabox ID, and state.
A save stops a running machine cold first, and discards the memory of a paused one. Its Instabox name is `conductive-<name>`.
Its key is a digest of the account and the name, so a retry sends or replays the first save, and never makes a second one.
The machine stays stopped after the save.
A save that finds the stop still running gives 503 `unavailable`, so the caller tries the save again.
`SnapshotRecord` in [snapshot-data.ts](snapshot-data.ts) says when a row has no ID.
`getSnapshot` gives 404 for a row without an ID, and the caller saves again with the same key.
Delete sends the save with the same key to learn a missing ID.
Each such save sends the first request, or replays one whose reply was lost.
Delete then deletes by ID with the confirm header, and keeps a tombstone.

## Response budgets

Control, operation, port, snapshot, and error replies each have the 1 MiB budget.
A streamed command has 18 MiB over the whole stream, and the shared predicted JSON budget.
File reads use the caller's decoded byte limit.
Readers count received bytes. They do not trust `Content-Length`.
An error keeps only a stable Instabox code from a fixed list, with `Retry-After` or `retryAfterSeconds`.
A failed operation and a streamed `error` event take the fixed status of their code.

## Development

Run `npm run test -- worker/sandbox/instabox` with Node 24.
The shared contracts cover lifecycle, snapshots, commands, files, ports, and errors.
Wire tests use [FakeInstabox](../../test-support/fake-instabox.ts) and real local D1.
The runtime tests run the shipped launcher with `python3`.
Real boot, `sudo`, the port proxy, and the download route need provider access.

### Key Code

- [client.ts](client.ts) composes the provider methods and the cleanup mode.
- [control.ts](control.ts) and [routes.ts](routes.ts) own the fixed routes, headers, deadlines, and bounded replies.
- [allocation.ts](allocation.ts) owns the create, the disk growth, and identity-only cleanup.
- [lifecycle.ts](lifecycle.ts) owns stop, start, delete, and the run limit. [operations.ts](operations.ts) waits for operations.
- [exec.ts](exec.ts) and [sse.ts](sse.ts) run commands and read their event streams.
- [process.ts](process.ts), [files.ts](files.ts), [environment.ts](environment.ts), and [ports.ts](ports.ts) adapt Instabox to the shared machine layer.
- [port-tokens.ts](port-tokens.ts) and [snapshot-data.ts](snapshot-data.ts) own the D1 records.
- [errors.ts](errors.ts) maps errors and lists the stable codes.
