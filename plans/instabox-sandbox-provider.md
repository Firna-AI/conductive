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

Each decision has the number of its item in the brainstorm. An "instabox
decision N" in a protocol doc names one of them.

### Answered

- **Instabox decision 1, how Instabox joins the providers: D**, chosen by
  Cal on 4 December 2026. Move the shared parts of the E2B adapter into a
  shared machine layer, then add a thin Instabox adapter. Rejected: A, a
  live test and vendor questions before any build. B, a third adapter
  beside E2B with no shared layer. C, Instabox in place of E2B. Reason:
  each later provider then reuses the command supervisor, the env file
  writer, the port helper, and crash recovery.
- **Instabox decision 3, a stop that keeps memory: C**, chosen by Cal on 4
  December 2026: "memory stop is actually really useful". Use a stop that
  keeps memory on each provider that can keep memory. Rejected: A, the cold
  stop on every provider. B, the memory stop on Instabox only. Boat has no
  stop that keeps memory: a Boat resume within 10 minutes only sometimes
  gets the same machine back. So C covers E2B and Instabox. Decisions 6 and
  7 hold the questions that C opens.
- **Instabox decision 4, room for files: B**, chosen by Cal on 4 December
  2026. Grow the `/data` disk of each Instabox machine to about 55 GiB.
  Instabox bills `/data` beyond the plan's pooled disk at $0.08 a
  GiB-month, also while a machine is stopped. Rejected: A, the 20 GiB
  default. C, a vendor template with a large system disk. Decision 2 can
  open a new option. See decision 4b.
- **Instabox decision 5, the Instabox plan: B, Builder**, recorded on 4
  December 2026. Cal's account is already on Builder: $100 a month, 1,000
  machines, 200 running, 1 TiB pooled disk. Rejected: Pro, Team, and
  Enterprise.

### Open

The decisions below wait for Cal. The reply of 7 December 2026 gave each
one in full, in the layout of the `decisions-and-findings` skill. A short
form is here. The options check of 7 December 2026 added options and
changed two recommendations. Its report is at
`.context/instabox-sandbox-provider/options-check.md`.

- **Instabox decision 8, the Instabox account space.** High. Cal's key
  belongs to his personal Instabox org, `calum@firna.ai`, on Builder. The
  Instabox GitHub App runs Cal's CI jobs there. Any workflow in a linked
  repository can name a snapshot that was saved from a `ci` machine, and
  an org image holds the repository copies of a customer org. The CI jobs
  also share the limits of the account. Options:
  - **A.** Keep the personal org for the live check and test orgs with
    test repositories only. Require B or C before the first real org.
    Effort: Small.
  - **B.** Move Cal's CI to a new Instabox workspace, and keep the
    personal org on Builder for the app only. Effort: Small.
  - **C.** Buy a new Instabox workspace for the app only, with no GitHub
    App. A new workspace can be only Pro or Team, so C reopens decision 5.
    Effort: Small.
  - Recommendation: B. It keeps Builder for the app and ends the CI link
    before the first snapshot exists.
- **Instabox decision 2, the base image on Instabox.** High. Cal asked on 4
  December 2026: "can we not make our own template". Instabox has no route
  that uploads a root file system. A saved snapshot is the template of our
  own. A paid plan can create the `ci` template, Ubuntu 24.04 with an 80
  GiB system disk, through the API. A snapshot keeps the system disk.
  Options:
  - **A.** Ask Instabox staff to build a template from the app's public
    Ubuntu image. The vendor wait has no bound. Effort: Medium.
  - **B.** Our own template with `snapshot import` of the app's image. The
    machine keeps Debian 13 under Ubuntu files. Effort: Medium.
  - **C.** Our own template from `ci`. It keeps GitHub's extra software,
    such as Ruby, PHP, .NET, the Android SDK, and browsers. That breaks
    the rule of the same software on each provider. Effort: Medium.
  - **D.** Accept Debian 13 on Instabox, and change the base image rule.
    Effort: Large.
  - **E.** C with a step that removes the extra software and checks the
    result against a saved list. The list drifts each month. Effort:
    Large.
  - **F.** C now, for the live check and test orgs only. Ask Instabox for
    A at once. Choose A, or E when Instabox refuses, before the weight of
    `instabox` rises above 0%. Effort: Medium.
  - Recommendation: F, changed from C by the options check. Test orgs get
    a real Ubuntu now, and real orgs keep the same-software rule.
- **Instabox decision 6, which stops keep memory.** Medium. No stop exists
  for a repository change, so the earlier option C is gone. Options:
  - **A.** Only the idle stop and the provider backstop keep memory.
    Archive, a suspension, and an org deletion stop cold. A sandbox that
    already holds memory boots cold at its next resume after an Archive, a
    suspension, or a token revocation. Effort: Medium.
  - **B.** Every stop keeps memory. Archive and abuse stops then leave
    programs in place. Effort: Medium.
  - **D.** A stop keeps memory unless it revokes the workspace token. An
    org deletion then keeps memory, and an org Restore brings the programs
    back. Effort: Medium.
  - Recommendation: A. It keeps the Archive and abuse rules true, and an
    admin who deletes an org expects its programs to end.
