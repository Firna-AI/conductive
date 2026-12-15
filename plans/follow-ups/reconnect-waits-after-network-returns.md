# Reconnect waits after the network comes back

- **Severity:** Medium. **Likelihood:** Common. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-01, from finding 8 of round 2 of the review of branch `calummoore/sandbox-concurrency-x8vk`, options C and E of its check.
- **Location:** `reconnectWait` at `src/app/events.ts:46-48` and its uses at `src/app/events.ts:193` and `src/app/replay-socket.ts:92`. The chat copy of the rule: `MAX_RECONNECT_DELAY_MS` at `src/chat/stream/workspace-stream.ts:39` and the doubling at lines 233-236. `socketEventSource` in `src/app/event-socket.ts`, `windowWake` at `src/app/socket-check.ts:46-58`, the wiring at `src/app/live-services.ts:43-48`, and the protocol text at `docs/protocol/workspace-events.md:63-64`.
- **Reason:** a new connection at the `online` event adds behaviour that no requirement covers, and the user reviews each new requirement.

- **Source:** Review. **Category:** Product bug.
- **Terms:**
  - **Event stream:** one of the three readers of the events of a workspace, the workspace stream, the chat stream, and the Files stream, each with its own socket, which connects again after its last event when its socket drops.
  - **Growing wait:** the time before the next try after a drop, which starts at about a second and doubles after each failed try, up to 15 seconds.
- **Background:** `docs/protocol/workspace-events.md:63-64` says that a tab tries again after about a second, and that each failed try makes the next wait longer, up to about 15 seconds. The tab checks its event socket at the `online` event, but only while a socket is open. While a stream waits for its next try, no socket is open, and nothing listens for the return of the network.
- **Problem:** A read-only probe with the real code on 2026-12-01: the network came back at 51 000 ms, and the new socket opened at 65 000 ms, 14 seconds later. The rule of the growing wait also exists twice, in `src/app/events.ts` and in `src/chat/stream/workspace-stream.ts`, so a change must find both copies.
- **Impact if no action:** After a short loss of the network, as after a sleep, a tab can show old state for up to about 15 seconds after the network is back.
- **Root question:** After a failed reconnect, how soon after the Worker is reachable again does the tab get the events that it missed?
- **Options:**
  - **A.** Change nothing. The protocol already states the growing wait, so the code meets it. Effort: Small.
  - **B.** Lower the limit of the growing wait from 15 to about 5 seconds, in both copies and in the protocol. Cost: each open tab makes up to three times more tries while the Worker cannot answer, as during a deploy. Effort: Small.
  - **C.** Let the shared event source keep a try that fails before it opens while the browser reports offline. It does not report that drop to the stream, and it tries again at once at the `online` event, and about every 15 seconds until then. The three streams do not change. Cost: `SocketCheckServices` has no offline input, and `windowWake` uses one listener for `online` and for a page show, so C also changes the wiring in `src/app/live-services.ts` and the test setup of `src/app/event-socket.test.ts`. Risk: a wait that started before the browser reports offline still runs to its end. Effort: Medium.
  - **D.** One shared retry helper for the three streams. It owns the growing wait, replaces both copies of the rule, and starts a waiting try at once at the `online` event. Cost: all three streams and their test kits change, and the chat stream uses a different timer type. Effort: Medium.
- **Left out:** A fixed one-second promise, because no code can connect while the network or the Worker is down. More frequent checks, because no socket is open while a try waits. An immediate first try after each drop, because the long waits come after failed tries. All retry timing in the event source, because D gives one owner of the waits at a lower cost.
- **Wider fix:** D. One owner of the growing wait removes the second copy, and it can serve every stream.
- **Previous examples:** None found.
- **Related:**
  - `plans/follow-ups/socket-check-wake-without-window-event.md`: the same code. Its option B also starts a waiting try at the `online` event, which is option D here, so that fix closes this item too.
  - `plans/follow-ups/event-socket-connect-has-no-deadline.md`: the same code before a socket opens. Option C here keeps a failed try while offline, and option A there counts a connect that hangs as silent, so the two fixes must agree.
  - `plans/follow-ups/unchecked-event-socket-time-limit.md`: the same files, `src/app/socket-check.ts` and `src/app/event-socket.ts`.
- **Recommendation:** C. It is the smallest change that connects at the `online` event, and it stays in the shared event source.
- **Action:** ask the user, because a new connection at the `online` event adds behaviour that no requirement covers.
