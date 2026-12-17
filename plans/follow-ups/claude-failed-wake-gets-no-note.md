# A failed wake of a parked subagent gets no note

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-27, from the review of branch `calummoore/background-task-missing-work-zqja`, PR #701, review finding 2.
- **Location:** `runner/sdk-helper/src/providers/claude-orphans.ts`: `ORPHAN_GRACE_MS` at `:7`, `notice()` at `:81` with the wake check of assistant frames at `:104-111`, `list()` at `:115` with its call of `resolve` at `:125`, `ended` at `:150-162`, `resolve` at `:164-173`, and `expire` at `:175-196`. The note text at `runner/sdk-helper/src/providers/claude-orphan-note.ts:30`. The protocol line on when the grace time ends at `docs/protocol/background-work.md:99`.
- **Reason:** the agent program then sends the main agent its own `failed` notice, so the turn does not end silently.

- **Source:** Review. **Category:** Product bug.
- **Terms:**
  - **Parked subagent:** a subagent that ended its reply while its own background task still runs. The agent program wakes it when that task ends.
  - **Wake:** the start of a parked subagent by the agent program after its task ended, so that the subagent acts on the task result.
  - **Woken run:** the run of the subagent that a wake starts. It keeps the task ID of the subagent and gets a new run ID.
  - **Orphan tracker:** `ClaudeOrphans` in `runner/sdk-helper/src/providers/claude-orphans.ts:58`. It finds a task of a parked subagent that left the task list, and it holds the turn open for the grace time.
  - **Grace time, or hold:** the 2 minutes that the orphan tracker holds the turn open, so that the agent program can wake the subagent. `ORPHAN_GRACE_MS = 120_000` at `claude-orphans.ts:7` sets it.
  - **Note:** a hidden user message from the runner to the main agent. It names the task, its subagent, how the task ended, and where its output is. It asks the main agent to resume the subagent or to finish the work itself. `orphanNote` in `runner/sdk-helper/src/providers/claude-orphan-note.ts:27-42` writes it.
  - **Assistant frame:** an `assistant` message of the SDK. The frame of a subagent has `parent_tool_use_id` set to the ID of the call that started the subagent.
- **Background:**
  - When a task of a parked subagent ends, the orphan tracker holds the turn for the grace time (`ended` at `claude-orphans.ts:150-162`). The rule is in "Work of a parked subagent" at `docs/protocol/background-work.md:91`. Line 99 there says: "The grace time ends early when the subagent runs again."
  - `resolve` at `claude-orphans.ts:164-173` ends the hold. Two events call it. One is a task list that names the subagent again: `list()` at `:115` calls `resolve` at `:125` for each listed task. The other is an assistant frame of the subagent: `notice()` at `:81` calls `resolve` at `:111`.
  - When the grace time ends with neither event, `expire` at `:175-196` sends the note. The note says that the subagent "did not run again" (`claude-orphan-note.ts:30`).
- **Problem:** The hold ends at the first assistant frame of the subagent, also at an error frame. The check at `claude-orphans.ts:104-111` takes any `assistant` frame with a string `parent_tool_use_id`, and it does not read the `error` field of the frame. The hold also ends as soon as the subagent is in the task list again. So if the wake then fails before the subagent acts, no note goes out.
- **Impact if no action:** The main agent gets only the program's `failed` notice, with no task, status, or output file. It can end its reply with the work half done.
- **Root question:** Which event shows that the woken subagent has taken the task result, so that the fallback can stop?
- **Options:**
  - **A.** Keep the wait until a genuine model reply of the subagent. Ignore frames with `error` or `isSynthetic`. Defer the note while the woken run is listed. Cost: a check in `notice()`, a change of the `resolve` call in `list()`, and tests. Risk: after a failed wake, the note still waits until the grace time ends, up to 2 minutes. Effort: Small.
  - **E.** A, and also end the wait at a `completed` end of the woken run. Send the note at once when the woken run ends `failed`. Update the protocol line on when the grace time ends, at `docs/protocol/background-work.md:99`. Update the note text "did not run again" at `runner/sdk-helper/src/providers/claude-orphan-note.ts:30`. Risk: E reads the end of the woken run from its `task_notification`, so a run that ends with no such message still waits for the grace time. Effort: Small.
  - The letters A and E are the letters of the review of 27 November 2026. The item never recorded options B, C, and D. The letters stay as recorded.
