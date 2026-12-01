# A moved watch wake runs as another member

- **Severity:** High. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-01, from branch `calummoore/agent-scheduling-wake-future-nlp0`, review finding 7.
- **Location:** `worker/chat/continuation.ts`, `worker/chat/session-watch-notice.ts`, `docs/protocol/session-watches.md`, `docs/protocol/message-lines.md`.
- **Reason:** The same rule for watch wakes is already on `main`, and a change to it changes a protocol rule that watches share with late secret answers.

- **Category:** Security.
- **Terms:**
  - **Watch wake:** the line that the Worker sends to a session when a turn that the session watches ends.
  - **Continuation:** a new turn that the Worker starts for input that a finished turn did not answer.
- **Background:** A watch wake that arrives while another member's turn runs joins that turn and stores that turn's sender as its message sender. Agent wake-ups had the same rule. On 1 December 2026, Cal chose that an agent wake-up stores the member who set it instead (wake-up decision 8 E), and the branch above built it. Watch wakes kept the old rule.
- **Problem:** When the agent does not answer a joined watch wake before the turn ends, or a restart moves it, a continuation runs the wake as the joined turn's member, not as the member who set the watch.
- **Impact if no action:** In this rare race, the agent continues delegated work with the rights of a member who did not set the watch.
- **Root question:** Whose rights does a watch wake use after it moves to a later turn?
- **Options:**
  - **A.** Change nothing. Effort: Small.
  - **B.** Store the member who set the watch as the sender of the wake message, as agent wake-ups now do. A continuation then acts for that member, and the dispatch check tests that member. Update `session-watches.md` and `message-lines.md`. Effort: Medium.
- **Left out:** re-checking each moved input at the continuation, because B gives the same result through the existing dispatch check.
- **Wider fix:** B. It gives every automatic message one sender rule.
- **Previous examples:** wake-up decision 8 E, on the branch above.
- **Recommendation:** B. It follows the rule that Cal chose for agent wake-ups.
- **Action:** ask the user, because B changes a sender rule in a protocol doc on `main`.
