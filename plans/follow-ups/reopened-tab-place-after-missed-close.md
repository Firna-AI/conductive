# A reopened tab keeps its earlier place

- **Severity:** Low. **Likelihood:** Common. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-01, from `calummoore/agent-scheduling-wake-future-nlp0`, review round 3, finding 16.
- **Location:** `src/chat/state/session-records.ts:85`, `src/chat/state/sessions.ts:144`, `src/chat/state/tab-order.ts:54`, `docs/protocol/wake-ups-chat.md`, and `docs/protocol/tab-row.md`.
- **Reason:** The session reopens and keeps all tabs available. The small fix changes a requirement and needs the user's answer.

- **Terms:**
  - **Saved view:** The member's saved tab order and selection for a workspace.
  - **Replay:** The stored events that the browser reads after it reconnects.
- **Background:** A scheduled wake-up can reopen its closed session. The protocol puts the reopened tab at the end of each member's row. The wake-up keeps the tab that each member is viewing. A reopen from history uses the same placement rule.
- **Problem:** Replay uses the newest session record for placement. When both Close and reopen arrive in one replay, the open record may still have a tab in the member's saved view. The tab stays in its earlier slot. A reopen from history by another member already has the same effect on `main`.
- **Screenshot:** The reopened tab is in its earlier slot after reconnect. A different tab is still shown.
- **Impact if no action:** Tab order depends on whether the member saw Close. The member can still see the session and its work.
- **Root question:** Where should a reopened session go when a member's row or saved view still holds its tab?
- **Options:**
  - **A.** Apply the placement effect of Close across replay, then append on reopen. This covers a connection that receives both events. A fresh view can still hold the earlier position. Effort: Small.
  - **B.** Give each reopen a durable version in the Rust `Session` contract and save it with each tab position. Append when the saved position belongs to an earlier opening. Support existing views and older Mac apps that drop the new saved-tab field. Test reconnect and reload. Effort: Large.
  - **C.** Remove closed positions from each saved view at Close. Send the same removal to open browsers and handle concurrent view saves. Effort: Large.
  - **D.** Keep the current position when the member's row or saved view still holds the tab. Append when that view has already removed the tab. Update `docs/protocol/wake-ups-chat.md` and `docs/protocol/tab-row.md`. Add one reconnect regression that checks the position and keeps the shown tab. Effort: Small.
- **Left out:** Appending on every session update would undo later tab moves. Showing each intermediate replay state can change the shown tab.
- **Wider fix:** B. One opening version applies to both live and saved tab positions.
- **Previous examples:** Commit `87aef0ae0` set tab placement after replay. The missed Close case also affects kept scroll positions.
- **Related:** [A reopened tab restores its old scroll offset](reopened-tab-restores-old-scroll.md) describes a separate effect of a missed Close.
- **Recommendation:** D. It describes the current behavior and leaves the saved view compatible with older Mac apps.
- **Action:** ask the user, because D changes the placement rule for a member whose view still holds the tab.
