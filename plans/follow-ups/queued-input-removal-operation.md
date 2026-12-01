# Queued input removal needs one operation

- **Severity:** High. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-01, from `calummoore/agent-scheduling-wake-future-nlp0`, review finding 23 B.
- **Location:** `worker/chat/session-watch-stop.ts`, `worker/chat/session-wake-up-resume.ts`, `worker/chat/replayed-wake-up-answer.ts`, and `worker/chat/turn-completion.ts`.
- **Reason:** Watch cancellation has a direct fix. The shared operation also changes the delivery refusal and answer replay paths.

- **Terms:**
  - **Queued turn:** An agent turn waiting for the Worker to send its first input to the runner.
  - **Start command:** The command that starts a queued turn for the sender of its first input.
- **Background:** The Worker stores a queued turn's input IDs and pending commands. Its first input has a start command. A Stop can cancel a watch wake. A delivery refusal or an answer replay can also remove input from a queued turn.
- **Problem:** Each removal path updates the commands and input IDs itself. Leaving a removed ID in a queued turn can strand later messages when the Worker tries to promote a command for that ID. An empty queued turn can also stay active after its last command goes.
- **Impact if no action:** Later input waits until a member stops the turn that has no start command.
- **Root question:** How does a queued turn keep its start command and sender when one of its inputs goes away?
- **Options:**
  - **A.** Correct each removal path separately. Each caller maintains its own order, sender, and empty-turn handling. Effort: Small.
  - **B.** Add one queued-input removal operation. In one transaction, remove the command and its ID. When the first input goes, promote the next pending command and record its sender. End the queued turn when no input remains. Use the operation in watch cancellation, delivery refusal, and answer replay. Keep the existing settlement for dispatched turns. Effort: Medium.
- **Left out:** A message command cannot start a queued turn because a start has its own preparation and authorization.
- **Wider fix:** B. Each removal path uses the same operation to maintain the queued turn.
- **Previous examples:** `47c17e729` preserved queued member messages across Stop. `1c48caabb` added cancellation of pending watch commands. On `main`, an automatic software restart can move a queued watch wake to the start of a replacement turn. A delayed Stop of the old turn removes the watch command and strands the later messages. This separate case predates scheduled wake-ups.
- **Related:** [A refused first command leaves a turn running](refused-first-command-leaves-turn-running.md) covers how an already dispatched first command settles after a refusal. [A late answer hides Try again](late-answer-hides-try-again.md) covers what happens to retry after an empty turn ends.
- **Recommendation:** B. Each removal preserves dispatch order and the first remaining sender.
- **Action:** fix after merge, apply B, because the direct Stop fix covers the defect in this change.
