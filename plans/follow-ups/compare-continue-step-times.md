# Compare Continue step times after the speed change

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** Yes.
- **Kind:** Post-merge task.
- **Added:** 2026-12-03, from the post-merge task of the faster Continue plan, branch `calummoore/branch-continue-time-xna3`.
- **Location:** the D1 table `job_steps`, rows with `job_kind = 'continue'`.
- **Reason:** the records start only when the change deploys, so the comparison needs some days of real runs.

- **Terms:**
  - **Continue:** the action that moves a workspace to a new branch after its pull request merged.
  - **Step records:** rows in the D1 table `job_steps` with the begin and the end of each phase of a job, as `docs/protocol/step-timing.md` says. For Continue, the steps are its phases: `verify`, `resume`, `check`, `fetch`, `move`, and `publish`.
- **Background:**
  - On 1 December 2026, Cal chose to make Continue faster and to record its step times (faster-Continue decision C). On 3 December 2026, Cal chose one pull request for all parts, so no production records exist from before the speed change.
  - The baseline is a measurement on one cloud computer with the Conductive repository (1,395 commits on `main`): the old full fetch into an empty stage took 5.9 seconds and 53 MB. The new fetch from a copy 40 commits behind took 1.6 seconds and 7.3 MB. Before the change, each of about seven steps also waited 1 second for the next alarm.
  - The records hold the job ID, the org ID, the workspace ID, the times, the outcome, and the Worker version, and no branch or repository name. The cron deletes them after 90 days.
- **Task:** After at least 10 Continue runs or 7 days after the deploy, read the `continue` rows of `job_steps` with SQL. Give the median and the slowest length of each step, and of the whole job, with and without a `resume` step. Compare the `fetch` step with the 5.9-second baseline, and the gaps between steps with the old 1-second wait. Report the result to Cal.
- **Impact if no action:** Nobody knows how much the change shortened real runs, or whether a step is still slow.
- **Needs:** The deployed change and read access to the production D1 database.
- **Done when:** Cal has the report with the step lengths of real runs.
