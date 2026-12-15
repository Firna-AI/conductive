# Dev fake gives wake chats to every session

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-02, from branch `calummoore/agent-waiting-indicator-7hve`, review round 1, item 5.
- **Location:** `src/chat/dev/dev-backend.ts:208`, `src/test-support/fake-workspace-routes.ts`, `src/test-support/recorded-wakes.ts`, `src/test-support/recorded-watches.ts`
- **Reason:** The problem is already on `main` and is not caused by the waiting-line branch, so its fix belongs on a separate branch.

- **Terms:**
  - **Dev fake:** the in-memory workspace routes under `src/test-support/` that `npm run dev` and the DOM tests use with recorded chats.
  - **Wake scenario:** a recorded chat, such as `wake-finished`, `wake-failed`, `wake-stopped`, `wake-other-workspace`, or `wake-during-turn`, that shows a session woken by a watched turn.
- **Background:** In each wake scenario, the session Address autocomplete (`FAKE_IDS.session`) hands work to the session Debounce the address lookups and watches its turn. The dev fake gives the same recorded chat to every open session of each listed workspace. The waiting-line branch fixed this for the three waiting scenarios only.
- **Problem:** In each wake scenario, the Debounce session also shows the hand-off and a wake that names itself. A probe of the fake on `main` found that notice in the history of the Debounce session. Also, `wake-finished`, `wake-stopped`, `wake-other-workspace`, and `wake-during-turn` end with `turn-3` running, but no session record names that turn. `runningAtEnd` in `fake-workspace-routes.ts` cannot fix this, because each record that it writes names `turn-1`. On the chat development page, `src/chat/dev/dev-backend.ts` also ignores the recorded session records, so a rename during `turn-3` sends a record that names no running turn and ends that turn early with no stop line. `dev-backend.ts` is at the 300-line limit, so a fix there needs a split.
- **Impact if no action:** The dev preview shows a wake in a session that set no watch, and a test that opens a session other than the caller gets wrong history.
- **Root question:** How does the dev fake give each recorded watch chat only to the session that set the watch?
- **Options:**
  - **A.** Give one owner to each watch scenario in a map that the type checker makes complete, with `FAKE_IDS.session` as the owner. Only the owner gets the recorded chat and its waits. End each of the four wake chats whose `turn-3` still runs with a recorded `session.updated` event that names that turn, as `wake-waiting-during-turn` does. Effort: Small.
  - **B.** Also give the watched session a running record while its watch waits, as the mockups show. Effort: Medium.
- **Left out:** Hiding the line in the app fails, because the protocol permits a watch of another turn of the same session, so the app must draw each wait of its record.
- **Wider fix:** A, because one owner map covers every current and future watch scenario.
- **Previous examples:** The waiting-line branch applied the same owner rule to `wake-waiting`, `wake-waiting-two`, and `wake-waiting-during-turn`.
- **Recommendation:** A. It removes the wrong chats for little work and matches the waiting scenarios.
- **Action:** fix after merge, apply A, because the problem is on `main` and outside the scope of the branch that found it.
