# Claude event order after background work is unknown

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-21, from the branch `calummoore/follow-up-the-idle-boundary-wait-has-no-ldfz`, PR #624. It keeps the two related cases of `plans/follow-ups/idle-boundary-wait-has-no-deadline.md`, which that branch deletes. That item came on 2026-11-11 from peer review of PR #245, finding 1.
- **Location:** `runner/sdk-helper/src/providers/claude-background.ts` lines 39-42, 44-46, 62-67, and 72-77, `runner/sdk-helper/src/providers/claude-events.ts` lines 102 and 175, `runner/sdk-helper/src/providers/claude.ts` lines 102, 103, 125, 149, 164, 226, and 264, `crates/cnd-runner/src/engine/background.rs` lines 13-20, 30-35, 36-43, 44-51, 52-66, and 67-73, `crates/cnd-runner/src/engine/results.rs` lines 70-89, 127-137, 171, and 198, `crates/cnd-runner/src/engine/actor.rs` lines 38 and 49, `crates/cnd-runner/src/engine/notices.rs` line 54, `crates/cnd-runner/tests/engine/background_tests.rs` lines 200 and 219, `runner/sdk-helper/src/providers/claude-background-wait.test.ts` line 54, `runner/background-work.md` lines 32-38 and 177, and `docs/protocol/background-work.md` lines 18-19, 24-25, 26-27, and 140-142.
- **Reason:** Its branch only closes a fixed item, and the work needs a controlled run of the pinned program that costs the same later.

- **Terms:**
  - **Wait:** a time when a Claude turn stays open after a reply, for live background work, or after ended work until a fresh idle message.
  - **Ended work:** background work that was live earlier in the same agent process and is no longer live.
  - **Notification reply:** a reply that the agent program starts by itself after a background task ends or a wake-up fires.
  - **Idle message:** a `system/session_state_changed` message of the program with the state `idle`, which says that no reply runs.
  - **Running message:** a `system/session_state_changed` message of the program with the state `running` or `requires_action`, which says that a reply runs.
  - **Stop hook:** the root `Stop` hook of the SDK helper, which the program calls each time a reply tries to end.
  - **Direct start:** a start of the `claude` program from a shell, with no SDK, no SDK helper, and no engine.
- **Background:** The Claude agent of a workspace runs in a pinned agent program. The SDK helper in `runner/sdk-helper/` reads its messages and sends provider events to the Rust engine in `crates/cnd-runner/src/engine/`. A Claude turn stays open after a reply while live background work remains, and after ended work until a fresh idle message. The helper and the engine decide when such a wait ends from the order of idle messages, running messages, Stop hooks, and results. The section "How a wait works" below gives each rule with its place in the code.
- **Problem:** The rules that end a wait depend on the order of idle messages, running messages, Stop hooks, and results after background work ends. Static readings give two orders that can end a turn wrongly, and only injected test orders back the current rules. A direct start of Claude 2.1.318 and 2.1.339 on 12 December 2026 showed order 1 in the program, but nobody ran either order through the helper and the engine.
- **Impact if no action:** If the real order differs from the injected order, a turn can end wrongly. It can hold its sandbox until the 30-day limit, lose a notification reply, or cut a running reply at the limit.
- **Root question:** In the real order of the program's activity and completion signals after work ends, does each wait end without a lost or cut reply?
- **Options:**
  - **A.** Reproduce both orders in a controlled run with no model login. Effort: Medium.
    - Run the pinned program through the SDK helper and the engine. Point the program at a local scripted endpoint that serves the Anthropic Messages API.
    - Give the program a placeholder key. Give the engine a short `background_limit`.
    - Record what "What a reproduction needs" below gives.
    - Keep the harness as a developer script, so that a later SDK update can run it again.
    - Risk: a script can miss an order that only real model timing gives.
  - **B.** Reproduce both orders in a live run, in a disposable workspace with an authorized existing model login. Effort: Medium.
    - Ask the agent to start and stop disposable work inside its first reply.
    - The run shows real model timing.
    - The run needs an authorized existing model login. When no such login is available, the later task reports that missing prerequisite.
    - The model can fail to follow the request, so the run can need more tries.
  - **C.** Record a sanitized order of signals for each real wait in the runner journal. Effort: Medium.
    - Each end of a wait writes the order of the signal kinds and their times, with no content.
    - It adds production code. It gives evidence only after a rare case happens to a member.
  - **D.** Change the wait rules now, so that they do not depend on the unknown order. Effort: Medium.
    - For example, count agent output during a wait as the start of a reply.
    - Risk: without the real order, a wrong rule can remove the bound of a wait, or end a turn before a notification reply.
  - Each option keeps these assumptions:
    - A notification reply runs in the same turn. Source: `docs/protocol/background-work.md:24-25`.
    - The limit applies at the end of a running reply. Source: `docs/protocol/background-work.md:140-142`, under "The time limit".
    - A wait lasts at most 30 days. Source: the choice of the user on 13 November 2026, in `docs/protocol/background-work.md:127`, under "The time limit".
    - The runner learns the order only from the messages and the hooks of the pinned program. Source: the code. No option can change the program.
