# An ambient flag change starts a grace time

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-27, from the review of branch `calummoore/background-task-missing-work-zqja`, PR #701, review finding 5.
- **Location:** `runner/sdk-helper/src/providers/claude-background.ts:89-92`, where only the entries that are not ambient go into `listed`, and `runner/sdk-helper/src/providers/claude-background.ts:99`, where `this.orphans?.list(listed, before)` passes them to the orphan tracker. `runner/sdk-helper/src/providers/claude-orphans.ts:115-130` (`list`), `runner/sdk-helper/src/providers/claude-orphans.ts:150-162` (`ended`, which starts the grace time), and `runner/sdk-helper/src/providers/claude-orphans.ts:175-196` (`expire`, which sends the note).
- **Reason:** Nobody has seen the agent program change the `ambient` flag of a listed task, and the registry of `plans/follow-ups/claude-task-run-registry.md` fixes this case together with two other findings of the same class.

- **Source:** Review. **Category:** Product bug.
- **Terms:**
  - **Ambient task:** a task that the agent program marks with `ambient: true` in a `system/background_tasks_changed` message. The SDK types say that the flag is true for tasks that are not activity. The protocol does not count such a task as live work (`docs/protocol/background-work.md:14-17`).
  - **Live work:** each background task that runs or waits to start, and each wake-up. Live work holds a Claude turn open after a reply.
  - **Parked subagent:** a subagent that ended its reply while its own background task still runs. The agent program wakes it when that task ends.
  - **Orphan tracker:** `ClaudeOrphans` in `runner/sdk-helper/src/providers/claude-orphans.ts:58`. It finds a task of a parked subagent that left the list of tasks. It holds the turn open for the grace time, and then it sends the main agent a note.
  - **Grace time:** the 2 minutes that the orphan tracker holds the turn open, so that the agent program can wake the subagent. `ORPHAN_GRACE_MS = 120_000` sets it (`runner/sdk-helper/src/providers/claude-orphans.ts:7`).
  - **Note:** a hidden user message from the runner to the main agent. It names the task, its subagent, how the task ended, and where its output is. It asks the main agent to resume the subagent or to finish the work itself.
- **Background:** The Claude adapter reads each `system/background_tasks_changed` message in `ClaudeBackground.accept` (`runner/sdk-helper/src/providers/claude-background.ts:69-102`). It puts each entry that is not ambient into `listed`, and it passes `listed` and the earlier live task IDs to the orphan tracker. The tracker starts a grace time for each earlier live ID that is not in `listed`, when the subagent that owns the task is not listed (`runner/sdk-helper/src/providers/claude-orphans.ts:127-128`, `:150-162`). While a grace time runs, `live` is true, so the turn stays open (`runner/sdk-helper/src/providers/claude-background.ts:27-33`). At the end of the grace time, the tracker sends the note, unless the subagent ran again (`runner/sdk-helper/src/providers/claude-orphans.ts:175-196`).
- **Problem:** If a task of a parked subagent stays listed and becomes ambient, it leaves `listed`, so the tracker sees it leave and starts a grace time. A replay during the review of 27 November 2026 then sent a note that said the still-listed task had ended. No test of the repository covers this case.
- **Impact if no action:** When the agent program changes the flag of such a task, the turn can wait 2 minutes for work that is not live, and the main agent can get a false note. Nobody knows whether the pinned program 2.1.339 changes the flag, so this can happen with the current pin.
- **Root question:** How does the runner start the grace time only when a task of a parked subagent has really ended?
- **Options:**
  - **A.** Pass the full set of listed IDs to the tracker, ambient or not. Start a wait only when an earlier live ID leaves that set. Cost: one more argument of `list`, and one test with a task that turns ambient. Risk: the tracker still reads each end from the list, so another field change can repeat the class. Effort: Small.
  - **D.** Take the end of each run from its terminal `task_notification`, keyed by task and run, not from the list. The tracker already keeps these ends in `ends` (`runner/sdk-helper/src/providers/claude-orphans.ts:89-101`). Cost: a new trigger of the grace time, and new tests for the order of `task_notification` and the list. Risk: the SDK 0.3.339 types say that a task can leave the list with no `task_notification`, as when its process ends. Such a run would then get no grace time. Effort: Small.
  - **C.** Apply option A of `plans/follow-ups/claude-task-run-registry.md`: one registry of Claude task runs, keyed by task ID and run ID. It holds the presence in the list, the ambient flag, the owner, the terminal status, and the output. Live work and the orphan waits derive from it. A task that stays listed and turns ambient then keeps its presence, so it starts no grace time. Cost: a change of both readers of task state in the adapter. Effort: Medium.
  - The letters A, D, and C are the letters of the review of 27 November 2026. The item never recorded an option B, and its source does not say why. The letters stay as recorded.
