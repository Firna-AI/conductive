# An event socket can hang before it opens

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-01, from the finding checks of branch `calummoore/sandbox-concurrency-x8vk`.
- **Location:** `SocketCheck.open` at `src/app/socket-check.ts:103-109`, which `onOpen` in `src/app/event-socket.ts` calls, and the comments at `src/app/socket-check.ts:67-68` and `:102`. The three streams: `src/app/events.ts`, `src/app/replay-socket.ts`, and `src/chat/stream/workspace-stream.ts`.
- **Reason:** `main` has the same gap, so it is not a part of the branch that found it.

- **Source:** Review. **Category:** Product bug.
- **Terms:**
  - **Event socket:** the WebSocket that carries the numbered chat and file events of one workspace to a tab.
- **Background:** A tab opens an event socket and waits for its `open` event. The wait for the first message starts only at that event, as `docs/protocol/workspace-events.md:67-69` says: "within about 10 seconds of the open". The three event streams connect again only when the socket reports a close.
- **Problem:** A socket that never gets to its `open` event, as when the network stops during the handshake, has no time limit in the app. Only the network layer of the browser ends such a connect, and nobody has timed that here.
- **Impact if no action:** A tab can show old state until the browser gives up the connect. Severity Medium, because the harm is a visible defect, and the likelihood Rare covers how seldom it happens.
- **Root question:** How long may a tab wait for an event socket to open?
- **Options:**
  - **A.** Change nothing. The browser ends the connect in the end, and the stream then connects again. Effort: Small.
  - **B.** Start the wait for the first message when the socket is made, not at its `open` event. A socket that does not open in time then counts as silent, and the stream connects again. Change the protocol text "within about 10 seconds of the open" in the same change. Cost: the handshake time counts against the 10-second wait, so a slow connect counts as silent and doubles the next wait. Effort: Small.
- **Left out:** A separate connect timer in each of the three streams, because B covers all of them in the shared event source.
- **Wider fix:** B. One deadline in the shared event source covers each stream.
- **Previous examples:** `plans/follow-ups/file-reads-have-no-time-limit.md` records file and diff reads with no time limit.
- **Related:**
  - `plans/follow-ups/unchecked-event-socket-time-limit.md`: the same class and the same timers of `SocketCheck`. One deadline rule can fix both.
  - `plans/follow-ups/reconnect-waits-after-network-returns.md`: the same code before a socket opens. Its option C keeps a failed try while offline, so the two fixes must agree.
  - `plans/follow-ups/socket-check-wake-without-window-event.md`: the same files.
- **Recommendation:** B. It reuses the wait that the socket check already has.
- **Action:** ask the user, because B changes the requirement "within about 10 seconds of the open" in `docs/protocol/workspace-events.md`.
