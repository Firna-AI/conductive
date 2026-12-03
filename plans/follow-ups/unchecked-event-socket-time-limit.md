# Event sockets without checks run with no limit

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-01, the blocked wider fix of finding 6 of round 2 of the review of branch `calummoore/sandbox-concurrency-x8vk`, options C and E of its check.
- **Location:** `SocketCheck.frame` in `src/app/socket-check.ts:119-122`, where a socket without checks gets the mode `none` and stops all its timers, and the silent-socket count in `src/app/event-socket.ts`.
- **Reason:** a periodic new connection to an older Worker adds behaviour that no requirement covers, and the user reviews each new requirement.

- **Source:** Review. **Category:** Product bug.
- **Terms:**
  - **Event socket:** the WebSocket that carries the numbered chat and file events of one workspace to a tab.
  - **Older Worker:** a Worker version from before the connection checks, which still runs in a workspace object for minutes after the deploy that ships the checks, or after a rollback to such a version, as `docs/automatic-deploys.md:173-180` says.
- **Background:** A tab asks each event socket for checks. When the first message on the socket is the answer, the tab checks the socket about every 25 seconds. When the first message is anything else, the workspace runs an older Worker, and the tab sends no checks on that socket, as `docs/protocol/workspace-events.md` says.
- **Problem:** A socket without checks that dies later, with no close in the browser, stays open with no limit. This can happen only while an older Worker serves the workspace.
- **Impact if no action:** A tab can show old state until the browser closes the socket or the member reloads the page. Severity Medium, because the harm is a visible defect, and the likelihood Rare covers how seldom it happens.
- **Root question:** How long may a tab keep an event socket that does not answer checks?
- **Options:**
  - **A.** Change nothing. The case needs an older Worker and a dead connection at the same time. Effort: Small.
  - **B.** Replace each socket without checks after a fixed time, such as 5 minutes, the time that one deploy measured. The stream connects again after its last event, so no event gets lost. Add the timer where the mode becomes `none`. Cost: during the minutes of an older Worker, each tab replaces each event socket at that interval, and the workspace replays the events after each cursor. Effort: Small.
- **Left out:** A check frame to an older Worker, because an older Worker ignores every frame of a tab, so a missing answer cannot tell a dead connection from an older Worker. A read of the Worker version over HTTP, because during a deploy the read and the socket can reach different versions.
- **Wider fix:** B. It limits the time of every connection without checks, whatever detail fails.
- **Previous examples:** None found.
- **Related:**
  - `plans/follow-ups/event-socket-connect-has-no-deadline.md`: the same class, a socket state with no time limit, in the same timers of `SocketCheck`. One deadline rule can fix both.
  - `plans/follow-ups/reconnect-waits-after-network-returns.md` and `plans/follow-ups/socket-check-wake-without-window-event.md`: the same two files.
- **Recommendation:** A. The case needs an older Worker and a dead connection together, and B replays each stream every 5 minutes while an older Worker runs.
- **Action:** ask the user, because A and B have real trade-offs: B limits old state, and A avoids the replays, and B also adds behaviour that no requirement covers.
