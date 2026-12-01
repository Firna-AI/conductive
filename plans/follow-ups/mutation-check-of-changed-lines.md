# New code can ship without an effective test

- **Severity:** Medium. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-11-09, from round 2 finding 6 of the review of branch `calummoore/tab-drag-and-drop`, as the blocked wider fix of that finding. Extended on 2026-11-20 with finding 10 of review round 2 of branch `calummoore/sandbox-start-issue-secrets-q3is`: the same class in the Rust crates. Extended on 2026-11-24 with finding 3 of review round 1 of branch `calummoore/auto-scroll-final-message-knfd`: two scroll rules of the Explain popover.
- **Location:** `package.json`, the `check` script. `.github/workflows/ci.yml`, the job that runs it. `src/chat/components/row-scroll.ts`, the tab row scroll behaviour. `src/chat/components/TabRow.dom.test.tsx`, its regression tests.
- **Reason:** The proposed work adds a gate or a CI step, which the user decides.

- **Terms:**
  - **Mutation run:** a tool, such as StrykerJS with its Vitest runner, changes one line of the code at a time and runs the tests. A change that no test catches is a mutant that survives.
- **Background:**
  - The `testing` skill asks for a test that can fail for each new requirement. The author proves it by breaking the code by hand.
  - Three cases passed review without such a test. The first is the failure path in `plans/follow-ups/list-failure-test.md`. The other two are the scroll of the shown tab into view and the scroll during a drag near an end. Both live in `src/chat/components/row-scroll.ts`. For the drag case, all 598 web app tests passed with the `useEdgeScroll` call removed.
  - The tests of the web app run in Vitest with happy-dom. Each case was fixed with a direct test.
- **Problem:** No check finds requirement code that no test protects. A reviewer finds it only by chance.
- **Impact if no action:** A later change can break a requirement while every test passes.
- **Root question:** How does the gate show requirement code that no test protects?
- **Options:**
  - **A.** Keep the rule of the `testing` skill and the review. Effort: Small.
  - **B.** Run a mutation run in CI over the lines that each pull request changes, and fail under a score limit. It needs a new dev dependency, a long CI step, and triage of mutants that change nothing. Effort: Large.
  - **C.** Report the score of a mutation run on each pull request, with no limit. The review reads it. It adds a CI step but no gate. Effort: Medium.
- **Left out:** A coverage limit, because a line that a test runs can still have no assertion that fails when it breaks.
- **Wider fix:** B, a detection fix for the class.
- **Previous examples:** `plans/follow-ups/list-failure-test.md`, and both scroll behaviours in `src/chat/components/row-scroll.ts`. `src/chat/components/TabRow.dom.test.tsx` now tests both behaviours directly. On 2026-11-20, branch `calummoore/sandbox-start-issue-secrets-q3is` added a stall test for the part repair in `crates/cnd-cli/src/update/_tests_/repair_tests.rs`. Its first form passed when the time share of a part came from the whole 60-second limit, which `cargo-mutants` would show. So the class also reaches the Cargo workspace, and a mutation run there needs a Rust tool such as `cargo-mutants`. On 2026-11-24, the final review of branch `calummoore/object-memory-runner-report-limits-0m1g` found four more cases by hand mutation: no test caught a cut of the runner scan to 1,000 changes, a Worker receipt that refuses a counted empty tree delta or drops a zero count, a disabled check of omitted totals across report parts, and a `??` to `||` change in the app tree model. Round 8 of the same review found two more: no test caught a refresh group split by bytes or a full tree at exactly 512 operations, and a Worker check of omitted Changes totals that compares only their presence. On 2026-11-24, branch `calummoore/auto-scroll-final-message-knfd` added the answer top of the Explain popover. All 37 related tests still passed with the guard for a reader higher up removed from `answerTop` in `src/chat/components/reading-place.ts`, and with a forced scroll for an answer that fits. `src/chat/explain/PopoverAnswerTop.dom.test.tsx` now tests both cases directly. A second review of the same branch found one more: all 59 related tests still passed with the answer selector `newestAnswer` in `src/shared/transcript/turn-work.ts` changed to give only the last agent message. The same file now tests an answer of two messages. On 2026-12-01, disabling the `assistant.completed` branch of `isWakeUpAnswer` in `worker/chat/session-wake-up-answers.ts` left every test passing. The replay test also sent a finished end that named the same wake-up. `worker/chat/session-wake-up-replay.test.ts` now also pairs the saved answer with a stopped end and catches the mutation.
- **Related:** `plans/follow-ups/raised-constant-weakens-tests.md` has a shared wider fix. Its option C, a mutation run over the code that reads each changed constant, is a form of option B here. A run over the changed lines alone misses that class.
- **Recommendation:** C. It shows the unprotected lines to the review at a medium cost, without a gate that fails on mutants that change nothing. B best protects the codebase.
- **Action:** ask the user, because B adds a gate, and C adds a CI step that the user should weigh.
- **Answer:** On 9 November 2026, the user chose to keep this work as a follow-up item for a later change, and to merge the change that found it without it. No option is chosen yet, so the item still needs a decision.
