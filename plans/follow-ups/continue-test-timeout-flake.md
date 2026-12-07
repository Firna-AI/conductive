# Continue test can time out under load

- **Severity:** Medium. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-02, from branch `calummoore/agent-waiting-indicator-7hve`, gate run of review fix round 1.
- **Location:** `worker/lifecycle/continue.test.ts`
- **Reason:** The flake is on `main` and has no link to the branch that saw it, so its fix belongs on a separate branch.

- **Terms:**
  - **Continue:** the move of a workspace to a new branch or task; `worker/lifecycle/continue.test.ts` tests its failure paths in native Worker jobs.
- **Background:** One test, "keeps the branch and chat unchanged when the move fails and expires its fetch credential scope", runs six independent native Worker jobs, one per exit code, under the standard 15-second test timeout.
- **Problem:** Under load, the test fails with `Error: Test timed out in 15000ms`, followed by fixture reset errors for an active Durable Object reference and a closed socket. It failed in one complete gate run and in two targeted runs on 2 December 2026, then passed 3 of 3 runs both with and without the branch changes. A timing trace showed that most of its time goes to advancing the six jobs.
- **Impact if no action:** The complete gate and CI fail now and then for a reason that has no link to the change under test.
- **Root question:** How does the Continue failure test stay within the test timeout under normal gate load?
- **Options:**
  - **A.** Run each exit code as its own test with a fresh fixture, with the same assertions. A probe split took at most 2.7 s per case. Effort: Small.
  - **B.** Keep one test and share one fixture across the six exit codes, with a reset between them. Effort: Small.
- **Left out:** A longer timeout hides slow jobs, and the `testing` skill rejects it.
- **Wider fix:** None, because the `testing` skill already says to keep each test to one case.
- **Previous examples:** None found.
- **Recommendation:** A. It keeps each assertion and gives each case its own time budget.
- **Action:** fix after merge, apply A, because the flake is on `main` and outside the scope of the branch that found it.
