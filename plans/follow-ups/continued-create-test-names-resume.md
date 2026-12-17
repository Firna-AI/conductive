# A records test names a resume job create

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-14, from branch `calummoore/cloud-startup-slow-mkap`, review round 2, the check of finding 4.
- **Location:** `worker/lifecycle/start-record-send.test.ts:196-199`.
- **Reason:** The test is on `main`, and its wrong name changes no assertion.

- **Background:** The test "gives a continued create its own records and closes the steps of the try that it replaces" builds `const create: WorkspaceStartJob = { ...job, kind: 'resume' }`. The base `job` of its fixture already has `kind: 'resume'`, because a create job in the `machine` phase needs an `admission` value. Only a create job gets a `commandAttempt` in production (`worker/members/creation-checkpoint.ts:35-56`, `worker/lifecycle/archive-begin.ts:42-49`), so the test's resume job with a command attempt is a state that production never makes.
- **Problem:** The variable and the test name say "create", but the job is a resume job, and the `kind: 'resume'` override repeats the base value.
- **Impact if no action:** A reader can think that the test covers a create job.
- **Root question:** How should the test name its job so that a reader sees what it covers?
- **Options:**
  - **A.** Rename the variable to `first`, drop the repeated override, and say in the test name that it uses a resume job as a stand-in for a continued create. Effort: Small.
  - **B.** Build a real create job with an `admission` value. It adds about 35 lines of data that no code under test reads. Effort: Small.
- **Left out:** A third approach is not real: the test either keeps its resume job under a true name or gets a real create job.
- **Wider fix:** None. The naming is local to one test.
- **Previous examples:** `worker/lifecycle/start-record-parts.test.ts` also uses a resume job, with a comment that says why.
- **Recommendation:** A. The records do not branch on the job kind, so a true name is enough.
- **Action:** fix after merge, apply A, because the problem is outside the scope of the branch that found it.
