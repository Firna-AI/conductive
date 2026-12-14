# A retried create merges its request step

- **Severity:** Low. **Likelihood:** Rare. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-14, from branch `calummoore/cloud-startup-slow-mkap`, review round 1, the check of its first finding.
- **Location:** `worker/lifecycle/start-record-patches.ts:72-102` (`computerPatches`, the `request-started` and `request-ended` marks), `worker/lifecycle/start-record-buffer.ts:71-84` (`mergeStep`), `worker/lifecycle/job-steps.ts:102-109` (the D1 upsert of `job_steps`), `worker/lifecycle/timed-provider.ts:17-22` (`request`).
- **Reason:** The problem was on `main` before the branch, and it costs only the timing rows that operators read.

- **Terms:**
  - **Job step records:** the D1 table `job_steps`, with one row for each step of each build, refresh, create, and resume. Only operators and agents read it, as `docs/protocol/step-timing.md` says.
  - **Record meta:** the object `StartRecordMeta` in `worker/lifecycle/start-record-buffer.ts` that the workspace object keeps for the running start job. Its `requests` field counts the create and resume requests of the job.
- **Background:** Each start job records the step `computer:request`, from the begin of a create or resume request to its reply. A create can answer 503 and the next run of the same job calls it again, with the same job ID. For example, the Instabox `createSandbox` in `worker/sandbox/instabox/allocation.ts` answers 503 after three long polls, or while the machine is not ready yet. The buffer merge and the D1 upsert keep the first begin, the latest end, and the newest outcome of a step.
- **Problem:** So one `computer:request` row of a retried create spans the first call, the wait before the retry, and the later call. An in-memory check of the real merge saved two short calls 6 s apart as one row of 6,100 ms. The part steps `computer:request:<part>` already get a number for each later request, such as `computer:request:boot:2`, through `partStep` in `worker/lifecycle/start-record-patches.ts`.
- **Impact if no action:** Operators who read `computer:request` of a retried create see one long request. They cannot tell the calls from the wait between them.
- **Root question:** How can the request step of a retried create show each call apart?
- **Options:**
  - **A.** Give each later request of a start its own `computer:request:<number>` and `computer:boot:<number>` steps, with the `requests` count of the record meta. End the row of a request that throws as `failed`, as the part steps do, because `request` in `timed-provider.ts` marks the end only on success. Update the step list in `docs/protocol/step-timing.md`. Risk: a query with `step LIKE 'computer:request:%'` for the part steps then also gets the numbered request rows. Effort: Small.
  - **B.** Change nothing, and say in `docs/protocol/step-timing.md` that `computer:request` spans every call of a retried create. Effort: Small.
- **Left out:** A new table with one row for each call, because the previous Worker writes `job_steps` with `ON CONFLICT (job_id, step)`, so a new key needs a new table with its own 90-day deletion and org purge.
- **Wider fix:** None. Builds keep one `computer:request` row across their retries through `openBuildStepStatement` in `worker/lifecycle/job-steps.ts:48-63`, and a start that goes back from `ready` to `machine` merges its `phase:machine` rows. Each needs its own change.
- **Previous examples:** `partStep` in `worker/lifecycle/start-record-patches.ts` fixed the same merge for the part steps.
- **Related:**
  - `plans/follow-ups/start-record-batch-failure.md`: the same code in `start-record-patches.ts` and `start-record-buffer.ts`.
  - `plans/follow-ups/continue-step-records-lost-on-reset.md`: the same merge through `patchSteps` and `job-steps.ts`.
  - `plans/follow-ups/late-build-phase-opens-steps.md`: the build step writer that keeps one build `computer:request` row across retries.
  - `plans/follow-ups/cleanup-create-shifts-start-steps.md`: the `requests` count also counts the `create` of an allocation cleanup. Option A here numbers `computer:request` with that count, so that fix must come first.
  - `plans/follow-ups/start-record-parts-for-image-builds.md`: both change the retry bullet in `docs/protocol/step-timing.md`. Its option B adds numbered retry rows for builds.
- **Recommendation:** A. The count already exists, so the change is small and makes the request rows of a start true, once `plans/follow-ups/cleanup-create-shifts-start-steps.md` keeps cleanup requests out of the count.
- **Action:** decide after merge, because option A changes the step list of `docs/protocol/step-timing.md`, which Cal chose on 18 November 2026 and on 14 December 2026, so the user must choose.
