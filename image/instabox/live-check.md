# Instabox live check

This mode of the [developer live check](../developer-scripts.md#live-check)
drives the real Instabox adapter in
[`worker/sandbox/instabox/`](../../worker/sandbox/instabox/README.md)
against a real Instabox account. It starts from the
[Instabox base snapshot](README.md). It uses a local D1 database for the
port tokens and the snapshot map. It creates no app user, org, workspace,
GitHub token, or agent session.

## Prepare without credentials

Run from the repository root with Node 24 and the root and runner packages
installed:

```sh
node image/live-check.mjs --provider=instabox --help
node image/live-check.mjs --provider=instabox --prepare
```

`--prepare` checks that the probes and the provider migration exist. It uses
no credential and no provider.

## Real inputs

Supply each value through the process environment. Put no key in a saved
command, a file, `.env`, or `.dev.vars`.

| Name | Value |
| --- | --- |
| `LIVE_INSTABOX_KEY` | An Instabox API key of the account. |
| `LIVE_INSTABOX_SNAPSHOT_ID` | The ID of the base snapshot that the snapshot builder printed. |

Optional inputs:

| Name | Value |
| --- | --- |
| `LIVE_OUTPUT` | The output folder. It must be under `.context/`. The default is `.context/instabox-sandbox-provider/live/run-<run ID>`. |
| `LIVE_INSTABOX_PAUSE_MINUTES` | The length of the long memory pause, from 1 to 240. The default is 15. |
| `LIVE_CONDUCTIVE_RELEASE_SERVER` | Another release server. The default is `https://runner.conductive.build`. |
| `LIVE_INSTABOX_RELAY_BINARY` | The absolute path of a local `conductive` build, such as `target/release/conductive`. The release step uploads it, checks its SHA-256, and runs the preview relay from it. Use it to check relay changes before a release. The machine needs the same C library as the build machine. |

The run takes about 45 minutes with the default pause.

```sh
node image/live-check.mjs --provider=instabox
```

## Steps

Each step records measured facts. A failed step records a safe failure word,
and the run goes on. The run fails when a step fails.

1. `create`: create machine A from the base snapshot through the adapter.
2. `machine`: read the raw machine. It must have no delete time, the idle
   pause off, and a 55 GiB `/data`.
3. `base`: no GitHub runner units, home `/home/user` on `/data/home`, no
   swap, no provider notes in the home folder, Node 24, Docker, the computer
   services, and an `/etc/environment` without GitHub keys. The step also
   records the free room on `/` and `/data`.
4. `commands`: a waiting command with its exit code and output, and a
   detached command of 30 seconds, read from saved byte offsets. Its start
   returns and closes its command stream within seconds. The command must
   then still print every line and exit with 0.
5. `files`: text, empty file, folder, symlink, size limit, a missing file,
   and a root-only file. The download route must read as root.
6. `environment`: the env file holds the current value with mode 0600, and
   the preview ingress file names the machine.
7. `release`: install the newest release and start the preview relay socket.
   With `LIVE_INSTABOX_RELAY_BINARY`, the relay runs the local build. A
   failed install command fails the step.
8. `preview`: a probe server on `127.0.0.1`, `::1`, and `0.0.0.0`. The check
   sends HTTP and binary WebSocket requests through the relay port 7682 and
   straight to the network port. It records the `Host` that the port proxy
   sends, whether the proxy reaches a loopback-only server, and whether the
   relay accepts the request. Each request also sends an app cookie. The
   relay request is the shape of a preview: the app must see the app cookie
   and not the port cookie. The network request is the shape of the
   terminal, with `Authorization: Basic`: the app must see that header and
   not the port cookie.
9. `coldCycle`: a cold stop and a resume. The boot ID changes, the old
   detached command is lost, the env file is new, and the relay listens.
10. `memoryPause`: a backstop of one minute pauses the machine with memory.
    After the long pause, a resume at once must keep the programs. The step
    records the guest clock against the local clock and the clock of the API.
11. `coldFromMemory`: a backstop pause of at least 30 seconds, a memory
    resume, then a cold stop and a start. The resume and stop times bound
    how long the old programs can run. When the guest clock moves over the
    pause, a tick file also shows how long they ran.
12. `discardMemory`: a backstop pause, then the stop route with
    `discardMemory` and no memory resume. No tick may come after the pause,
    and the next start must be a cold boot.
13. `heavyBuild`: a release build of ripgrep 14.1.1 with locked crates for a
    few minutes. A failed build fails the step. The step records the load
    and the out-of-memory kills.
14. `fullRoot` and `fullData`: fill `/` as root and `/data` as the user. The
    step fails when the fill leaves 64 MiB or more free. It records which
    adapter calls still work, whether `/tmp` can take a file, and the file
    system of `/tmp`, then frees the disk.
15. `snapshot`: save machine A, create machine B from the saved snapshot
    through the snapshot map, check B, and delete B and the snapshot.

## Output and cleanup

The check writes `summary.json` and `resources.json` to its output folder.
They hold measured numbers, booleans, and short provider words only: no key,
no port token, no cookie value, and no raw command output.

Every machine and snapshot of a run has a name that starts with the run ID,
`cnd-live-<time>-<hex>`. Instabox stores app snapshots as
`conductive-<name>`. Cleanup runs after success and failure:

1. The adapter deletes each journaled snapshot and machine, newest first.
   An unknown machine ID comes from the identity-only cleanup mode.
2. A final sweep lists the account and deletes only names that start with
   the run ID or `conductive-<run ID>`. It never deletes another name.
3. `summary.json` lists every remaining `cnd-` and `conductive-cnd-` name,
   with its ID and state.

An incomplete cleanup makes the check fail. Read `cleanupNeeded` and `sweep`
in `summary.json`, and delete the named resources in the account.
