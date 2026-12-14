# Which jobs record the parts of a create

- **Severity:** Medium. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-14, from branch `calummoore/cloud-startup-slow-mkap`, review round 2, finding 6.
- **Location:** `docs/protocol/step-timing.md` (the bullets on the parts of a create request and on retries), `worker/sandbox/instabox/README.md` (the sentence "The job step records save each part"), `worker/lifecycle/image-allocation.ts:39` (`createResource` of builds and refreshes), `worker/lifecycle/build-step-data.ts:15`.
- **Reason:** The protocol and the code disagree on a requirement, and the user decision that set it names no job.

- **Terms:**
  - **Job step records:** the D1 table `job_steps`, with one row for each step of each build, refresh, create, and resume. Only operators and agents read it.
  - **Image build** and **image refresh:** the jobs that prepare and update the org image, the saved snapshot that every new cloud computer of an org starts from.
- **Background:** On 14 December 2026, Cal chose to add the parts of a create request to the job step records (start-speed decision 2B in `docs/protocol/step-timing.md`). The code passes a `CreateObserver` only from the timed provider of a workspace start. Instabox reports five parts: `snapshot`, `dispatch`, `boot`, `disk`, and `environment`. Builds and refreshes also create a cloud computer, through `createResource` in `image-allocation.ts`. The org-image coordinator runs in the same object class with the timed env (`worker/chat/workspace-integration.ts:217-222`), so a build's `create` gets the observer too. But `StartJobRecords.begin` finds no start job and discards the run timer (`worker/lifecycle/start-job-records.ts:150-170`), so the part marks are lost. Build records open only `computer:request` and `computer:boot`. No parts for builds was a design call of 14 December 2026 by the agent of branch `calummoore/cloud-startup-slow-mkap`, not by the user, with the reason that other callers, such as builds, stay as they are.
- **Problem:** The protocol bullets on create parts and on retries sit under the rule for "each build, refresh, create, and resume", and they name no job. So the doc says that builds and refreshes record parts, and they record none. The Instabox README sentence "The job step records save each part" has the same gap.
- **Impact if no action:** Operators can look for part timings of image builds that the database does not hold.
- **Root question:** Which jobs must record the parts of their cloud computer create request?
- **Options:**
  - **A.** Say that the rule applies to workspace creates and resumes. Name builds and refreshes as the rejected alternative, with the reason: a workspace start is what members wait for, and builds stay as they are. Scope the retry bullet and the Instabox README sentence the same way. Effort: Small.
  - **B.** Record the parts and their retries for builds and refreshes too. Builds need a place to keep the part marks of their runs and to write numbered part rows through the build step writer `openBuildStepStatement` in `worker/lifecycle/job-steps.ts:49-63`. Effort: Medium.
  - **C.** Keep the rule for every job, and say beside "Disk retention restarts and software image builds get no records yet" that builds and refreshes record no parts yet. Keep B as a later decision. Effort: Small.
  - **D.** Pass the part observer at the shared allocation call `createSandboxResource`, which starts and builds both use, and let the caller own the request number. This also fixes `plans/follow-ups/cleanup-create-shifts-start-steps.md`. Effort: Large.
- **Left out:** Removing the part timing, because it fails the start measurement. Changing nothing, because the doc then contradicts the code. A provider log outside the job step records, because start-speed decision 2B put the parts in those records.
- **Wider fix:** None. The documentation skill already requires a doc to match the code. D is the wider form of B.
- **Previous examples:** `docs/protocol/step-timing.md` already scopes the records for disk retention restarts, with `plans/follow-ups/disk-restart-step-records.md`.
- **Related:**
  - `plans/follow-ups/cleanup-create-shifts-start-steps.md`: option D here also fixes it. Under A or C, the two stay independent.
  - `plans/follow-ups/retried-create-request-step-merges.md`: both change the retry bullet in `docs/protocol/step-timing.md`.
  - `plans/follow-ups/disk-restart-step-records.md`: option C here edits the sentence on disk retention restarts that its option B also changes.
  - `plans/follow-ups/late-build-phase-opens-steps.md`: option B here extends `openBuildStepStatement`, which its option A also changes.
- **Recommendation:** A. It matches the goal of the start measurement and the scope that the code has, at the smallest cost. D protects the codebase best if build part timings are wanted now.
- **Action:** ask the user, because the protocol and the code disagree on a requirement, and start-speed decision 2B names no job.
