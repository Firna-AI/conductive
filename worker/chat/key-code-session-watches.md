# Session watch key code

These entries belong to the [chat backend](README.md) and implement
[Session watches](../../docs/protocol/session-watches.md).

- [session-watches.ts](session-watches.ts): `SessionWatches`, durable target delivery and caller resume through separate queue phases.
- [session-watch-records.ts](session-watch-records.ts) stores target watches, caller receipts, Stop nonces, and separate waiting entries.
- [session-watch-registration.ts](session-watch-registration.ts) records exact-turn intent in the target queue.
- `callingWatchTurn` captures the calling turn and its Stop nonce in one queue turn. [Workspace tools](../tools/workspace.ts)
- `addSessionWatchWaiting` records the waiting entry and keeps the earliest route time for its watch ID. [session-watch-waiting.ts](session-watch-waiting.ts)
- `ChatRecords.session` adds the checked waiting list to the session. `ChatRecords.saveSession` saves the base fields. [chat-records.ts](chat-records.ts)
- [session-watch-end.ts](session-watch-end.ts) records normalized ends and reconciles retained terminal facts.
- [workspace-store.ts](workspace-store.ts) requests an earlier watch alarm from the committed turn-end hook. The pre-armed alarm retains recovery ownership.
- [session-watch-notice.ts](session-watch-notice.ts) clears the waiting entry with the receipt. For an accepted wake, it also saves the hidden message, command, mapping, and app notice in that transaction.
- [session-watch-admission.ts](session-watch-admission.ts) applies the caller's current access and fixed-login sender rule.
- [session-watch-resume.ts](session-watch-resume.ts) follows the notice's current message mapping and admits a normal resume in the caller queue.
- [session-watch-stop.ts](session-watch-stop.ts) removes waiting entries and pending wake commands in the explicit Stop transaction. Accepted wake notices stay in history.
