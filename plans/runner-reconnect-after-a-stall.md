# Runner reconnect after a stalled connection

Status: Active. On branch `calummoore/runner-reconnect-after-a-stalled-morv`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

On 30 November 2026 the runner of workspace #443, in another org, went
missing for 21 hours. At 16:28:33 UTC it installed release 0.0.1395 at
idle and ran it in the same process. The new release logged a few skill
warnings at 16:28:35 and then nothing. The Worker never saw it connect.
Its CPU use stayed near zero, so it waited on something. A manual restart
fixed it. At the first start of that sandbox, the first connect took
105 seconds, and the welcome came 6 minutes after the connect, on a
socket that had already died. The network of the sandbox was slow during
a Boat snapshot.

The cause is in the runner. `WebSocketConnector::connect` in
`crates/cnd-runner/src/socket.rs` calls `tokio_tungstenite::connect_async`
with no time limit. `RunnerCore::run` in `crates/cnd-runner/src/runtime.rs`
races the connect only against shutdown. An open socket has no limit on
silence, and the runner sends no Pings. So a stalled TCP connect, TLS
handshake, or HTTP upgrade, or a dead socket that never closes, holds the
runner forever.

The change adds time limits on the connect and on the first welcome, and
a heartbeat. It changes only the runner crates and their tests. It does
not change the Worker, the runner messages, or the automatic restart of
the Worker.

Contract owners:

