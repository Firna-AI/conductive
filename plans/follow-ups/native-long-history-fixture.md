# Long history tests need one native fixture

- **Severity:** Low. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-24, wider fix split from finding 4 of the review of branch `calummoore/object-memory-history-and-files-state-14g5`. Extended on 2026-11-24 by finding 3 of the review of branch `calummoore/object-memory-new-tab-state-reads-cesn`, which found the read-state recovery tests on the hand-written map. Narrowed on 2026-11-27 by finding 104 of review round 1 of branch `calummoore/changes-list-deltas-aedi`, which applied the `historyMemory()` part of the former option "A with C".
- **Location:** `worker/chat/history-memory.test-support.ts`, `worker/chat/native-store.test-support.ts`, and the tests that seed long histories: `worker/chat/events.test.ts`, `worker/chat/workspace-summary.test.ts`, `worker/chat/history-publication-pages.test.ts`, `worker/chat/browser-subscription.test.ts`, `worker/chat/history-forward-limits.test.ts`, and the read-state recovery tests `worker/chat/workspace-read-recovery.test.ts`.
- **Reason:** The shared fixture reaches tests outside the history page change that found the problem.

**Terms**
- **Native storage:** the SQLite storage of the production workspace Durable Object, which the chat tests run through `nativeChatStore`.
- **Forward page:** one page of stored chat history in event order. Since 24 November 2026 a page ends at 4 MiB of shown events, the connection budget, or 2,048 stored steps.

**Background:**
- Forward pages became much larger on 24 November 2026, so a test that checks a page break now seeds thousands of events. Each test builds its own seeding.
- One test used a hand-written in-memory store until the review moved it back to native storage. The user chose on an earlier date to run chat tests on the real object, not on a hand-written store.
- Since 27 November 2026, `historyMemory()` in `worker/chat/history-memory.test-support.ts` returns `ChatData` without `transaction`. So the typecheck rejects a `ChatStore` over it, and the helper only stages records for native seeds.
- `seedHistory` in the same file stages its records through `historyMemory()`. Outside that file, the one caller is `worker/chat/browser-native-replay.test.ts:30`, which stages one large file report to reach the page byte limit of a replay.

**Problem:** Each long-history test supplies its own seeding, so each new page-break test repeats that setup.

**Impact if no action:** Long-history tests stay slow to write, and each separate seeding can miss the index state that production writes.

**Root question:** How do long-history tests seed and read many events on native storage with one shared setup?

**Options:**
- **A.** Add one fixture in the native test object that seeds many stored events in batches, with the index state that production writes, and move the long-history tests to it. The fixture must seed both stored layouts of file events: the descriptor with chunks, and the inline event that the Worker before PR #675 stored up to 1 MiB. Move `worker/chat/browser-native-replay.test.ts` to the fixture too, so that no test stages records by hand. Effort: Medium.
- **B.** Give the forward read a `limits` input, as the newest-first read already has, so tests can force page breaks with small fixtures. It adds a product input that production never sets. Effort: Medium.

**Left out:**
- A lint against hand-written stores: `plans/follow-ups/hand-written-chat-store-lint.md` adds it, as Cal chose on 28 November 2026.
- A hand-written store that seeds the events, because the user chose to run chat tests on the real object.
- Only two options remain, because a page-break test needs either many seeded events or a smaller page limit.

**Wider fix:** None in this item. Since 27 November 2026, no test can build a `ChatStore` over `historyMemory()`. The lint of `plans/follow-ups/hand-written-chat-store-lint.md` would stop the other hand-written stores.

**Related:** `plans/follow-ups/hand-written-chat-store-lint.md`: the same class. That item adds the lint that this item leaves out, and it moves `worker/chat/runner-connection-store.test.ts` onto native storage.

**Recommendation:** A. One batched native fixture serves each long-history test.

**Action:** fix after merge, apply A, because the shared fixture reaches tests outside the change that found the problem.