- **Left out:**
  - Change nothing, and close this item. It fails the goal, because nobody learns the real order through the helper and the engine. `runner/background-work.md:177` asks for a check of the real order after each SDK update, and no tool does it now.
  - A static read of the bundled program of the pinned SDK alone. It gives another static reading, not the real order. A can use such a read to plan its script. Claude 2.1.339 is compiled ahead of time, so a static read of its logic is not possible.
  - A ceiling that ends a turn some time after the limit, also during a reply. It changes the no-cut rule, and the 30-day limit already bounds each wait outside a reply.
  - A shorter limit for a wait after ended work. It changes the 30-day limit that the user chose for each wait.
- **Wider fix:** A, with its harness kept as a developer script. It detects a later change of the real order at each SDK update. No structural fix is known before the real order is known.
- **Previous examples:**
  - Before PR #417, merged on 16 November 2026 as commit `5fcf1df4b`, the helper and the engine used different wait rules after ended work. That wait had no deadline.
  - The description of PR #417 reports one session that showed "running" for more than 76 hours. It gives a diagnosis from the code, not a trace of the program's messages.
  - On 11 November 2026, commit `6b21ea341` of PR #245 checked the pinned program with a local scripted model endpoint. The repository keeps no harness or trace of that check.
- **Related:**
  - `plans/follow-ups/claude-task-run-registry.md`: the same file, `runner/sdk-helper/src/providers/claude-background.ts`. Its option A derives the live work of `ClaudeBackground` from one registry of task runs. This item can change the wait signals of the same class. A fix of either item keeps the other in view.
  - `plans/follow-ups/claude-ambient-change-starts-grace.md`: the same file. That item changes which list of tasks reaches the orphan tracker at `claude-background.ts:99`. A grace time of the orphan tracker makes `live` true at `claude-background.ts:27-33`, so it holds a wait open. A fix there changes when a wait of this item can end. No options conflict.
  - `plans/follow-ups/claude-failed-wake-gets-no-note.md`: the same mechanism. Its option E changes when the grace time of the orphan tracker ends after the wake of a parked subagent. `ClaudeOrphans.holding` makes `live` true at `claude-background.ts:27-33` while a grace time runs, so that fix changes when a wait of this item can end. No options conflict.
- **Recommendation:** A. It gives the real order of the pinned program with no model login, and its harness can check each later SDK update. D waits for that evidence.
  - In A, do not inject the two orders. Let the program produce each order, or show that it does not.
  - Answer the questions under "What a reproduction needs".
  - If A shows a defect, add the confirmed order and the fix options to this item. Then apply the fix rule again.
  - Keep the same-turn notification rule and the no-cut rule in each fix.
  - If the scripted endpoint cannot make the program run an order, use B. B needs an authorized existing model login. When none is available, report that missing prerequisite.
  - If A shows that each wait ends correctly in both orders, record the evidence, and delete this item in the same branch.
  - Promise no code fix before the reproduction.
- **Action:** fix after merge, apply A, because the concern is Rare and Medium, its work costs the same later, and a reproduction comes before any change.

## How a wait works

