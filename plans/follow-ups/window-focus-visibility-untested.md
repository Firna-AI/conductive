# No test fires the focus and visibility listeners

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-01, from the finding checks of branch `calummoore/sandbox-concurrency-x8vk`.
- **Location:** `windowFocus` at `src/app/services.ts:144` and `windowVisibility` at `src/app/services.ts:159`, which `createLiveServices` passes on at `src/app/live-services.ts:51` and `:56`.
- **Reason:** the branch that found the gap uses only `windowVisibility(target).get` for its socket check, which its own test covers. The refresh on focus and the `visible` store of the app are a separate purpose.

- **Source:** Review. **Category:** Test.
- **Background:** `windowFocus` calls its listener when the window gets the focus or the page shows again, and the app reads its data again then. `windowVisibility` says whether the page shows, and its `subscribe` tells a part when that changes. Each case of `src/app/live-services.test.ts` calls both helpers through `createLiveServices`. `src/app/services.test.ts` tests the sibling helpers `windowInput` (line 19) and the window keys (line 50) directly.
- **Problem:** No test fires the `focus` or `visibilitychange` listener of `windowFocus`, or the listener of `visible.subscribe`. No test reads `visible.get()` on a hidden page. happy-dom 21.0.4 always gives `visibilityState` "visible" for a document with a window, so such a case must stub that getter.
- **Impact if no action:** A removed `focus` or `visibilitychange` listener passes the gate, and the app then stops reading its data again when a member returns to the tab.
- **Root question:** How do the tests show that the app reacts to the focus and the show of the page?
- **Options:**
  - **A.** Add direct cases to `src/app/services.test.ts`, as for `windowInput`: dispatch `focus` and `visibilitychange`, and stub `visibilityState` to "hidden" for one read. Effort: Small.
- **Left out:** A case through `createLiveServices`, because the sibling helpers already have direct cases in `src/app/services.test.ts`, and a direct case is the lowest level that fails. Only one real approach exists.
- **Wider fix:** None. The `testing` skill already asks for a test of each requirement at the lowest level that fails.
- **Previous examples:** The case "checks an answered event socket when the window goes back online and when the page shows again" in `src/app/live-services.test.ts` fires the listeners of the socket check.
- **Related:** `plans/follow-ups/focus-listener-called-twice.md`: the same `windowFocus`. One return fires both `focus` and `visibilitychange`, so a new case sees two calls, which that item records.
- **Recommendation:** A. It catches a removed listener of each helper at the lowest level.
- **Action:** fix after merge, apply A, because the helpers serve a purpose outside the branch that found the gap.
