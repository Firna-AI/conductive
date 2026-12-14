# The fetch step waits on lazy first reads

- **Severity:** Medium. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-14, from branch `calummoore/cloud-startup-slow-mkap`, its measurement of cold git on a new Boat cloud computer.
- **Location:** `worker/lifecycle/default-branch-command.ts:13-48` (`defaultBranchCommand`), `worker/lifecycle/fetch-branch-command.ts:3-22`, `worker/lifecycle/image-sources/native-command.ts:77-78` (the image fetch of every branch and tag).
- **Reason:** No option is clearly best: the gain of the cheapest one is not proven, another changes what members see, and the third depends on Boat.

- **Terms:**
  - **Lazy restore:** a new Boat cloud computer starts before its files are on its disk. Until the restore ends, FUSE layers serve `/home/user` and the system folders, and download each file on first read. Boat then reports `hydrated: true` on the sandbox.
  - **Ready:** the start phase in `worker/lifecycle/start-machine.ts:150-203` that waits until the provider reports the machine ready. It runs no guest command today.
- **Background:** The fetch step of a create runs right after ready: `git ls-remote origin`, then `git fetch` of the start and base branches. Git asks the `conductive-git-credential` program for a token, and that program calls the Worker. In production, from 7 to 14 December 2026, the fetch step of Boat creates took 11 s at the median and 27 s at p90, also with an image less than 1 hour old. On a cloud computer that had run for a while, `git ls-remote` took 0.47 s and the fetch 0.41 s.
- **Problem:** On 14 December 2026, a test on a new Boat cloud computer timed the local parts of the fetch at about 10.2 s cold and 0.5 s warm: program loads 3.2 s, first object reads 3.0 s, and the ref walk and connectivity check over 410 refs 3.8 s. The test had no GitHub token, so it did not time the GitHub round trips, the credential call, or the real pack.
- **Impact if no action:** Each Boat create keeps about 10 s of avoidable wait, at every image age.
- **Root question:** How can the fetch step stop waiting for files that the restore has not downloaded yet?
- **Options:**
  - **A.** As the first command after ready, read in parallel the git and `conductive` programs and each repository's `packed-refs`, `commit-graph`, and pack index files. Trace one real create before and after, because the gain on the real fetch is not proven. On 14 December 2026, Cal rejected read-ahead of git files for now, until a measurement confirms the cause. This measurement confirms lazy restore as the cause of the local fetch time. Effort: Small.
  - **B.** Make the image fetch in `native-command.ts` keep only the default-branch ref of each repository, and no tags. The fetch then walks a few refs, not the 410 of one repository or the 580 of another. Members lose the other remote branches and the tags until their next fetch. Effort: Small.
  - **C.** Ask Boat to restore a priority list of files first. It depends on the provider. Effort: Large.
- **Left out:** Waiting for `hydrated`, because hydration ended 197 s after ready. Changing nothing, because it fails the goal.
- **Wider fix:** C. A restore that brings the files of the first steps first removes this wait for every step.
- **Previous examples:** `plans/follow-ups/measure-runner-ready-start.md` found that the runner read the 322 MiB Claude program from a disk that was still downloading.
- **Related:**
  - `plans/follow-ups/measure-runner-ready-start.md`: the same cause. Its step to read the files at boot so that they download early is option A here.
  - `plans/follow-ups/old-disk-view-after-restore.md`: the same Boat restore. Its report to Boat can carry option C.
  - `plans/follow-ups/restored-git-index-full-reread.md`: the same restore. Its option C also needs Boat.
- **Recommendation:** A. It is the cheapest option, and members see no change. C protects the codebase best, but it depends on Boat.
- **Action:** ask the user, because option A is the read-ahead that Cal rejected for now on 14 December 2026, and only the user can say whether this measurement meets the condition.