- A Claude turn stays open after a reply while live background work remains (`docs/protocol/background-work.md:18-19`). It ends when the agent is idle and no live work remains (`docs/protocol/background-work.md:26-27`).
- When a task ends or a wake-up fires, the program notifies the agent. The agent then works again in the same turn (`docs/protocol/background-work.md:24-25`).
- A wait lasts at most 30 days. When the limit passes during a reply, the limit applies at the end of that reply. Reason: a cut tool call can leave half-done work, such as a push without its merge (`docs/protocol/background-work.md:140-142`, under "The time limit").
- After ended work, the runner waits after a result until a fresh idle message. The helper and the engine use this same rule (`runner/background-work.md:32-38`).
- The adapter sets `CLAUDE_CODE_EMIT_SESSION_STATE_EVENTS=1` (`runner/sdk-helper/src/providers/claude.ts:125`).
- The SDK also sets `CLAUDE_CODE_SDK_READS_SESSION_STATE=1` when its caller does not set it. A static read of `sdk.mjs` in SDK 0.3.318 and 0.3.339 found this.
- A direct start on 12 December 2026 ran Claude 2.1.318 and 2.1.339 with each of the two variables alone, and with neither. Either variable alone made the program send idle and running messages. With neither variable, the program sent none.
- A run through the SDK `query()` on 12 December 2026 checked the same point with SDK 0.3.318 and 0.3.339. Without `CLAUDE_CODE_EMIT_SESSION_STATE_EVENTS`, the program marked each idle and running message with `sdk_host_only: true`. The SDK skips each message with that mark. The code in `sdk.mjs` of SDK 0.3.339 is `if("sdk_host_only"in e&&e.sdk_host_only===!0)continue`. With the variable, the messages had no such mark, and the SDK gave them to its caller.
- So the helper gets idle and running messages only because the adapter sets `CLAUDE_CODE_EMIT_SESSION_STATE_EVENTS`. Do not remove that variable.
- The helper sends an `activity` event for each idle or running message (`runner/sdk-helper/src/providers/claude-background.ts:72-77`). It also sends `activity` with `idle: false` at the start of each Stop hook (`runner/sdk-helper/src/providers/claude-background.ts:62-67`, called at `runner/sdk-helper/src/providers/claude.ts:164`).
- The helper reports the end of a notification reply as a `wake-up` event (`runner/sdk-helper/src/providers/claude-events.ts:175`). It drops that result while `waited` is false (`runner/sdk-helper/src/providers/claude-events.ts:102`). It keeps the result in two cases. One case is a reply continued after a dropped answer. The other case is the reply to a note that the runner sent itself, such as the note about the work of a parked subagent.
- A result that answers each member message sets `waited` while work is live, or after ended work with no fresh idle message (`runner/sdk-helper/src/providers/claude-background.ts:39-42`, called at `runner/sdk-helper/src/providers/claude.ts:226`). Member input clears `waited` (`runner/sdk-helper/src/providers/claude-background.ts:44-46`, called at `runner/sdk-helper/src/providers/claude.ts:264`).
- The engine keeps three flags in `Background` of `crates/cnd-runner/src/engine/background.rs:13-20`. `observed` says that this agent process had live work. It is set at line 33. `replied` says that a result came after the last `activity` with `idle: false`. It is set at line 56. `waiting` lets the limit timer run. It is set at line 60.
- The engine calls `Background::reply` at a result that answers each member message, and at a `wake-up` event. Both events go to `Session::result` (`crates/cnd-runner/src/engine/results.rs:127-137`), which calls `reply` at `crates/cnd-runner/src/engine/results.rs:171`. Past the deadline, `reply` returns `Limit`.
- While work is live, or after ended work with no fresh idle message, `Background::reply` sets `waiting` and the deadline, and it returns `Wait` (`crates/cnd-runner/src/engine/background.rs:52-66`). Otherwise it returns `Finish`.
- An idle message ends a waiting turn when `replied` is true and no work is live (`crates/cnd-runner/src/engine/background.rs:34` and `:42`, read at `crates/cnd-runner/src/engine/results.rs:74` and `:83`).
- Three kinds of event clear `waiting`:
  - an `activity` with `idle: false` (`crates/cnd-runner/src/engine/background.rs:36-43`)
  - input to the agent, which is a member message or an app notice (`crates/cnd-runner/src/engine/background.rs:44-51`, called from `steer` at `crates/cnd-runner/src/engine/notices.rs:54`)
  - a handoff to a new agent process (`crates/cnd-runner/src/engine/background.rs:67-73`, called at `crates/cnd-runner/src/engine/results.rs:198`)
