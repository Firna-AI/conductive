# Cancelled wake-ups uncounted when no stop line shows

- **Severity:** Low. **Likelihood:** Rare. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-01, from branch `calummoore/agent-scheduling-wake-future-nlp0`, plan Milestone 11.
- **Location:** `src/chat/api/read-stop.ts`, `src/ui/components/chat/stopCopy.ts`, `docs/protocol/wake-ups-chat.md`.
- **Reason:** It needs a new mockup and a protocol sentence, and the case is rare.

- **Category:** Docs or spec.
- **Terms:**
  - **Wake-up:** a request from an agent, kept by the Worker, to start a turn in its session at a set time.
  - **Stop note:** the count that a stop line adds, such as "You stopped the agent · 2 wake-ups cancelled".
- **Background:** An explicit Stop cancels the pending wake-ups that the stopped turn set, at once, and the `turn.stop-requested` event lists them in `cancelledWakeUpIds`. The chat shows the count on the stop line.
- **Problem:** When the turn then ends as finished (it ended before the interrupt arrived) or as failed (a login failure), the chat shows no stop line. The cards go, but no line counts them in the chat, a copy, or `read_session`.
- **Impact if no action:** In this rare race, members see wake-up cards disappear with no reason in the chat.
- **Root question:** Where does the chat count the wake-ups that a Stop cancelled when the turn ends without a stop line?
- **Options:**
  - **A.** Change nothing. Effort: Small.
  - **B.** The finished row and the failed line also show the count, such as "Finished in 4m 12s · 2 wake-ups cancelled". Add a mockup, a sentence in `wake-ups-chat.md`, and a test. Effort: Small.
  - **C.** The Worker ends such a turn as stopped. This changes how unanswered messages and watches continue. Effort: Medium.
  - **D.** The Worker cancels the wake-ups only when the turn ends as stopped. This breaks the rule that the cards go at once. Effort: Small.
- **Left out:** None.
- **Wider fix:** None.
- **Previous examples:** None found.
- **Recommendation:** B. It keeps every rule in force.
- **Action:** ask the user, because B adds a chat state that no requirement covers.