- [Agent runner](../docs/protocol/agent-runner.md#the-agent-runner).
- [Installs at idle](../docs/protocol/sandbox-software.md#installs-at-idle).
- [Automatic restart](../docs/protocol/restart-the-software.md#automatic-restart).
  A sibling workspace changes this doc. This change does not touch it.
- The [runner crate README](../crates/cnd-runner/README.md).

## Decisions

### Decision 1: the runner limits its waits and checks a quiet connection

Cal chose B on 1 December 2026.

- **Root question:** How does the runner get back online when its
  connection to the Worker stalls?
- **Options:**
  - **A.** Add a time limit on the connect and on the first welcome.
  - **B.** Do A. Also add a heartbeat: the runner closes the socket and
    connects again when it receives nothing for a set time.
  - **C.** Add a systemd watchdog that restarts the runner service when
    the runner stops its watchdog reports.
  - **D.** Do B, and let the kernel also end a dead socket with
    `TCP_USER_TIMEOUT`. The options check of 1 December 2026 added D as a
    variant inside B. The design applies it inside B, as an agent's call.
- **Left out:**
  - A check in the Durable Object. The Worker cannot see a connect that
    never reaches it, and the task allows only runner changes.
  - A reconnect when the runner detects a provider snapshot. It covers one
    cause only, and
    [Automatic restart](../docs/protocol/restart-the-software.md#automatic-restart)
    rejects a fix for one cause for the same reason.
- **Reason:** The task message records the choice and not its reason.
  The agent's summary: A misses an open socket that dies with no close. C
  finds it only through such a heartbeat, and a watchdog restart stops
  each running turn and each process that an agent started, as the
  restart rules of [Updates](../docs/protocol/sandbox-software.md#updates)
  say.

### Decision 2: the protocol docs state the connection health rules

Open. It waits for the user. The options check of 1 December 2026 added D
and E, and changed the recommendation from B to D. Its report is in
`.context/runner-reconnect-after-a-stall/options-check.md`.

- **Severity:** Low. **Effort:** Medium.
- **Source:** Implementation.
- **Category:** Docs or spec.
- **Location:** `docs/protocol/agent-runner.md`, section "The agent
  runner".
- **Background:** The protocol docs hold the requirements of the runner
  connection. This change adds the time limits and the heartbeat of
  Decision 1. The task allows changes only to docs that the change makes
  wrong. No protocol doc states a connect timing that the change makes
  wrong, so the plan changes none. `agent-runner.md` has 272 lines. The
  `documentation` skill sets a target of about 250 lines, and it splits a
  touched doc above the target in the same change.
- **Problem:** No protocol doc states the new behaviour at the runner
  boundary. A later change of the transport, such as a relay that does
  not answer Pings, cannot see that the runner needs a Pong.
- **Impact if no action:** Only this plan, the pull request description,
  and the crate README record the limits. A later change can break the
  heartbeat with no protocol rule to warn it. Without a Pong, each idle
  connection closes about every 90 seconds and runs a full file scan
  again, and no install at idle can start.
- **Root question:** Where do the new requirements of the runner
  connection live, so that a later change to either side keeps them?
- **Options:**
  - **A.** Keep the protocol docs as they are. The crate README states the
    time limits. Effort: Small.
  - **B.** Add the rules and Decision 1 to "The agent runner" in
    `agent-runner.md`, in this pull request: the time limits, the Ping
    interval, and that the Worker side answers each Ping. Split the doc,
    because it is above its length target. Then read both legal pages and
    the public guides, as `AGENTS.md` says. Effort: Medium.
  - **C.** Do B in a later pull request, from a follow-up item. Effort:
    Medium.
  - **D.** Move the connection rules of "The agent runner" to a new
    linked page, such as `docs/protocol/runner-connection.md`: the start,
    the socket, the version, the hello fields, and the new rules with
    Decision 1. Keep a short linked section in `agent-runner.md`, list the
    page in `docs/architecture/protocol-docs-chat.md`, and point the links
    that cite a hello or version fact to the new page. Then read both
    legal pages and the public guides. Effort: Medium.
- **Left out:**
  - E, a Worker test that sends a Ping in the local Cloudflare runtime and
    expects a Pong. The Pong comes from the Cloudflare runtime, so the
    check is a one-time proof of a third-party behaviour under the
    `testing` skill. The task also allows no Worker change.
  - Change nothing and keep no record. It fails the goal, because no
    doc then states that the runner needs a Pong.
- **Wider fix:** None. The `documentation` skill already says that a
  behaviour change updates its protocol doc.
- **Previous examples:** `docs/protocol/terminal-shell.md` holds the
  reconnect rule of a terminal connection, with Cal's choice of 17
  November 2026. The heartbeat of the Mac app, `DEVICE_HEARTBEAT_MS` and
  `DEVICE_LEASE_MS` in `src/shared/device.ts`, is in no protocol doc.
- **Recommendation:** D, in place of B. All connection rules of the
  runner, old and new, then live on one page under the length target.
- **Action:** ask the user, because the task message allows changes only
  to docs that the change makes wrong, and the user reviews each new
  requirement.

## Design

Design calls of the agent, 1 December 2026. The options check of the same
day questioned the first time limits. The calls below hold its answers.

- **The heartbeat uses WebSocket protocol Pings.** The runner sends a
  Ping control frame. The Cloudflare runtime answers each Ping on a
  hibernatable Durable Object socket with a Pong. It does not wake the
  object, and it does not call `webSocketMessage`. Source: the
  Cloudflare page "Use WebSockets", section "Automatic ping/pong
  handling", in `cloudflare/cloudflare-docs` at commit `1ed633c3`, file
  `src/content/docs/durable-objects/best-practices/websockets.mdx`. The
  options check confirmed the source and found no Worker code that reads
  control frames. My call. Reason: the change then needs no Worker change
  and no new runner message. The previous Worker keeps working, and an
  older runner sends no Pings. `setWebSocketAutoResponse` with a JSON ping
  was the other way. It needs a Worker change, and the previous Worker
  reads such a message as an unknown runner message.
- **Every received frame counts.** A message, a Pong, and a Ping each
  show that the connection works. The socket reports a Ping or a Pong as
  a heartbeat frame. The link turns it into `LinkUpdate::Progress`. So
  each result of a link step counts as a received frame. My call.
- **The time limits.** My calls. Each value is a default method of
  `Clock`, so the tests can pause or replace it.
  - **Connect: 30 seconds at first.** The limit covers the TCP connect,
    TLS, the WebSocket upgrade, and the hello. After the limit the runner
    closes what the attempt left and tries again after 1 second, as after
    a failed connect.
  - **First welcome: 60 seconds at first, from the hello to the welcome
    frame.** The limit ends when the welcome frame arrives. The resend of
    the unconfirmed events after the welcome does not count. The options
    check found that a first version counted the resend.
  - **The two limits grow after a stall.** Each attempt that ends at the
    connect limit or at the welcome limit doubles both limits for the next
    attempt, up to 4 minutes each. A welcome resets them. A connect that
    fails at once changes nothing. Reason: a fixed limit can cut a slow but
    working connect on each try. The Worker answers the upgrade only after
    a D1 token check and after the open of the connection in the serial
    chat queue of the Durable Object, which can wait behind the messages of
    the previous connection. The "105 seconds" of the incident comes from
    the startup log, which measures from the process start, so it does not
    show the time of one attempt. The connection backoff of gRPC uses the
    same idea: the time limit of an attempt grows with its backoff.
  - **Ping: every 30 seconds, from the connect.** **Silence: 90 seconds.**
    The runner closes a connection that receives no frame for 90 seconds,
    and it connects again. A working idle connection gets a Pong at least
    every 30 seconds, so three missed answers ride out a short stall.
  - **The silence limit waits for a send.** When the limit ends while a
    socket send or a Ping of the connection waits, the limit starts again.
    Reason: a Ping waits behind a large send on the same send lock, and the
    resend after a welcome reads no frame until it ends. So on a slow link
    no Pong can arrive while a large event goes out. The options check
    found that a first version closed such a connection on each try, so a
    large event below about 11 KB per second never got through.
  - **The silence limit waits for local work.** When the limit ends while
    the link works on a frame that it received, or while the loop checks a
    repository move, the limit starts again. The Pings go on. My call, from
    review finding 4 of round 2, 1 December 2026. Reason: the runner reads
    no frame during such work, so a Pong waits unread, and a slow save
    must not close a working connection. A separate reader for each
    connection was the wider fix. It rebuilds the receive path, so it goes
    to the follow-up item `plans/follow-ups/runner-socket-reads-during-local-work.md`.
  - **The kernel ends a dead send: 90 seconds.** The runner sets the Linux
    socket option `TCP_USER_TIMEOUT` to 90 seconds. The kernel then ends
    the connection when sent data stays unacknowledged for 90 seconds, and
    the waiting send fails. Reason: the silence limit waits for a send, so
    a send that a dead socket holds needs another end. Without the option,
    the kernel gives up after about 15 minutes. A slow link that still
    acknowledges data is never cut. The value is a socket option, not a
    wait of the runner, so it is a constant of the socket and not of
    `Clock`.
  - **Close: 5 seconds.** A dead connection with a full send buffer
    cannot send its close frame. After 5 seconds the link drops the
    socket.
  - The options check asked for a user decision on the long sends and on
    the connect limit. My call: the rules above meet each constraint of
    the task. A working connection, also a slow one, is never cut, and a
    dead one ends in about 90 seconds. So no option with a real trade-off
    remains.
- **Socket work ends with its connection.** When the link ends a
  connection, each send, Ping, and receive of that connection ends too.
  The saved events stay in the outbox and go again after the next
  welcome. My call. Reason: a send that a dead socket holds also holds the
  send lock of the socket. Without this rule, the close and each later
  event wait for that send until the kernel gives up.
- **A Ping never blocks the connection loop.** Each Ping runs on its own
  task, and the loop aborts it when the connection ends. My call.
- **The connection loop never waits for a link lock in an arm body.** The
  checks "is the welcome accepted" and "does a send wait" read atomics.
  My call, after the orchestrator's check of the first version found a
  rare deadlock. Reason: a Tokio mutex hands the lock to the oldest
  waiter, also when its task does not poll it. The loop keeps its step
  future, and in the first version its Ping future, across `select!`
  iterations. An arm body that waited for the same lock then waited
  forever, and the parked future was never polled. This is the
  "futurelock" pattern of Oxide RFD 609.
- **A state save that started finishes before the next save starts.** The
  disk writer takes a lock and runs the file work on its own task, which
  keeps the lock until the work ends, also when its caller stops waiting.
  The welcome flag is set when the welcome frame arrives, before its save.
  My call, from review finding 1 of round 1, 1 December 2026. Reason: a
  time limit can drop a link step during its confirmation save. Tokio
  goes on with the file work, so a later save could open the same `.next`
  file or see an earlier rename publish a partial file. A corrupt state
  file stops the next start. The lock at the disk covers every caller,
  also Stop and the exits that `origin/main` already had.
- **A long turn keeps its connection.** The Pongs and the confirmations go
  on during a turn, and a send that waits holds the silence limit. A
  reconnect also stops no turn.
- **The idle install.** A heartbeat frame does not reset the idle
  interval, because only a command resets it. So the heartbeat does not
  hold back an [install at idle](../docs/protocol/sandbox-software.md#installs-at-idle).
- **Compatibility.** No runner message or hello field changes. The
  previous Worker and older runners keep working. Older copies of the Mac
  app do not take part in the runner connection.
- **Docs.** No protocol doc, architecture doc, legal page, or public
  guide states a connect timing that this change makes wrong. The
  sentence "the runner tries to connect again every second" of
  [Automatic restart](../docs/protocol/restart-the-software.md#automatic-restart)
  stays true, and so does "the runner connects again in 1 second" of
  [Runner configuration](../runner/configuration.md). The follow-up item
  `plans/follow-ups/runner-liveness-after-provider-stop.md` says that
  neither side checks the connection. This change makes that sentence
  wrong, so it changes it. Decision 2 asks whether the protocol docs get
  the new rules.

## Milestone 1: Documentation

Depends on: none

The change makes no doc wrong, so no protocol doc changes before the
code. Decision 2 can add the rules to the protocol docs.

- [x] Read both legal pages and each public guide in
      `src/marketing/docs/` in full. Confirm that no sentence restates a
      runner connection fact that this change makes wrong. Evidence:
      `.context/runner-reconnect-after-a-stall/docs-read.md`.
- [x] Correct the sentence "Neither side checks that the connection is
      still alive." in
      `plans/follow-ups/runner-liveness-after-provider-stop.md`, because
      the runner now checks its side.

## Milestone 2: Connect and welcome time limits

Depends on: none

- [x] Add the default methods `connect_limit` and `welcome_limit` to
      `Clock` in `crates/cnd-runner/src/clock.rs`. Each takes the count of
      stalled attempts: 30 and 60 seconds at first, doubled after each
      stall, up to 4 minutes each.
- [x] End a connect attempt at the connect limit in `RunnerCore::run`.
      Log a warning, close what the attempt left, count a stall, and retry
      after the reconnect delay.
- [x] Close a connection whose welcome frame does not arrive within the
      welcome limit, in `crates/cnd-runner/src/runtime/connection.rs`. The
      resend after the welcome does not count. Log a warning, count a
      stall, and connect again. A welcome resets the count.
- [x] Test a connect that never completes, then a slower connect that the
      doubled limit keeps, then a later stall after a welcome that gets
      the first limit again. Test a welcome that never arrives, then a
      later welcome that the doubled limit keeps. Each test shows that the
      runner still waits just before each limit.

## Milestone 3: Heartbeat

Depends on: 2

- [x] Add `Socket::ping`. Let `Socket::receive` report a Ping or a Pong
      as a heartbeat frame. The production socket sends a Ping control
      frame.
- [x] Add `RunnerLink::ping`. `SavedRunnerLink` turns a heartbeat frame
      into `LinkUpdate::Progress`.
- [x] End each send, Ping, and receive of a connection when the link ends
      that connection. Add the default method `close_limit` (5 seconds)
      to `Clock`, and end the socket close at that limit.
- [x] Add the default methods `ping_delay` (30 seconds) and
      `silence_limit` (90 seconds) to `Clock`. Send a Ping at each delay,
      beside the step. Close the connection and connect again when no
      step ends for the silence limit and no socket send or Ping of the
      connection waits. When a send waits, the limit starts again.
- [x] Set the socket option `TCP_USER_TIMEOUT` to 90 seconds on the TCP
      stream of the production socket. Open the stream with the host and
      port rule of `tokio_tungstenite::connect_async`, then run TLS and
      the upgrade on it. Save a one-time proof that the stream gets the
      option under `.context/runner-reconnect-after-a-stall/`.
- [x] Let the test doubles answer each Ping as the Cloudflare runtime
      does: the in-memory endpoint of `tests/support/workspace.rs` and
      the link of `src/_tests_/idle_runtime/support.rs`.
- [x] Test the production socket over an in-memory stream: a Ping goes
      out, and the Pong comes back as a heartbeat frame.
- [x] Test that a connection that answers Pings stays open, and that a
      silent connection closes and the runner connects again.
- [x] Test that a connection stays open while the resend after its
      welcome outlasts the welcome limit and the silence limit.
- [x] Test that the waiting sends of a connection end when the connection
      ends, and that their events go again on the next connection.
- [x] Read the welcome state and the pending writes of the link without a
      lock, and run each Ping on its own task. Test that the welcome limit
      and the silence limit still close the connection when the step or
      the Ping waits for the connection lock of the link.
- [x] Update the [runner crate README](../crates/cnd-runner/README.md).

## Milestone 4: Verification, commit, review, and pull request

Depends on: 1, 2, 3

- [x] Run `cargo fmt --all -- --check`,
      `cargo clippy --workspace --all-targets -- -D warnings`,
      `cargo test -p cnd-runner`, and `cargo test --workspace`. Run each
      new asynchronous test 10 times.
- [x] Commit with Conventional Commits and push the branch.
- [x] Review the complete local diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report.
  - Round 1, commit `70afa3126`: three findings, each `fix now`. Finding
    1, High: a time limit can cut a state save, applied E. Finding 2,
    Medium: the handshake tests miss the hello stage and the growth
    rules, applied D. Finding 3, Low: the timeout exits stop the
    connection tasks twice, applied A. The record is
    `.context/reviews/calummoore/runner-reconnect-after-a-stalled-morv/findings.md`.
  - Round 2, commit `105a86ebb`: two findings, each `fix now`. Finding 4,
    High: slow local work makes the silence limit close a working
    connection, applied C, with the wider fix B split off to a follow-up
    item. Finding 5, Medium: no test fails when a receive ignores the end
    of its connection, applied B. No review runs after this fix round.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request. Its description gives the decisions and the
      design calls of this plan with their dates, a permalink to this plan,
      and the follow-up items that the change adds.

## Post-merge follow-up (non-blocking)

- [ ] After the release reaches the sandboxes, read the runner connect
      and disconnect warnings of the Worker for one idle workspace. An
      idle runner keeps its connection for longer than 90 seconds. This
      proves the Pong of the production Cloudflare runtime.