- Agent output and tool events do not clear `waiting`.
- The limit timer of the engine runs only while `waiting` is true (`crates/cnd-runner/src/engine/actor.rs:38`). At the deadline it ends the turn with the end reason `background_work_limit` (`crates/cnd-runner/src/engine/actor.rs:49`). It does not check whether a reply runs.

## Order 1: a notification reply after the first result

- Static reading: work starts and ends inside the first reply. The program sends the result of that reply. A queued notification reply for the ended work then follows, before a fresh idle message.
- The direct start of 12 December 2026 showed this order in Claude 2.1.318 and 2.1.339. The section "Evidence limits" gives the run.
- Before PR #417, the helper set `waited` only while work was live. So it dropped the result of that notification reply.
- The Stop hook of the notification reply cleared `replied` in the engine. So the final idle message could not end the wait.
- That wait had no deadline. Possible effect: the turn stayed open until Stop or a shutdown, with its sandbox and its turn token.
- A running turn also keeps the idle stop from stopping its sandbox (`docs/protocol/background-work.md:156-159`, under "The time limit").
- PR #417 sets `waited` also after ended work with no fresh idle message (`runner/sdk-helper/src/providers/claude-background.ts:39-42`).
- PR #417 also puts that wait in the engine on the common path, with `waiting`, the deadline, and the limit timer (`crates/cnd-runner/src/engine/background.rs:52-66`).
- Two tests inject this order. They are `ends_a_wake_up_reply_after_work_that_ended_before_the_reply` (`crates/cnd-runner/tests/engine/background_tests.rs:200`) and the test at `runner/sdk-helper/src/providers/claude-background-wait.test.ts:54`.
- `applies_the_limit_to_a_wait_for_idle_after_work_ended` (`crates/cnd-runner/tests/engine/background_tests.rs:219`) injects a missing later idle message. The wait then ends at the limit.
- This addresses the static mechanism. It is not a reproduction of the real order through the helper and the engine.
- Possible effects of a different real order, also from a static reading:
  - The program sends an idle message before a queued notification reply. The engine then ends the turn and closes the program, so that reply never runs (`crates/cnd-runner/src/engine/background.rs:34` and `:42`, `crates/cnd-runner/src/engine/results.rs:74` and `:83`).
  - No fresh idle message comes. The turn then waits until the 30-day limit.

## Order 2: a reply that starts with no running message

- Static reading: during a wait, the program starts a notification reply and sends no new running message.
- Then `waiting` stays true until the Stop hook of that reply, and the limit timer keeps running.
- The Stop hook comes at the end of the reply. So its `activity` does not show when the reply started.
- Possible effect: the deadline passes in that window, and the limit timer ends the turn while the reply runs. The runner then closes the program, and a cut tool call can leave half-done work.
- That breaks the rule at `docs/protocol/background-work.md:140-142`, under "The time limit".
- A cut needs a reply that runs when an existing deadline passes. The deadline comes 30 days after the first wait, or after the last member message that joined during a wait.
- PR #417 does not prove or fix this premise. It also gives the limit timer to the wait after ended work, which is the state of order 1.
- No test injects this order. Each limit test in `crates/cnd-runner/tests/engine/background_tests.rs` ends at an idle wait, or it sends `activity` with `idle: false` before the reply that the limit reaches.
- The direct start of 12 December 2026 did not show a reply with no running message after an idle message. A running message came before the notification reply that followed an idle message.
- In the same run, the notification reply that followed the first result directly had no running message before it. The program sent no idle message between the two replies.
- By a read of the engine code, the engine treats that time as a wait after ended work (`crates/cnd-runner/src/engine/background.rs:59`). So `waiting` stays true there until the Stop hook of the notification reply. Nobody ran this case through the helper and the engine.

