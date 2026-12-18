# Shared agent runner

Status: Active. On branch `calummoore/switch-shared-rust-agent-runner-firna-ai-o5hj`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

Conductive runs its own agent runner in each cloud computer: the Rust
crate `cnd-runner`, the protocol version 2 messages of
`cnd-runner-interface`, and the Node helper `runner/sdk-helper`. The
public repository `Firna-AI/agent-runner` was made from that code on
27 November 2026, at Conductive commit `e3a55a956`. Mokly runs it with a
Rust backend. Cal asked on 2026-12-17 to "switch to using the shared rust
agent runner (in firna-ai repo) - like we use for mokly". This change
makes `conductive runner` run the shared runner, makes the Worker speak
the shared protocol, and removes the Conductive runner engine and the
Node helper. It does not change what users see. It does not end the v2
route for older runners. That end waits for the follow-up item
[End the runner protocol 2 route](follow-ups/end-the-runner-protocol-2-route.md).

## Decisions

### 1. How Conductive uses the shared runner

Decided 2026-12-18 by Cal: **C**.

- **A.** Use only the shared agent drivers, and keep the Conductive
  engine, protocol version 2, and the Worker as they are.
- **B.** Embed the whole shared runner in the sandbox, with a bridge that
  speaks version 2 to the Worker.
- **C.** The Worker speaks the shared protocol on a new runner route,
  with the receiver rules in TypeScript in the workspace Durable Object.
  The version 2 route stays for older runners. Chosen.
- **D.** As C, with the Rust receiver compiled to WebAssembly after an
  upstream rewrite.
- **E.** As C, with a Rust receiver service in a Cloudflare Container.

Reason: C is the only option that ends with one runner and one protocol
for both products, with no new service or toolchain. The answer replaces
the user's decision of 12 November 2026 that a workspace accepts only
runner protocol version 2. It also approves the removal of
`runner/sdk-helper` and of the engine of `cnd-runner` from `origin/main`.
Left out: change nothing, adopt the shared runner without the Conductive
features, an upstream version 2 profile, and a Worker rewrite in Rust.
The brainstorm notes are in `.context/shared-agent-runner/brainstorm.md`.

### 2. How production cloud computers move

Decided 2026-12-18 by Cal: **A**.

- **A.** One release for every workspace. A rollback is a newer release
  of the old code. Chosen.
- **B.** One `conductive` build with both runners, and a runner choice
  for each workspace in the Worker.
- **C.** Only cloud computers from org images built after a set date run
  the new runner.

Reason: Cal's choice. A has the smallest effort. Each cloud computer
takes the new release at its next update check or start, after
`deploy.yml` has deployed the Worker that serves the new route.

## Design calls

Each call is mine, made on 2026-12-18 from a requirement in force.

1. Keep the Worker model gateway, the encrypted logins in D1, and the
   HMAC turn tokens. Send `gatewayUrl` in each turn. Set no shared turn
   revoker. Reason: the shared runner needs only the paths
   `/v1/model/claude` and `/v1/model/codex` and an opaque token, which the
   Worker already serves.
2. Keep `cnd-credential` for Git and the GitHub CLI. Set no shared
   `gitCredentialUrl`. Reason: the shared helper gives no token outside a
   turn, and `gh` must work outside turns.
3. Keep Conductive's secret flow through the Worker routes. Turn off the
   runner's own `run_with_secrets` tool. Reason: shared secret runs send
   values over the runner socket, against
   [Secret requests](../docs/protocol/secret-requests.md), and they need
   cgroup v2 delegation that the sandboxes may lack.
4. Keep Conductive's updater, and turn the shared updater off, as Mokly
   does. Reason: older runners can reach the new runner only through it.
5. Replace the `sdk-helper` release part with a part that holds the
   `claude` and `codex` programs. Reason: the shared drivers start the
   programs directly.
6. Fix the High delivery follow-ups of the shared runner before the
   switch. Reason: decision 2 moves every workspace at once, and the
   review focus forbids lost or repeated events and turns with no end.