- **Instabox decision 7, what a resume that keeps memory applies.**
  Medium. A plain stop and resume keeps the workspace token. The settings
  that apply only at a start are the org env vars and their secret marks,
  the skills repository, trust, and rules file, the branches, the
  repository folder, and the startup script. A Restart of the app's
  software ends the programs that agents start outside services. Options:
  - **A.** Restart the app's software at each memory resume. It ends the
    agents' dev servers each time, and surviving programs show old secret
    values without the filter. Effort: Medium.
  - **B.** A, and boot cold when the org env vars changed. Effort: Medium.
  - **C.** Boot cold when any start setting changed. Effort: Medium.
  - **D.** Write the env file at each memory resume. Boot cold when the
    env vars or their marks changed. Restart the app's software only when
    a value that it reads changed. Otherwise restart nothing. Effort:
    Medium.
  - **E.** D, but the runner reads its settings again in place. Effort:
    Large.
  - **F.** D, plus a cold boot when the last one is more than 7 days old,
    so that guest kernel fixes arrive. Effort: Medium.
  - Recommendation: D, changed from B by the options check. It keeps the
    env var rule and the secret filter true, and it ends agent programs
    only when it must.
- **Instabox decision 9, the startup script at a memory resume.** Medium.
  The startup script runs at each start and each resume. After a memory
  resume, the programs that it started still run. Options:
  - **A.** Run it at every resume. Each script must allow a second run.
    Effort: Small.
  - **B.** Skip it at a memory resume. A changed script waits for the next
    cold start. Effort: Small.
  - **C.** Skip it at a memory resume unless the script changed. A changed
    script makes that resume boot cold. Effort: Medium.
  - **D.** Run it at every resume, with a variable that says whether
    memory was kept. Effort: Small.
  - Recommendation: C. Programs do not start twice, and a changed script
    still applies at the next resume, as the guide says.
- **Instabox decision 10, a fresh computer on request.** Medium. Today
  each stop clears stuck programs and a full `/tmp`. With memory stops,
  only Archive, Restore, and Resume give a cold boot, and only owners and
  admins can archive. Options:
  - **A.** Change nothing. Effort: Small.
  - **B.** Add "Restart the computer" to the workspace header menu, as a
    cold stop and start. Effort: Medium.
  - **C.** Offer a fresh start beside Resume in the stopped bar. Effort:
    Medium.
  - **D.** Rely on the weekly cold boot of decision 7 F. Effort: Small.
  - Recommendation: B. It gives every member a fresh computer at once,
    and it reuses the cold path of decision 6 A.
- **Instabox decision 4b, room for files with a `ci` template.** Low.
  Changed by decision 2. The `ci` system disk is 80 GiB, and Instabox does
  not bill a system disk. Each machine still gets a 20 GiB `/data`. Only
  Instabox admins can grow a system disk. Options:
  - **A.** Keep decision 4 B: grow `/data` to about 55 GiB. Effort: Small.
  - **B.** Keep home on the free system disk, and leave `/data` at 20 GiB.
    Effort: Small.
  - **C.** B, with Docker's data and the temp folder on `/data`. Effort:
    Medium.
  - Recommendation: B, when the live check shows an 80 GiB system disk,
    home on `/`, about 50 GB free after the install steps, and a working
    machine with a full `/`. Otherwise A.

## Design calls

Each call is mine, made on 4 December 2026, and revised on 7 December
2026 after the options check. None changes a requirement.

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
15. Keep the app's alarm as the stop. Hold an Instabox activity lease while
    a turn runs, or turn the idle pause off, so that no pause lands in a
    turn. A backstop pause keeps memory, and a resume treats it as a memory
    stop. Treat `runtime.processesPreserved: false` as a cold resume.
16. Reject `desktop` and `fork` with the safe typed error, as E2B does.
17. Give Instabox no disk line and no restart near day 14.
18. Add the Instabox error codes to the provider codes that logs allow.
19. A memory stop on E2B uses `memory: true`. Builds and image saves keep
    `memory: false`.
20. The saved memory of a stopped workspace never starts another sandbox.
    It is not a saved snapshot.
21. The E2B backstop keeps memory too, so that it acts as the idle stop
    does. Check the cost and the retention of an E2B memory pause first.

## Blockers outside the repository

- Decision 8: an Instabox account space that holds only the app's
  machines and snapshots.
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

- [ ] Add mockup states of the services panel after a resume that kept
      memory, and after a cold resume.
- [ ] Add mockup states of the start steps and the stopped bar for a
      memory resume.
- [ ] Add the mockup of decision 10, when Cal chooses B or C.
- [ ] Run `npm run mockups:check`. Smoke-test the changed pages.
- [ ] Update the design and the TODOs of this plan for each problem that
      the mockups show.

## Milestone 2: Documentation and protocol

Depends on: 1

- [ ] Update `docs/protocol/workspaces-and-sandboxes.md` with three
      providers and instabox decision 1.
- [ ] Update `docs/protocol/stop-and-resume.md` and
      `docs/protocol/services.md` with the memory stop, from decisions 3,
      6, and 7.
