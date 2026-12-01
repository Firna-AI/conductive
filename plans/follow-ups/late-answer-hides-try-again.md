# A late answer hides Try again

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-01, from `calummoore/agent-scheduling-wake-future-nlp0`, review finding 24.
- **Location:** `worker/chat/attachment-delivery.ts`, `worker/chat/replayed-wake-up-answer.ts`, `worker/chat/turn-completion.ts`, and `worker/chat/send-message.ts`.
- **Reason:** A member can resend the attachment message, and the defect needs an unusual order of events.

- **Terms:**
  - **Try again:** The chat action that resends the input named by the newest failed turn.
  - **Replacement turn:** A later turn that takes unanswered input from an ended turn.
- **Background:** A scheduled wake-up joins a running turn. Then a later member message with an attachment joins the same turn, and its attachment copy fails. The Worker ends the turn with the attachment message as the failed input. It queues the wake-up on a replacement turn and clears the session's retry ID. The runner then replays the old turn's answer to the wake-up.
- **Problem:** The replay removes the only input of the replacement turn. `TurnCompletion` ends the empty turn and restores the earlier failed turn as the newest. The session's retry ID stays empty although the attachment message still failed.
- **Screenshot:** Mark the failed attachment message and the missing Try again action after replay removes the replacement turn.
- **Impact if no action:** The retry route returns HTTP 409 with `retry_not_available`. The member must send the attachment message by hand.
- **Root question:** How does Try again follow the newest failed turn when replay removes the only replacement turn?
- **Options:**
  - **D.** Save the retry message ID on each failed turn. Restore the session's retry from that field when replay removes an empty replacement. Use null for turns saved before the field existed. Effort: Small.
  - **B.** Save the retry message ID on each failed turn. Derive the session retry when the newest turn ID moves forward or back. Use null for turns saved before the field existed. Keep the intentional source-session retry clear in `worker/chat/send-message.ts:100` when a message goes to a linked session. Effort: Medium.
- **Left out:** Using the first input can retry the wrong message when a later attachment copy fails. Recomputing at each queue change can undo the linked-session retry clear. Reading history would add work to recover retry details that new turn records can store.
- **Wider fix:** B. The retry follows the newest turn at each change of that turn.
- **Previous examples:** `61b3d34e1` established the newest-failed-turn rule. `worker/chat/attachment-cancellation.test.ts` covers the retry after a copy failure without a replacement for a wake-up.
- **Related:** [Queued input removal](queued-input-removal-operation.md) covers how the Worker removes the last input from a queued turn. This item covers the retry ID when that turn ends.
- **Recommendation:** B. It preserves the exact failed input when the newest turn changes in either direction.
- **Action:** fix after merge, apply B, because the member can resend the message in the meantime.
- **Done when:** Test the sequence above. The retry names the attachment message. Add the following sentence after the failure rule at `docs/protocol/wake-ups-delivery.md:55` and `src/marketing/docs/sessions-and-chat.md:588`. “If a replayed answer removes the later turn and makes the failed turn newest again, Try again is available for the failed input.”
