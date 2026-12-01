# Tab recovery waits when wake sends no event

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-01, the part of the wider fix of finding 3 of round 1 of the review of branch `calummoore/sandbox-concurrency-x8vk` that the branch did not apply, option D of its check.
- **Location:** `SocketCheck` and `windowWake` in `src/app/socket-check.ts`, the wiring at `src/app/live-services.ts:43-48` and `src/app/event-socket.ts:49`, and the retry waits of the three event streams: `reconnectWait` at `src/app/events.ts:46-48`, `src/app/replay-socket.ts`, and `MAX_RECONNECT_DELAY_MS` at `src/chat/stream/workspace-stream.ts:39`.
- **Reason:** the gain depends on a platform behaviour that nobody has seen, so a reproduction must come first.

- **Source:** Review. **Category:** Product bug.
- **Terms:**
  - **Event socket:** the WebSocket that carries the numbered chat and file events of one workspace to a tab.
  - **Check:** the frame that a tab sends on its event socket about every 25 seconds, which the workspace answers, as `docs/protocol/workspace-events.md` says.
- **Background:**
  - A tab whose workspace gives no answer when the socket opens sends no checks on that socket.
  - After a first answer, the tab drops and reopens its event socket when a check gets no answer within 10 seconds.
  - It also drops the socket when the page shows and the last answer is older than 35 seconds. It tests this at a `visibilitychange` to visible, at an `online` event, and at each check timer.
  - The three event streams then wait about a second before they connect again, and the wait grows after each failed try.
- **Problem:** If the timers stop during a sleep and the page gets no window event at the wake, the next check timer runs up to 25 seconds after the wake. If the network comes back seconds after the wake, the first new connection fails, and the stream waits up to 15 seconds more. Nobody has seen either case on a real computer.
- **Screenshot:** None, because nobody reproduced the case. It would show a Working row in the chat for a turn that has ended.
- **Impact if no action:** On such a platform, a tab can show old state for up to about 25 seconds after a wake.
- **Root question:** How does a tab get the events that it missed while it could not run, as soon as it can run and reach the Worker again, also when the page reports no wake?
- **Options:**
  - **A.** Reproduce first. Sleep a Mac and a Windows computer with a visible tab, and log the window events and the timer times at the wake. Change nothing when the events always fire. Effort: Small.
  - **B.** Add a short timer while the page shows, such as every 5 seconds. When the wall clock moved much more than the timer wait, run the rule for missed checks at once. At a wake or at the return of the network, also start a waiting stream retry at once, which needs a wake input for each of the three streams. Effort: Medium.
- **Left out:** A focus listener alone, because a window can keep the focus through a sleep. A bridge from the resume event of the Mac app, because the Mac app has no preload bridge into the page, as `desktop/README.md` says. More frequent check frames, because they break the interval of about 25 seconds. An immediate first retry after each drop, because a Worker that fails after each first history page then gets new connections with no wait.
- **Wider fix:** B. It finds a sleep from the wall clock, whatever the platform sends.
- **Previous examples:** Commit `8ae7c26d1` makes a dropped terminal connect again once. The first commit of branch `calummoore/sandbox-concurrency-x8vk` fixed a tab that kept old state after a sleep.
- **Related:** `plans/follow-ups/reconnect-waits-after-network-returns.md`: the same code. That item covers the wait after the network comes back, so a reproduction for this item does not close it. Option B here also starts a waiting try at the `online` event, which closes that item too.
- **Recommendation:** A, and B only if the reproduction shows the gap. B adds a timer to each socket of each visible tab for a gain that nobody has seen.
- **Action:** fix after merge, apply A, because the platform behaviour is not verified.