7. Close each product-neutral gap upstream, and keep Conductive-only
   parts in Conductive crates. Reason: Mokly can use the neutral parts,
   and the shared repository keeps product names out.
8. Keep the HTML file server, the preview relay, and the services manager
   as Conductive parts beside the shared runtime. Reason: they need the
   repository folder, not the turns.
9. Pass `conductive mcp` with the turn context in the MCP servers of each
   turn. Reason: the shared turn takes environment values for each stdio
   server.
10. Build the agent instructions in the Worker. Reason: the shared runner
    takes them from its backend.
    Replaced on 2026-12-18 by the call below, because Milestone 1 found
    that [How each agent gets them](../docs/protocol/agent-instructions-delivery.md#how-each-agent-gets-them)
    requires the runner in the sandbox to build them.
    New call, mine, 2026-12-18: `conductive runner` builds the agent
    instructions in the sandbox with the existing builder, and adds them
    to the first turn of each thread before the shared runtime takes the
    turn. The shared runtime saves the instructions of each thread at its
    first turn. Reason: the protocol doc and what users see stay the same,
    and the builder keeps the sandbox facts that only the sandbox knows,
    such as the disk hold and the repository folders.
11. Fold the subagent child threads into the progress line of the parent
    call, at most one stored change in 10 seconds. Reason: the user's
    decision of 8 December 2026 on the subagent progress line.
12. Drop `stats.updated` in the Worker and store nothing. Reason: no
    Conductive feature shows machine stats, so the Privacy page keeps its
    facts.
13. The new runner connects on the new route `/v1/agent-runner`, and it
    never sends a hello that names a workspace on `/v1/runner`. Reason:
    the current Worker fails every waiting turn of a workspace for a
    hello of an unknown version on `/v1/runner`. The previous Worker
    answers the new route with 404, so the runner waits and tries again.
14. Pin the shared crates by git revision, as Mokly does, and check the
    doc links at each pin move. Reason: Mokly's pin moves left stale
    links more than once.
15. Generate the TypeScript of the shared messages with a `ts-rs` export
    of `runner-protocol` into `src/shared/generated/agent-runner/`.
    Reason: Rust then still owns the runner messages.
16. Write the TypeScript receiver behind a storage interface. Reason: it
    keeps the receiver rules apart from the chat store, and it can move
    upstream later.
17. Keep the Device types and the version 2 messages of
    `cnd-runner-interface`. Reason: older Mac apps import the Device
    types, and the version 2 route stays for older runners.
18. Port each runner feature that merges into `main` before the switch,
    such as the work of `plans/skills-rules-file.md`,
    `plans/capability-prompts.md`, and `plans/skill-list.md`. Reason:
    the switch must not drop functionality on `origin/main`.
19. The version pin of a workspace applies only to the version 2 route.
    The route `/v1/agent-runner` compares no version with the pin.
    Reason: the shared protocol numbers its versions apart from version
    2, so its version 1 sits below each pin of 2. A pin across both
    routes would also refuse the runner of a rollback release under
    decision 2 in each workspace whose org image holds the shared runner.
    Added in Milestone 1.

Contract owners:

- [Agent runner](../docs/protocol/agent-runner.md) and
  [Runner versions](../docs/protocol/version-pins.md#runner-versions).
- [Model gateway](../docs/protocol/model-gateway.md).
- The [runner README](../runner/README.md) and its guides.
- The shared runner docs of `Firna-AI/agent-runner`, for the shared
  protocol.

Replaced ways:

- The Conductive runner engine in `crates/cnd-runner` and the Node helper
  `runner/sdk-helper` → the shared runner crates inside
  `conductive runner`. Consumers: `crates/cnd-cli`, `crates/cnd-release`,
  `image/release/`, `.github/workflows/deploy.yml`, `.github/workflows/ci.yml`,
  `.github/workflows/mutation.yml`, `package.json` scripts of the gate,
  `knip.jsonc`, `runner/README.md` and the runner guides, and
  `THIRD_PARTY_NOTICES.md`. Moved in Milestone 10. Deleted in Milestone 12.
- Runner protocol version 2 on `/v1/runner` → the shared protocol on
  `/v1/agent-runner`. Consumers: the Worker runner modules under
  `worker/chat/`, `worker/services/`, and `worker/lifecycle/`, and the
  deployed runners in the cloud computers. The Worker moves in Milestones
  8, 9, and 11. The deployed runners are outside the repository, so the
  version 2 route stays as decision 1 says, until the follow-up item
  [End the runner protocol 2 route](follow-ups/end-the-runner-protocol-2-route.md)
  is decided.

## Milestone 1: Documentation and protocol

Depends on: none

The protocol docs, the architecture doc, the runner guides, and the
repository rules state the shared runner, the new route, and the
decisions of this plan. Each doc that runs ahead of the code gets a
status line that links this plan.

- [x] Update `docs/protocol/version-pins.md#runner-versions` for decision 1:
      the version 2 route and the shared protocol route.
- [x] Update `docs/protocol/agent-runner.md`: the new route, the shared
      protocol, the runner parts, and what stays Conductive's own.
- [x] Update `docs/protocol/model-gateway.md` for the gateway address of
      each turn.
- [x] Update `docs/architecture.md`, `runner/README.md`, and each runner
      guide that the switch changes.
- [x] Update the `CLAUDE.md` rule on the runner messages for design call
      15 and 17.
- [x] Read the Terms page, the Privacy page, and each public guide in
      full. Update each sentence that restates a changed fact.
- [x] Add the follow-up item `plans/follow-ups/end-the-runner-protocol-2-route.md`.

The report of the fresh check of the follow-up items is in
`.context/shared-agent-runner/m1-followup-check.md`. Milestone 1 fixed
each problem of that report in the items.

## Milestone 2: Upstream delivery fixes

Depends on: none

In `Firna-AI/agent-runner`. Fix the High follow-ups of the shared runner
on lost messages, turns with no end at shutdown, refused turn ends,
oversized subagent starts, and a Stop that waits on the store. One pull
request into its `main`. Mokly keeps working.

- [ ] Fix the High delivery follow-ups of `plans/follow-ups/` upstream.

## Milestone 3: Upstream turn context and agent programs

Depends on: none

In `Firna-AI/agent-runner`. One pull request into its `main`.

- [ ] Per-turn environment values for the agent process.
- [ ] A setting that leaves out the runner's own secret tool.
- [ ] A `ts-rs` export of `runner-protocol` behind a cargo feature.
- [ ] The documented version range of the agent programs, with Claude
      Code 2.1.339 and Codex 0.177.3 or newer.

## Milestone 4: Upstream subagents and background work

Depends on: none

In `Firna-AI/agent-runner`. One pull request into its `main`.

- [ ] The parent call ID on `thread.started`, and subagent progress
      events.
- [ ] Background work parity: the grace time and the notes.

## Milestone 5: Upstream roots, resume, attachments, and disk

Depends on: none

In `Firna-AI/agent-runner`. One pull request into its `main`.

- [ ] A change of roots at runtime after the turns end, with a new hello.
- [ ] Settings read again at a memory resume.
- [ ] Attachments by path in the context folder.
- [ ] A disk reserve for state saves when the disk is full.

## Milestone 6: Upstream reports, skills, and extensions

Depends on: none

In `Firna-AI/agent-runner`. One pull request into its `main`.

- [ ] Changes deltas in the file reports.
- [ ] Org skills: the rules file, the whole-session shell limit, and the
      Codex skill roots.
- [ ] Extension replies outside the outbox, for the private services
      transport.

## Milestone 7: Shared types in Conductive

Depends on: 3

- [ ] Pin the shared crates by git revision in `Cargo.toml`.
- [ ] Generate the TypeScript of the shared messages into
      `src/shared/generated/agent-runner/`, and run the generator in the
      `Rust gate`.
- [ ] Add the command of that generator to `CLAUDE.md`, sections
      Commands and CI.
- [ ] Move each link to `Firna-AI/agent-runner` in `docs/` to the pinned
      commit, as design call 14 says. Milestone 1 pinned them to
      `28ad3d809769ef96014f0bc1c6177854af1fd808`.

## Milestone 8: Worker receiver on the new route

Depends on: 1, 7

- [ ] Serve `/v1/agent-runner` in the workspace Durable Object with the
      workspace token.
- [ ] Implement the shared receiver rules behind a storage interface:
      the handshake, confirms, deduplication, a gap that closes the
      connection, the command budget, Stop admission, and stream rotation.
- [ ] Conformance tests against recorded messages of the pinned shared
      runner.
- [ ] Treat a runner on either route in the same way for each rule of
      its presence: Starting, the automatic restart, Archive, the warnings
      of the Worker, and the check of the login kinds of the runner.

## Milestone 9: Worker turns, events, and commands

Depends on: 8

- [ ] Map the shared events into the chat store, with the same chat
      output as version 2.
- [ ] Send turns, messages, interrupts, Stops, settings, file reads,
      report requests, skill reads, and notes as shared commands.
- [ ] Send `gatewayUrl` and `conductive mcp` with the turn context in
      each turn.
- [ ] Fold child threads into the subagent progress line, and drop
      `stats.updated`.

## Milestone 10: The shared runtime in `conductive runner`

Depends on: 2, 3, 4, 5, 6, 7

- [ ] Run the shared runtime in `conductive runner` with a WebSocket
      connector to `/v1/agent-runner`, with the shared updater off.
      `image/runner-start.sh` sets `CONDUCTIVE_RUNNER_URL` from
      `@RUNNER_PATH@`, and older sandboxes keep `/v1/runner` in it, so
      the connector must not take its route from that value alone.
- [ ] Keep the file server, `repository.move`, the disk hold, and the
      memory resume on the shared runtime.
- [ ] Build the agent instructions in `conductive runner` and add them
      to the first turn of each thread, as design call 10 says.
- [ ] Port each runner feature that merged into `main` after
      `e3a55a956`, as design call 18 says.

## Milestone 11: Services on the new connection

Depends on: 6, 9, 10

- [ ] Carry the services transport on the shared connection.

## Milestone 12: Release parts and removal of the old runner

Depends on: 10, 11

- [ ] Replace the `sdk-helper` release part with the agent programs part.
- [ ] Delete `runner/sdk-helper` and the engine of `crates/cnd-runner`,
      and move each consumer of the replaced ways.
- [ ] Update the gate, CI, the mutation report, and the notices.
- [ ] Update `CLAUDE.md`, sections Commands and CI, where they name the
      runner tests of the gate and `runner/sdk-helper` in StrykerJS.
- [ ] Search `docs/`, each `README.md`, and `src/marketing/docs/` for the
      Agent SDK, the SDK helper, and the Node helper. Update each
      sentence that still names them.

## Milestone 13: Pre-merge smoke test

Depends on: 12

- [ ] Run Claude and Codex turns through the local Worker and a local
      `conductive runner`, with a dropped connection, a Stop, a subagent,
      a file read, and a service.
- [ ] Check that an older runner of protocol version 2 still runs a turn
      against the new Worker.

## Milestone 14: Verification, commit, review, and pull request

Depends on: every other milestone

- [ ] Run the targeted tests, the complete gate, and the Rust checks
      named in `CLAUDE.md`.
- [ ] Commit with Conventional Commits and push the branch.
- [ ] Review the complete local diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request as the `finish-work` skill says. Its
      description into `main` starts with the `Needs an answer before
      merge` section. It also gives the decisions and the design calls of
      this plan with their dates, a permalink to this plan, the breaking
      changes, and the follow-up items that the change adds.

## Post-merge follow-up (non-blocking)

- [ ] Watch the first production turns on the new runner after the
      release, and roll back with a newer release of the old code on a
      delivery defect.