- [ ] Update `docs/protocol/isolation.md` with the app's Instabox key and
      the rule for saved memory.
- [ ] Update `docs/protocol/org-image.md`, `docs/protocol/software-image.md`,
      and `docs/protocol/disk-line.md` with the Instabox template and disk.
- [ ] Update `docs/protocol/port-previews.md` with the Instabox port
      credential.
- [ ] Update `worker/sandbox/README.md`, `docs/deployment.md`, and
      `docs/sandbox-provider-accounts.md`.
- [ ] Update `docs/protocol/workspace-life.md` and
      `docs/protocol/workspaces-and-sandboxes.md` with decisions 9 and 10.
- [ ] Read both legal pages and each public guide in full. Update each
      sentence that restates a changed fact. Known sentences: the services
      paragraph of `src/marketing/privacy.ts`, and lines in
      `src/marketing/docs/workspaces.md`,
      `src/marketing/docs/terminal-and-previews.md`,
      `src/marketing/docs/security.md`, and
      `src/marketing/docs/cloud-computer.md`. Set the Terms date when the
      Terms text changes.
- [ ] Update the services guidance of the runner in
      `crates/cnd-runner/src/engine/instructions.rs`.

## Milestone 3: Shared machine layer

Depends on: 2

Move the provider-neutral parts of `worker/sandbox/e2b/` into
`worker/sandbox/machine/`. The E2B adapter keeps its behaviour.

- [ ] Move the detached command supervisor and its offset reads.
- [ ] Move the env file writer.
- [ ] Move the port relay helper and its ingress file.
- [ ] Move the bounded file reads and identity recovery.
- [ ] Run the provider contract suite and the E2B tests. They pass with
      no changed assertion.

## Milestone 4: Shared image steps

Depends on: 2

- [ ] Move the install steps under `image/e2b/` that are not E2B-specific
      into a shared folder. The E2B template build gives the same image.
- [ ] Run the E2B `--prepare` command and the image typecheck.

## Milestone 5: Instabox adapter

Depends on: 3

- [ ] Add the `instabox` kind to `worker/sandbox/accounts.ts` and
      `worker/sandbox/client.ts`.
- [ ] Add `worker/sandbox/instabox/` with its fixed routes, byte budgets,
      and typed errors, over the shared machine layer.
- [ ] Add a D1 migration for the port tokens and the snapshot map. The
      previous Worker keeps working on its schema.
- [ ] Add a fake Instabox server and a contract driver. Register every
      contract of the provider contract suite.
- [ ] Make the five Boat-only checks name each kind. A new kind then fails
      the type check.
- [ ] Add the `instabox` account to the Providers tab of the operator
      section.

## Milestone 6: Instabox template and live check

Depends on: 4, 5

- [ ] Add the template build of decision 2, and record its snapshot ID.
- [ ] Add a live check under `image/instabox/`. It checks create, stop,
      resume, ports, a WebSocket preview, commands, files, and a heavy
      build. It also checks these facts:
  - [ ] An API create of `ci` outside a CI job, with `deleteAt: null`.
  - [ ] The GitHub runner units and files, and their removal.
  - [ ] The place of home, and the free room on `/` after the install
        steps.
  - [ ] `rootSizeBytes` and `template` of the saved snapshot, and a
        machine from it.
  - [ ] A full `/` and a full `/data`.
  - [ ] The guest clock after a long memory stop.
  - [ ] How long old programs run in a cold boot from memory.
  - [ ] Whether an activity lease wakes a paused machine or counts as a
        start.
- [ ] Run the live check on Cal's Builder account. Save its log under
      `.context/instabox-sandbox-provider/`.

## Milestone 7: The stop that keeps memory

Depends on: 2, 5

- [ ] Add a stop mode to `SandboxProvider`: cold or memory. Boat accepts
      only cold.
- [ ] Use the memory stop for the stops of decision 6 on E2B and Instabox.
- [ ] Store a mark when a sandbox holds memory. Boot cold at the next
      resume after a stop that decision 6 makes cold. On Instabox, that
      needs a resume with memory, then a restart.
- [ ] Apply decisions 7 and 9 at each resume that kept memory.
- [ ] Keep services and their records across a memory stop.
- [ ] Add the fresh computer of decision 10, when Cal chooses it.

## Milestone 8: Services panel

Tags: ui

Depends on: 1, 7

- [ ] Build the services panel states from the mockups.

## Milestone 9: Verification, commit, review, and pull request

Depends on: every other milestone

- [ ] Run the targeted tests, `npm run check`, and the Rust checks.
- [ ] Run the live checks of E2B and Instabox with a memory stop.
- [ ] Commit with Conventional Commits and push the branch.
- [ ] Review the complete local diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request. Its description gives the decisions and the
      design calls of this plan with their dates, a permalink to this plan,
      and the follow-up items that the change adds.

## Post-merge follow-up (non-blocking)

- [ ] Put the `instabox` account in the production `SANDBOX_PROVIDER_ACCOUNTS`
      secret, at 0% weight.
- [ ] Run a test org on `instabox` in production.
- [ ] Raise the weight only after the blockers above clear and the Privacy
      page names the region.