- **Left out:**
  - Treat ambient tasks as live work, because the protocol excludes them.
  - Change nothing. A false note and a 2-minute wait then stay possible each time the agent program changes the flag of such a task.
- **Wider fix:** C, `plans/follow-ups/claude-task-run-registry.md`. One state for each task run stops a change of one field from reading as an end.
- **Previous examples:** Review finding 3 of the same review read the end of a task from another run of that task. PR #701, merged as commit `3371d05f2`, fixed it: the tracker reads the end and the output of each run by its task ID and run ID. Review finding 2 of the same review is `plans/follow-ups/claude-failed-wake-gets-no-note.md`.
- **Related:**
  - `plans/follow-ups/claude-task-run-registry.md`: the wider fix. Option C here is its option A, and that item names this case as review finding 5. When that item lands, delete this item in the same branch.
  - `plans/follow-ups/claude-failed-wake-gets-no-note.md`: the same cause and the same code, `list()` of `claude-orphans.ts`. It is review finding 2 of the same review, and the registry covers it too. Do both in one branch, or keep the rule of the first fix in the second. No options conflict.
  - `plans/follow-ups/claude-background-reply-event-order.md`: the same file, `claude-background.ts`. A grace time makes `live` true, so it holds a wait open. That item asks whether each wait ends without a lost or cut reply. No options conflict.
- **Recommendation:** C. One registry fixes this case and the two other findings of the same class at a Medium cost.
- **Action:** fix after merge, apply C, because nobody has seen the pinned program cause it and the registry covers it.

## Evidence

- The review of 27 November 2026 said that the pinned agent program 2.1.318 never changes the `ambient` flag of a running task. The item gave no method, date, or source for that claim.
- A check of 12 December 2026 read the 2.1.318 program. In 2.1.318, the flag of an entry is true when the task has `skipTranscript` set. It is also true when the task has the type `monitor_ws` and its own `ambient` field is true. The program sends `background_tasks_changed` when the `ambient` value of an entry differs from the last list. The check did not find out whether 2.1.318 ever changes these fields of a running task.
- The SDK types of 0.3.318 and 0.3.339 say the same. The program sends `background_tasks_changed` "whenever membership changes (start, completion, kill, a foreground agent being backgrounded) or an entry's `ambient` flag or `parent_task_id` changes". In 0.3.339, this text is at `sdk.d.ts:4163` of `@anthropic-ai/claude-agent-sdk`. So the program documents a change of the flag of a listed entry.
- The same types say that `ambient` is "True for tasks that are not activity (every skip_transcript task, plus every live-update watcher, requested or auto-started)". In 0.3.339, this text is at `sdk.d.ts:4189`.
- The pin is now SDK 0.3.339, which runs Claude 2.1.339. That program is compiled ahead of time, so a static read of its logic is not possible. No probe ran a live-update watcher. So nobody knows whether 2.1.339 changes the flag of a listed task.
- Confidence is Medium. Reason: a read of the helper code shows the false grace time for such a list, and the SDK types document such a list. But nobody saw the agent program send one.
- Likelihood is Rare. Reason: the case needs a task of a parked subagent that stays listed and turns ambient, and nobody saw such a task.
