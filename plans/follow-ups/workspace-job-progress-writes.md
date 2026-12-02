# Workspace jobs rewrite unchanged records on each poll

- **Severity:** Low. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-02, from the review of branch `calummoore/branch-continue-time-xna3`, round 2, the wider fix of finding 9.
- **Location:** `RepositoryChangeJobs.save` in `worker/lifecycle/repository-change.ts` lines 136 to 142, and `WorkspaceContinue.save` in `worker/lifecycle/continue.ts`.
- **Reason:** the faster Continue change applied the direct fix to Continue only, and the shared fix reaches the repository change job, which has its own tests.

- **Source:** Review. **Category:** Performance.
- **Terms:**
  - **Workspace job:** a durable job of the workspace Durable Object that moves the workspace to a new branch: Continue (`worker/lifecycle/continue.ts`) or a repository change (`worker/lifecycle/repository-change.ts`).
  - **Saved reply:** the record under `continue:job:<id>` or the repository change job key that the result route reads by job ID.
- **Background:**
  - Each job keeps an active job record, which holds its progress, and a saved reply. A command poll calls `save` once each time.
  - The repository change `save` writes both records on every call (lines 140 to 141), also when a poll changed nothing. The fetch and move commands send their output to `/dev/null`, so a running poll normally changes no field.
  - The faster Continue change fixed this for Continue only: `save` no longer writes the saved reply, which only admission and completion write, and it writes the active job only when the merged job differs from the stored one. Continue polls a running command every 250 ms for its first 5 seconds.
  - Each write runs its own storage transaction with a fence read (`worker/members/receiver-storage.ts` line 34), inside the shared chat queue.
- **Problem:** The repository change writes two unchanged records on each command poll. Continue and the repository change keep two copies of the same write rules.
- **Impact if no action:** Extra storage writes in the chat queue during each repository change, and more if `plans/follow-ups/repository-change-step-gaps.md` gives it faster polls.
- **Root question:** How do all workspace jobs write their records only when a reader needs the change?
- **Options:**
  - **A.** Copy the Continue fix into `RepositoryChangeJobs.save`. Effort: Small.
  - **E.** Give workspace jobs shared storage operations for admission, progress, and completion. Progress writes the active job only when it changed. Completion writes the saved reply and clears the active job. Keep the reply format that older Workers read. Effort: Medium.
- **Left out:** A compare of the saved reply alone, because the reply then still changes on every save that changes its fields, and no reader needs it before completion.
- **Wider fix:** E, because each later workspace job gets the same rules.
- **Previous examples:** Commit `d7a8a0c97` added the write to both keys when one job shape served both purposes.
- **Related:** `plans/follow-ups/continue-step-records-lost-on-reset.md`: same code; the completion operation of E is where its durable copy fits. `plans/follow-ups/shared-branch-move-job.md`: its option A, one shared job, covers E. `plans/follow-ups/repository-change-step-gaps.md`: faster polls add writes.
- **Recommendation:** E. One set of operations keeps the write rules of both jobs the same.
- **Action:** fix after merge, apply E, because it reaches the repository change job outside the Continue change.
