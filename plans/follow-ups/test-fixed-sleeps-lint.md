# Tests can still wait with fixed sleeps

- **Severity:** Low. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-11-13, option E of finding 11 in review round 1 of the branch `calummoore/porto-6ebg` (the terminal control-mode bridge).
- **Location:** `eslint.config.js`, `runner/src/restore-end.test.ts`.
- **Reason:** it adds a lint rule, which the always-on rules leave to the user.

- **Background:** Review round 1 found seven fixed sleeps in the terminal bridge tests, from 300 ms to 8 seconds. The branch replaced them with waits on tmux state. `runner/src/restore-end.test.ts` still has three 50 ms sleeps.
- **Problem:** A fixed sleep makes a test slow, and it can pass or fail on timing instead of on the behaviour.
- **Impact if no action:** New tests can add fixed sleeps again.
- **Root question:** How does the repository keep fixed sleeps out of tests?
- **Options:**
  - **A.** Change nothing, and rely on review. Effort: Small.
  - **B.** Add a `no-restricted-syntax` rule for test files that rejects an awaited `new Promise` around a `setTimeout` above 0 ms, with an `ESLint.lintText` test of the rule, as the `testing` skill describes. Replace the three sleeps of `runner/src/restore-end.test.ts`. Effort: Medium.
- **Left out:** A rule for all code, because production code can need a delay.
- **Wider fix:** B.
- **Previous examples:** Finding 11 of review round 1 of the branch `calummoore/porto-6ebg`.
- **Related:** `plans/follow-ups/hand-written-chat-store-lint.md` and `plans/follow-ups/polling-wait-deadline-lint.md`: options that conflict. Option B of each also adds a `no-restricted-syntax` rule for test files in `eslint.config.js`. In flat config, a later block with the same rule for the same files replaces the earlier selectors. The comment at `eslint.config.js:94` says this for `no-restricted-imports`. So one `no-restricted-syntax` block for test files must hold the selectors of all three items. Cal chose the lint of `hand-written-chat-store-lint.md` on 28 November 2026.
- **Recommendation:** B. It keeps the class out at a small cost.
- **Action:** ask the user, because it adds a lint rule.
