# Instabox as a sandbox provider

Status: Active. On branch `calummoore/instabox-sandbox-provider-2bkv`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

Conductive runs each workspace in a sandbox, a cloud computer, in a provider
account that the app owns and pays for. Boat and E2B are the provider kinds
today. This change adds Instabox (`instabox.sh`, by InsForge) as a third
kind. Instabox runs each machine as a Firecracker microVM behind a REST API
at `https://api.instabox.sh`. The change first moves the provider-neutral
parts of the E2B adapter into a shared machine layer, then adds a thin
Instabox adapter over it. It also adds a stop that keeps memory on each
provider that can keep memory: E2B and Instabox. Boat has no such stop, so
Boat keeps its cold stop.

The change does not put real orgs on Instabox. The `instabox` account ships
at 0% weight. Only test orgs run on it, through Create org or Switch
account, until the vendor facts under
[Blockers](#blockers-outside-the-repository) arrive and the Privacy page
names the region, as
[Regions](../docs/protocol/provider-accounts.md#regions) says.

The brainstorm report, with the capability map of each `SandboxProvider`
method, is at `.context/instabox/brainstorm-report.md`. The Instabox docs
and its OpenAPI file are under `.context/instabox/download/`.

Contract owners:

- [Workspaces and sandboxes](../docs/protocol/workspaces-and-sandboxes.md#the-provider).
- [Provider accounts](../docs/protocol/provider-accounts.md).
- [Stop and resume](../docs/protocol/stop-and-resume.md).
- [Services](../docs/protocol/services.md#lifetime).
- [Isolation](../docs/protocol/isolation.md).
- [Org image](../docs/protocol/org-image.md) and
  [Software image](../docs/protocol/software-image.md).
- The [sandbox README](../worker/sandbox/README.md) and the
  [E2B README](../worker/sandbox/e2b/README.md).

## Decisions

Each decision has the number of its item in the brainstorm or in a later
round. An "instabox decision N" in a protocol doc names one of them.
Every decision is answered. The options check of 7 December 2026 is at
`.context/instabox-sandbox-provider/options-check.md`. The live import
test of 7 December 2026 is under `.context/instabox/probe/`.

- **Instabox decision 1, how Instabox joins the providers: D**, chosen by
  Cal on 4 December 2026. Move the shared parts of the E2B adapter into a
  shared machine layer, then add a thin Instabox adapter. Rejected: A, a
  live test and vendor questions before any build. B, a third adapter
  beside E2B with no shared layer. C, Instabox in place of E2B. Reason:
  each later provider then reuses the command supervisor, the env file
  writer, the port helper, and crash recovery.
- **Instabox decision 2, the base image on Instabox: G**, chosen by Cal
  on 7 December 2026: "can we not just make our own image from scratch
  which replicates what boat/e2b has?". The app builds its own Ubuntu
  24.04 image with the same install steps as the E2B template. Instabox's
  `snapshot import` lays it over a build machine from the `ci` template,
  which is a real Ubuntu 24.04. The build then removes GitHub's extra
  software and the GitHub runner units, and saves the snapshot.
  - Rejected: A, a template that Instabox staff build. B, an import over
    the default Debian 13 build machine. C, the `ci` template with its
    extra software. D, Debian 13 with a rule change. E, `ci` with a strip
    step and no image of our own. F, C now and A later.
  - Reason: the live test showed that an import over the default build
    machine says "Ubuntu 24.04.5" but keeps Debian 13's C library,
    systemd, package database, and `apt` sources. An import over `ci`
    gave Ubuntu's C library 2.39, systemd 255, and Ubuntu's `apt` sources,
    with a 79 GiB system disk.
  - Left behind by the `ci` build machine: about 15 GiB of GitHub's
    software, such as `/opt/hostedtoolcache`, `/usr/local/lib/android`,
    and `/usr/share/dotnet`, and the inactive `instabox-ci-runner` units.
- **Instabox decision 3, a stop that keeps memory: C**, chosen by Cal on 4
  December 2026: "memory stop is actually really useful". Use a stop that
  keeps memory on each provider that can keep memory. Rejected: A, the cold
  stop on every provider. B, the memory stop on Instabox only. Boat has no
  stop that keeps memory: a Boat resume within 10 minutes only sometimes
  gets the same machine back. So C covers E2B and Instabox.
- **Instabox decision 4, room for files: B**, chosen by Cal on 4 December
  2026. Grow the `/data` disk of each Instabox machine to about 55 GiB.
  Rejected: A, the 20 GiB default. C, a vendor template with a large
  system disk. Decision 4b, home on the free system disk of a `ci` build,
  was raised on 7 December 2026. Cal answered "n/a" on 7 December 2026, so
  decision 4 B stays.
- **Instabox decision 5, the Instabox plan: B, Builder**, recorded on 4
  December 2026. Cal's account is already on Builder: $100 a month, 1,000
  machines, 200 running, 1 TiB pooled disk. Rejected: Pro, Team, and
  Enterprise.
- **Instabox decision 6, which stops keep memory: A**, chosen by Cal on 7
  December 2026. Only the idle stop and the provider backstop keep memory.
  Archive, a suspension, and an org deletion stop cold. A sandbox that
  already holds memory boots cold at its next resume after an Archive, a
  suspension, or a token revocation. Rejected: B, every stop keeps memory.
  D, a stop keeps memory unless it revokes the token. Reason: the Archive
  and abuse rules stay true.
- **Instabox decision 7, what a resume that keeps memory applies: G**,
  chosen by Cal on 7 December 2026: "can we not update the settings but
  keep from memory?". A memory resume never boots cold for a changed
  setting.
  - The Worker writes the env file again at each memory resume. The runner
    then reads its settings again in place, through the path of its
    release swap. Programs that agents started keep running.
  - Each program that starts after the resume gets the new values: new
    agent commands, new services, new terminals.
  - Programs that kept running keep the values of their own start. Unix
    cannot change the env vars of a running program.
  - The output filter hides the values of every start since the last cold
    boot, so that an old secret value stays hidden.
  - Rejected: A, a Restart at each memory resume. B, A and a cold boot when
    the env vars changed. C, a cold boot when any start setting changed. D,
    a cold boot when the env vars changed and a Restart when needed. E, D
    with an in-place reload. F, D with a weekly cold boot. Reason: Cal
    wants the programs to stay.
- **Instabox decision 8, the Instabox account space: keep the personal
  org**, chosen by Cal on 7 December 2026: "don't worry about it". The app
  uses Cal's personal Instabox org on Builder, beside his CI jobs.
  Rejected: A, test orgs only until a move. B, move the CI to a new
  Instabox workspace. C, a new Instabox workspace for the app. Risk that
  stays: any workflow in a linked private repository can name a snapshot
  that was saved from a `ci` machine, and decision 2 G saves from one. The
  CI jobs also share the limits of the account.
- **Instabox decision 9, the startup script at a memory resume: E**,
  chosen by Cal on 7 December 2026: "can we not check what is running or
  something". The startup script runs in a unit of its own. At a memory
  resume, it runs again only when none of its programs still run.
  Rejected: A, run it at every resume. B, skip it at a memory resume. C,
  skip it unless it changed, with a cold boot for a change. D, run it with
  a variable that says whether memory was kept. Reason: programs never
  start twice, and a script whose programs ended runs again.
- **Instabox decision 10, a fresh computer on request: B**, chosen by Cal
  on 7 December 2026: "we already have a restart on the ready dropdown".
  Add a cold restart of the whole cloud computer to the menu of the header
  state, beside Restart. Rejected: A, change nothing. C, a fresh start in
  the stopped bar. D, a weekly cold boot.

- **Instabox decision 11, the empty Services line: B**, chosen by Cal on 7
  December 2026. "Ask the agent to start a server as a service. It keeps
  running after the agent replies." Rejected: A, keep the line. C, words
  by computer kind.
- **Instabox decision 12, the words of the Cloud computer tab: B**, chosen
  by Cal on 7 December 2026. The startup script runs when a workspace
  starts or resumes, unless its programs still run. Changes reach
  programs that start after the next start or resume. Rejected: A, keep
  the words. C, B and a mark on each stale service.
- **Instabox decision 13, saved memory that is lost: A**, chosen by Cal on
  7 December 2026. The stopped bar keeps its words. A rare loss of saved
  memory gives a cold boot, and the docs record the risk. Rejected: B, the
  Worker clears the memory mark. C, softer words.
- **Instabox decision 14, a memory stop during an agent turn: B**, chosen
  by Cal on 7 December 2026. At a memory resume, the runner ends each turn
  that the app ended, before it connects again. Rejected: A, rely on
  design call 15. C, keep the turn open through the stop.

- **Instabox decision 10, the reset button: A**, chosen by Cal on 8
  December 2026, after he asked on 7 December: "can we just have one reset
  button, we don't need 2". The one Restart of the header state menu
  restarts the whole cloud computer cold. It ends every program, service,
  terminal command, and agent turn, keeps the files and the chat, and
  installs updates. It replaces today's Restart, which keeps services and
  terminal shells. Cal approved this removal of behaviour on `origin/main`.
  The automatic restart when the runner is away stays as it is. Rejected:
  B, keep only today's Restart. C, one Restart with a checkbox. The earlier
  answer B of 7 December, a second item "Restart computer", is replaced.

### Answered on 8 December 2026, from the live check of Milestone 6

- **Instabox decision 15, software left from the `ci` template: A**,
  chosen by Cal on 8 December 2026. Keep the base snapshot as Milestone 6
  built it: about 3 GiB of template packages stay, and `apt` does not name
  52 packages of the app's image. `docs/protocol/base-image.md` records the
  gap. Rejected: B, remove more template packages. C, B and install the
  app's packages again with `apt`. D, an Instabox import mode that keeps
  the image's package database.
- **Instabox decision 16, the cold boot after a memory stop: C**, chosen
  by Cal on 8 December 2026. A cold boot of an Instabox machine that holds
  memory stops it with `discardMemory: true`, so its old programs never
  run again. Before each memory stop that the Worker starts, the Worker
  runs `sync` in the machine, so that only a backstop pause can lose
  unflushed writes. Rejected: A, a memory resume, then a cold restart. B,
  `discardMemory` with no `sync`.

## Design calls

Each call is mine, made on 4 December 2026, and revised on 7 December
2026 after the options check and the live import test. None changes a
requirement.

1. Add the account kind `instabox` with the account ID `instabox`. Its
   entry in `SANDBOX_PROVIDER_ACCOUNTS` has `kind`, `apiKey`, and
   `baseSnapshotId`. Use the fixed origin `https://api.instabox.sh`.
2. Create each machine with `vault: false`, `secrets: []`, `envSecrets:
   []`, and no `env`. No Instabox credential store and no stored env value
   then reach the sandbox.
3. Write the env file at each create and resume through the command
   input, with the shared env writer.
4. Send `noHistory: true` on each command, so that Instabox keeps no
   command output.
5. Run `runCommand` as a streamed command, with the 18 MiB budget and a
   600-second limit. A plain reply cuts each stream at 1 MiB.
6. Run detached commands through the shared command supervisor. Read its
   output files with `Range` reads at the saved byte offsets.
7. Read `fileInfo` with a one-byte `Range` read. Treat `409 not_a_file` as
   a folder and `416` as an empty file.
8. Publish the app's ports as private ports. Store each port token
   encrypted in D1, because Instabox returns it only once.
9. Send the port token as the `__Host-instabox_port_auth` cookie, and strip
   that cookie both ways in the proxies.
10. Never install Instabox's port agent. Sandbox code could use its
    credential to make a private port public.
11. Recover a create with the same `Idempotency-Key`, the unique machine
    name, and a metadata label. Add no D1 create-claim table.
12. Keep a D1 map from the app's snapshot name to the Instabox snapshot ID.
13. Stop each build machine cold before its image save, so that no saved
    snapshot holds memory.
14. Turn off Instabox's swap file in the template. Snapshots carry it, and
    it can hold secrets.
15. Keep the app's alarm as the stop. Create each Instabox machine with its
    idle pause off, so that no Instabox idle pause lands in a turn.
    `setAutoStop(ttl)` sets `maxRunMinutes` to the run so far plus `ttl`,
    as the backstop. On Builder, a max-run pause has no cooldown. A backstop
    pause keeps memory, and a resume treats it as a memory stop. Treat
    `runtime.processesPreserved: false` as a cold resume. Revised on 8
    December 2026: an activity lease wakes a paused machine and lasts at
    most an hour, so it is not the backstop.
16. Reject `desktop` and `fork` with the safe typed error, as E2B does.
17. Give Instabox no disk line and no restart near day 14.
18. Add the Instabox error codes to the provider codes that logs allow.
19. A memory stop on E2B uses `memory: true`. Builds and image saves keep
    `memory: false`.
20. The saved memory of a stopped workspace never starts another sandbox.
    It is not a saved snapshot.
21. The E2B backstop keeps memory too, so that it acts as the idle stop
    does. Check the cost and the retention of an E2B memory pause first.
22. An operator script under `image/instabox/` builds the Instabox base
    snapshot, as `image/e2b/build-template.mjs` builds the E2B template.
    The Worker never builds it. The script pins the `ci` template version
    and checks the result against a saved list of removed folders and
    units.
23. Keep `/home/user` on the grown `/data` disk with a bind mount, so that
    decision 4 B gives the room and the app's paths stay the same.
24. Keep the image's own user. The import maps UID 1000 to the machine's
    user, so the build makes that user `user`, as on Boat and E2B.
25. A runner that cannot read its settings in place gets a Restart at a
    memory resume. Older runners then keep working.
26. When the startup script changed since its last run, a memory resume
    stops the programs that are left from it, then runs the new script.
27. The cold Restart of decision 10 shows for the states that already show
    Restart. Its words name no provider, and it always asks first.
28. A start after a cold restart keeps `kind: 'resume'` with an optional
    field such as `fresh: true`, because older apps accept only `create`
    and `resume`.
29. The Providers tab shows its existing control for three accounts: one
    field for each account. The operator keeps `instabox` at 0%, and puts a
    test org on it with Create org or Switch account. Revised on 8 December
    2026: the control already shows fields for more than two accounts.
30. The free storage figure of a build measures the disk that holds the
    home folder. On Instabox, that is `/data`.
31. An org deletion is a cold stop, as decision 6 A says. A sandbox that
    holds memory boots cold at its next resume after an org deletion too.
32. No app check keeps real orgs off `instabox`. The operator keeps the
    weight at 0%, as for E2B before its documents. A new gate needs the
    user's choice.
33. The Secrets filter keeps hiding only the current value of a secret.
    The risk that a program that kept running prints an old value is
    recorded in `docs/protocol/secret-requests.md`.
34. Instabox sandboxes get the computer tools, because the shared install
    steps of decision 2 G install them. The live check proves them.
35. The service help texts in `crates/cnd-tools/` take the words of
    decision 11.
36. One exhaustive switch, `requiresDiskRestart(kind)`, answers the five
    Boat-only checks. A new kind then fails the type check there.
37. Instabox port URLs must use the fixed domain `instabox.tech`. A reply
    with another URL is refused.
38. Each Instabox create grows `/data` to 55 GiB, as decision 4 B says.
39. Instabox root helpers run through `sudo -n` and a small launcher that
    prints the helper's process ID, because exec reports none. The
    detached supervisor runs in its own session.
40. A failed Instabox create replays its failure for the same key. Design
    call 11 stays, and
    [the follow-up item](follow-ups/instabox-failed-create-retry.md) holds
    the fix.
41. The start after a cold Restart has the 20-minute limit of a start, not
    the 3-minute limit of the old Restart, because it is a resume.
42. A failed automatic restart keeps today's words, because it restarts
    only the app's software. Only the manual Restart gets "The cloud
    computer didn't restart. Try again."
43. The repository change refusal "Restart the software, then try again."
    becomes "Restart the cloud computer, then try again.", because Restart
    now restarts the cloud computer.
44. The memory mark of a workspace holds only while the workspace token
    from before the mark is still live. So Archive, a suspension, and any
    token revocation make the next resume cold.
45. At a memory resume, a probe of a ready mark in `/run` of the machine
    decides whether the memory came back. A machine without it is a cold
    resume with no notice, which covers `processesPreserved: false`.
46. The startup script runs in its own unit only on providers that can
    keep memory. Boat keeps its direct run, because it has no memory
    resume.
47. E2B is asked to resume with memory only after a full pause.
48. The runner reload runs at the ready phase of a memory resume. Its
    fallback restarts only the runner unit. Turns wait while the
    workspace shows Starting.
49. A failed `sync` before a memory stop logs a warning, and the stop goes
    on.
50. The cold stop of Restart runs inside the start that follows it, and the
    workspace shows Starting until that start ends.
51. An Instabox snapshot save of a paused machine discards its memory
    first.
52. The runner reload uses a local socket from `conductive runner
    memory-resume`, not a runner message. It execs the launcher in place,
    keeps only the variables of the service start, and installs no
    release.
53. Made on 8 December 2026: the Worker reads `programsKept` in the SQL
    statement that reads each workspace, with the one expression that
    `keepsSandboxMemory` uses. So the list makes no read for each
    workspace, and a read never disagrees with the next resume. A
    workspace that is not stopped gets no answer, not `false`.
54. Made on 8 December 2026: each record that the Worker builds from D1
    carries `programsKept`, so the event of a stop gives it too. The
    record that the devices area builds by hand leaves it out, as an
    older Worker does.
55. Made on 8 December 2026: the development backend answers
    `programsKept` from its set of workspaces that hold memory. Its
    Archive empties that set, because Archive on the Worker revokes the
    token, so the resume after a Restore boots cold.
56. Made on 8 December 2026: the note under the env vars keeps both
    sentences of `docs/protocol/startup-script-and-env-vars.md`: "Changes
    reach programs that start after the next start or resume. Programs
    that kept running keep their old values." Decision 12 B names only
    the first, and the protocol and the guides name both.
57. Made on 8 December 2026: the refused Restart toast gets its own
    mockup page, `app/restart/refused`, before the app shows it. The
    failed Restart page `app/restart/failed` shows
    `restartCopy.computerFailed`, as design call 42 says.
58. Made on 8 December 2026: the dev fake of the app takes
    `services=<state>`. A memory stop keeps the list, and a cold stop,
    Restart, and Archive end it, so the dev app shows both states of
    `app/tools/services/resume`.
59. Made on 9 December 2026, review finding 1: one shared script enables
    each unit and starts it only when systemd runs, so the E2B build starts
    its services again and a Docker build only enables them.
60. Made on 9 December 2026, review finding 2: the first publish of an
    Instabox port takes a 90-second claim in D1. A failed claimant keeps
    its claim until the lease ends, so other callers get 503 for up to 90
    seconds after a failed first publish.
61. Made on 9 December 2026, review finding 103: during an automatic
    restart, the repository change refusal keeps "The software is
    restarting", because that restart restarts only the app's software.
62. Made on 9 December 2026, review finding 104: a failed Restart start
    shows the Restart words only when its message is the default start
    failure text. Every other failure keeps its own words.

## Blockers outside the repository

- Written consent that the app may run its users' code on its Instabox
  account.
- The countries of Instabox's hosts, saved memory, snapshots, and object
  storage. The API has no region setting.
- The company that runs Instabox, its data processing agreement, its
  subprocessors, and the protection of transfers from the UK.
- The limits in writing. The docs say 32 commands at once on one page, and
  256 on Builder on another.
- The thresholds of the abuse checks, which can lock a machine for 24
  hours, and a review path for the app's account.
- A security report and the support terms of the plan.

## Milestone 1: Mockups

Tags: mockup

Depends on: none

A memory stop keeps services, terminals, and dev servers running across a
stop. The services panel, the start steps, and the stopped bar must say so
without naming a provider.

- [x] Add mockup states of the services panel after a resume that kept
      memory, and after a cold resume.
- [x] Add mockup states of the start steps and the stopped bar for a
      memory resume.
- [x] Add the cold restart of decision 10 to the header state menu, with
      its question.
- [x] Run `npm run mockups:check`. Smoke-test the changed pages.
- [x] Update the design and the TODOs of this plan for each problem that
      the mockups show.
- [x] Add a mockup state with the words of decision 12.
- [x] Rework the reset button mockups for decision 10 A: one Restart that
      restarts the whole computer cold, with no second item.

## Milestone 2: Documentation and protocol

Depends on: 1

- [x] Update `docs/protocol/workspaces-and-sandboxes.md` with three
      providers and instabox decision 1.
- [x] Update `docs/protocol/stop-and-resume.md` and
      `docs/protocol/services.md` with the memory stop, from decisions 3,
      6, and 7.
- [x] Update `docs/protocol/isolation.md` with the app's Instabox key and
      the rule for saved memory.
- [x] Update `docs/protocol/org-image.md`, `docs/protocol/software-image.md`,
      and `docs/protocol/disk-line.md` with the Instabox template and disk.
- [x] Update `docs/protocol/port-previews.md` with the Instabox port
      credential.
- [x] Update `worker/sandbox/README.md`, `docs/deployment.md`, and
      `docs/sandbox-provider-accounts.md`.
- [x] Update `docs/protocol/workspace-life.md` and
      `docs/protocol/workspaces-and-sandboxes.md` with decisions 9 and 10.
- [x] Update `docs/protocol/restart-the-software.md` and the guides that
      describe Restart, such as `src/marketing/docs/cloud-computer.md`,
      for the cold Restart of decision 10 A.
- [x] Update `docs/protocol/services-in-the-app.md`,
      `docs/protocol/terminal-shell.md`, and the env var rule of
      `docs/protocol/workspaces-and-sandboxes.md` for the memory stop, with
      decisions 11 and 12.
- [x] Write decision 14 into `docs/protocol/stop-and-resume.md` and
      `docs/protocol/session-watches.md`.
- [x] Read both legal pages and each public guide in full. Update each
      sentence that restates a changed fact. Known sentences: the services
      paragraph of `src/marketing/privacy.ts`, and lines in
      `src/marketing/docs/workspaces.md`,
      `src/marketing/docs/terminal-and-previews.md`,
      `src/marketing/docs/security.md`, and
      `src/marketing/docs/cloud-computer.md`. Set the Terms date when the
      Terms text changes.
- [x] Update the services guidance of the runner in
      `crates/cnd-runner/src/engine/instructions.rs`.

## Milestone 3: Shared machine layer

Depends on: 2

Move the provider-neutral parts of `worker/sandbox/e2b/` into
`worker/sandbox/machine/`. The E2B adapter keeps its behaviour.

- [x] Move the detached command supervisor and its offset reads.
- [x] Move the env file writer.
- [x] Move the port relay helper and its ingress file.
- [x] Move the bounded file reads and identity recovery.
- [x] Run the provider contract suite and the E2B tests. They pass with
      no changed assertion.

## Milestone 4: Shared image steps

Depends on: 2

- [x] Move the install steps under `image/e2b/` that are not E2B-specific
      into a shared folder. The E2B template build gives the same image.
- [x] Add a Docker image of the app's base, `FROM ubuntu:24.04` with the
      shared install steps, for the Instabox import.
- [x] Run the E2B `--prepare` command and the image typecheck.

## Milestone 5: Instabox adapter

Depends on: 3

- [x] Add the `instabox` kind to `worker/sandbox/accounts.ts` and
      `worker/sandbox/client.ts`.
- [x] Add `worker/sandbox/instabox/` with its fixed routes, byte budgets,
      and typed errors, over the shared machine layer.
- [x] Add a D1 migration for the port tokens and the snapshot map. The
      previous Worker keeps working on its schema.
- [x] Add a fake Instabox server and a contract driver. Register every
      contract of the provider contract suite.
- [x] Make the five Boat-only checks name each kind. A new kind then fails
      the type check.
- [x] Let operators choose `instabox` in Create org and Switch account.
      Keep the weights slider as it is, as design call 29 says.

## Milestone 6: Instabox template and live check

Depends on: 4, 5

- [x] Add the base snapshot build of decision 2 and design call 22, and
      record its snapshot ID: `sn_agrfl4ryr43b2ohr7sv5ja4spu`.
- [x] Add a live check under `image/instabox/`. It checks create, stop,
      resume, ports, a WebSocket preview, commands, files, and a heavy
      build. It also checks these facts:
  - [x] A machine from the base snapshot has `deleteAt: null` and no
        GitHub runner units.
  - [x] Home on the grown `/data`, and the free room on `/` and `/data`.
  - [x] A full `/` and a full `/data`.
  - [x] The guest clock after a long memory stop.
  - [x] How long old programs run in a cold boot from memory.
  - [x] A machine with its idle pause off, and a `maxRunMinutes` backstop
        that pauses it and lets it resume at once.
  - [x] The port proxy reaches `127.0.0.1:7682`. It does not keep the
        `Host` header: it sends `Host: 127.0.0.1:<port>` and the public
        name in `X-Forwarded-Host`, so the relay accepts that form for
        `instabox.tech`. The download route reads as root. A detached
        helper survives a closed command stream.
- [x] Make the preview relay strip every provider's port cookie from one
      shared list in `src/shared/preview-ingress-config.json`, which the
      Worker credentials also read. Today it strips only Boat's
      `_port_auth`, so the Instabox port cookie can reach the previewed app.
- [x] Run the live check on Cal's Builder account. Save its log under
      `.context/instabox-sandbox-provider/`.

Evidence: `.context/instabox-sandbox-provider/m6-design.md`, the build
results under `.context/instabox-sandbox-provider/snapshot-builds/`, and
the run summaries under `.context/instabox-sandbox-provider/live/`.

## Milestone 7: The stop that keeps memory

Depends on: 2, 5

- [x] Add a stop mode to `SandboxProvider`: cold or memory. Boat accepts
      only cold.
- [x] Use the memory stop for the stops of decision 6 on E2B and Instabox.
- [x] Store a mark when a sandbox holds memory. Boot cold at the next
      resume after a stop that decision 6 makes cold. On Instabox, stop
      with `discardMemory: true`, as decision 16 C says. Run `sync` in the
      machine before each memory stop that the Worker starts.
- [x] Apply decision 7 at each memory resume: write the env file, and
      make the runner read its settings again in place, with design call
      52. No runner message changed.
- [x] Make the output filter hide the values of every start since the
      last cold boot.
- [x] Run the startup script in a unit of its own, and apply decision 9
      at each memory resume.
- [x] Keep services and their records across a memory stop.
- [x] Make Restart of decision 10 A a cold stop and start of the cloud
      computer, with design call 41. Keep the automatic restart as it is.
      Update the code READMEs that describe Restart:
      `worker/chat/README.md`, `worker/lifecycle/README.md`,
      `src/previews/README.md`, and `worker/services/README.md`. Update
      `plans/follow-ups/restart-limit-tests-use-the-constant.md`.
- [x] Send the new start steps from the Worker and the dev backend.

## Milestone 7c: Wire fields for the fresh start and the kept programs

Depends on: 7

- [x] Add the optional field `fresh` to `WorkspaceStart` in
      `crates/cnd-runner-interface/`, as design call 28 says. The Worker
      sets it on the start after a Restart.
- [x] Add an optional field to `Workspace` that says that the last stop
      kept the running programs. The Worker fills it for a stopped
      workspace from the memory mark, for the stopped words of decision
      13 A.
- [x] Regenerate the types with
      `cargo run -p cnd-runner-interface --example export_bindings`.
- [x] Apply decision 14 and design calls 30 and 31.
- [x] Name `portCookies` and `forwardedHostDomains` in the line about
      `preview-ingress-config.json` in `src/shared/README.md`. Check the
      relay `Host` rule in `docs/protocol/terminal-previews-and-desktop.md`
      for the Instabox form: the proxy sends `Host: 127.0.0.1:<port>` and
      the public name in `X-Forwarded-Host`.
- [x] Change the service help texts of design call 35.

Evidence of the Worker part: `.context/instabox-sandbox-provider/m7a-design.md`,
and the test, mutation, and repeat logs `m7a-*.log` in the same folder.

## Milestone 8: Services panel and cold restart

Tags: ui

Depends on: 1, 7, 7c

- [x] Build the services panel states from the mockups.
- [x] Build the cold Restart in the header state menu from the mockups.
      It always asks first. Change `restartCopy.failed` to "The cloud
      computer didn't restart. Try again." for the manual Restart only, as
      design call 42 says. The shared copy already shows the new words, so
      the branch must not merge before this TODO. Show a refused restart
      in a toast: "Couldn't restart the cloud computer."
- [x] Change the repository change refusal words of design call 43, in
      the code, `docs/protocol/repository-change.md`, and the guides.
- [x] Change the copy of decisions 11 and 12.

## Milestone 9: Verification, commit, review, and pull request

Depends on: every other milestone

- [x] Run the targeted tests, `npm run check`, and the Rust checks.
- [x] Run the live checks of E2B and Instabox with a memory stop. E2B
      blocked: no key. Evidence:
      `.context/instabox-sandbox-provider/live-memory/`.
- [x] Commit with Conventional Commits and push the branch.
- [x] Review the complete local diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report.
- [x] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request. Its description gives the decisions and the
      design calls of this plan with their dates, a permalink to this plan,
      and the follow-up items that the change adds.

## Post-merge follow-up (non-blocking)

- [ ] Release the sandbox software with the relay fixes of Milestone 6.
      Instabox previews in localhost mode answer 403 until a sandbox runs
      that release.

- [ ] Put the `instabox` account in the production `SANDBOX_PROVIDER_ACCOUNTS`
      secret, at 0% weight.
- [ ] Run a test org on `instabox` in production.
- [ ] Raise the weight only after the blockers above clear and the Privacy
      page names the region.
