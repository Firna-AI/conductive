# No test fixes the stop rule at a turn end

- **Severity:** Low. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-09, from pull request #731 (subagent progress), its Rust mutation report.
- **Location:** `crates/cnd-runner/src/engine/finish.rs:89-90`, in `Session::finish`. The engine tests are in `crates/cnd-runner/tests/engine/`.
- **Reason:** The line was on `main` before pull request #731, which only changed the code around it.

- **Terms:**
  - **Mutant:** a small change to the code that the tests should catch. The `Mutation report` workflow runs `cargo-mutants` on the changed functions of a pull request.
- **Background:** At the end of a turn, `Session::finish` computes `stopped` as `turn.control.stopped() || matches!(&end, End::Result(ProviderResultState::Stopped, _))`. A stopped turn ends each running tool call as Stopped, and the turn end says stopped. The control flag is set when a member presses Stop. The provider result is Stopped when the agent program reports an interrupted reply.
- **Problem:** The Rust mutation report of pull request #731 lists the mutant "replace `||` with `&&` in `Session::finish`" at line 90 as missed. With `&&`, a turn that a member stops ends as stopped only when the agent program also reports Stopped. No engine test fails, so no test fixes the case where only one of the two signals is set.
- **Impact if no action:** A later change can break the end state of a stopped turn, such as a Stop during a background wait where the program does not answer with a Stopped result, and no test catches it.
- **Root question:** How do the tests fix the end state of a turn that only one stop signal ends?
- **Options:**
  - **A.** Add two engine tests in `crates/cnd-runner/tests/engine/stop_tests.rs`. One sets only the control flag, with a done provider result, and asserts a stopped turn end and Stopped running calls. The other sends only a Stopped provider result, with no member Stop, and asserts the same. Effort: Small.
  - **B.** Do A. Also move the stop rule into a small pure function of the two signals with its own unit test. Effort: Small.
- **Left out:** Change nothing, because the end state of a stopped turn is visible to members. Only two approaches are real, because the goal is a test of one rule.
- **Wider fix:** None. The `Mutation report` workflow already finds such gaps on changed functions.
- **Previous examples:** None found.
- **Recommendation:** A. Two tests through the engine fix the visible behaviour without a refactor.
- **Action:** fix after merge, apply A, because the line is outside the scope of pull request #731.