## Evidence limits

- No run through the helper and the engine reproduced either exact order.
- The description of PR #417 reports one session that showed "running" for more than 76 hours after its agent had finished. It gives a diagnosis from the code, not a trace of the program's messages.
- Nobody holds a trace through the helper and the engine, or a controlled reproduction there, that shows either order.
- Fake SDK messages in the helper tests and injected events in the engine tests show the behaviour only for their injected orders.
- On 11 November 2026, PR #245 checked command completion, timeout, and limit cleanup with the program pinned at that time and a local scripted model endpoint.
- A real-program proof with SDK 0.3.318 from that time received every expected idle message. Nobody reproduced a missing idle message with SDK 0.3.318.
- No such check reproduced either order. The repository keeps no harness or trace of them.
- The pin is now `@anthropic-ai/claude-agent-sdk` 0.3.339 (`runner/sdk-helper/package.json:15`), which runs Claude 2.1.339.
- A direct start on 12 December 2026 ran Claude 2.1.318 and 2.1.339 with streaming input, a background `sleep 2`, and a local scripted model endpoint. It used no SDK, no helper, no engine, and no Stop hook. It ran once for each case, with local timing. Both versions gave the same order:
  - When the work outlived the first reply: the result, then idle, then the task notification, then running, then the notification reply and its result, then idle.
  - When the work ended inside the first reply: the task notification, then the result, then the notification reply and its result with no idle or running message between them, then idle.
  - So the second case shows order 1 in the program. The queued notification reply starts and ends before the idle message.
  - Neither case showed a missing idle message. Neither case showed a reply with no running message after an idle message.
  - The run is not the reproduction through the helper and the engine that option A asks for.
- The type comments of SDK 0.3.339 give a new order note for `background_tasks_changed`. A task that ends leaves the list only after its `task_updated` and its `task_notification`. A task can also leave with neither, as when its process ends. The comments of SDK 0.3.318 said that this order was unspecified, and they named the same order as the order in practice.
- A static reading of SDK 0.3.318 and 0.3.339 found that the internal ten-minute ceiling of each closes input only for a string prompt. The adapter passes an open input stream (`runner/sdk-helper/src/providers/claude.ts:103`, `runner/sdk-helper/src/providers/claude.ts:149`), so that ceiling ends no wait.
- The grade of Confidence is Medium, not Low. Reason: the direct start shows that the program sends order 1. The effect on the helper and the engine comes from a read of the code, and nobody reproduced it there.

## What a reproduction needs

- The exact pinned SDK and program version. Read them from `runner/sdk-helper/package.json`, its lock file, and the program path of `claudeBinary` (`runner/sdk-helper/src/providers/binaries.ts:8`).
- Controlled disposable work that starts and ends inside the first reply. Examples are a short background shell command that the agent stops, and one that ends by itself.
- The sanitized raw order of the program's messages: idle and running messages, `background_tasks_changed` messages, results with their origin, and Stop hook calls.
- A link from each of those messages to the helper events and the engine decisions. Engine decisions are `Wait`, `Finish`, `Limit`, and each start and stop of the limit timer.
- Answers to these questions:
  - Does a queued notification reply start and end before the idle message? The direct start of 12 December 2026 answered yes for both versions. A reproduction checks it again through the helper and the engine.
  - Does a running message come before the output of each reply, also of a notification reply during a wait? In the direct start, a running message came before a notification reply that followed an idle message. No running message came before the notification reply that followed the first result directly.
- A controlled clock or an explicit signal that tests the deadline without a real 30-day wait. `background_limit` of `EngineDependencies` gives harnesses a shorter limit (`crates/cnd-runner/src/engine/dependencies.rs:43`).
- No copied or logged credential. Record only message types, subtypes, states, origins, task counts, and times.
- A local scripted endpoint needs no model login. The helper gives the program its endpoint in `ANTHROPIC_BASE_URL` when it writes no profile pair (`runner/sdk-helper/src/providers/claude.ts:102`). The measure tool uses that route (`runner/agent-logins.md:218`).
- A later live run may need an authorized existing model login. This item asks for none now.