- **Left out:**
  - A rule in the agent instructions. The user rejected such rules for the work of a parked subagent. `docs/protocol/background-work.md:121-123` records the rejected rule: a subagent waits in the foreground for its own tasks. The reason there is that it depends on each agent, and a foreground wait stops after 10 minutes. `docs/protocol/background-work.md:98` names this choice "background work decision 4". It merged on 27 November 2026 with PR #701.
  - The item has fewer than three distinct approaches. Both options change the same wake check, and the wider fix has an item of its own.
- **Wider fix:** None of the options here. The wider fix is option A of `plans/follow-ups/claude-task-run-registry.md`: one registry of Claude task runs, which the orphan tracker reads. It has an item of its own, because it changes all three readers of Claude task state.
- **Previous examples:**
  - `plans/follow-ups/claude-ambient-change-starts-grace.md`, from the same review: the orphan tracker starts a grace time for a task that did not end.
  - Review finding 3 of the same review: the orphan tracker read the end of a task from another run of that task. PR #701, merged as commit `3371d05f2`, fixed it. The tracker now keys each end by task ID and run ID.
- **Related:**
  - `plans/follow-ups/claude-task-run-registry.md`: the wider fix. Its option A derives the orphan waits from one registry of task runs. That item names this one as a defect of the same class. A fix of the registry keeps the rule of the fix here.
  - `plans/follow-ups/claude-ambient-change-starts-grace.md`: the same class and the same code, the grace time of `list()` in `claude-orphans.ts`. That item starts a grace time for a task that did not end. This item ends a grace time too early. Both items come from the same review of PR #701, and the registry covers both. Do both in one branch, or keep the rule of the first fix in the second. No options conflict.
  - `plans/follow-ups/claude-background-reply-event-order.md`: the same mechanism. While a grace time runs, `ClaudeOrphans.holding` makes `live` true at `runner/sdk-helper/src/providers/claude-background.ts:27-33`, so a wait of the turn stays open. Option E changes when a grace time ends, so it changes when such a wait can end. That item asks whether each wait ends without a lost or cut reply. No options conflict.
  - `plans/follow-ups/claude-later-run-loses-steps.md`: the same messages. Its option B counts steps from the assistant frames of each subagent, which `notice()` reads at `claude-orphans.ts:105-111`. Option A here filters which of these frames count as a wake. A fix of either item keeps the other in view. No options conflict.
- **Recommendation:** E. It closes the gap of A, and it sends the note at once after a failed wake, so the main agent gets the task result without a wait of up to 2 minutes.
- **Action:** fix after merge, apply E, because the likelihood is Rare and the program's own failure notice reaches the main agent.

## Evidence

- A read of `claude-orphans.ts:104-111` shows that any assistant frame of the subagent ends the hold. The check does not read `error`.
- In the types of the pinned Claude Agent SDK 0.3.339, `error` is a field of `SDKAssistantMessage`, at `sdk.d.ts:4063` of `@anthropic-ai/claude-agent-sdk`. `isSynthetic` is a field of `SDKUserMessage` and `SDKUserMessageReplay` only, at `sdk.d.ts:7337` and `:7451`. The type comment of `user_message_uuid` names "a synthetic API-error message" as an assistant frame.
- Confidence is Medium. Reason: the read of the code shows the early end of the hold, but nobody ran a failed wake with the pinned program.
- Harder later is No. Reason: the fix changes one check of one class, and no stored data or message format depends on it.
