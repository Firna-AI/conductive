# Measure the fetch step after the image change

- **Severity:** Medium. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-12-15, from branch `calummoore/start-speed-image-keeps-only-the-default-rxc7`, the post-merge task of its plan.
- **Location:** `worker/lifecycle/image-sources/native-command.ts:79-113` (`finalizeSourceCommand`), `worker/lifecycle/fetch-branch-command.ts:7`, and `worker/lifecycle/default-branch-command.ts:31` (the `git ls-remote origin` of the fetch step).
- **Reason:** The measurement needs the deployed change and a build or a refresh of each Boat org image after the deploy.

- **Terms:**
  - **Boat:** a sandbox provider of the app. On Boat, a new cloud computer has a lazy restore.
  - **Lazy restore:** a new cloud computer starts before its files are on its disk, and it downloads each file on its first read.
  - **Fetch step:** the step of a create, right after the cloud computer is ready, that runs `git ls-remote origin` and then fetches the start and base branches of the new workspace. Its start step label is "Fetching the default branch" for a create from the default branch with no base branch, and "Fetching <branch> of <repository>" for other creates.
  - **Job step records:** the timed steps of each job, in the D1 table `job_steps`, as `docs/protocol/step-timing.md` says. The fetch step of a create has `job_kind='create'` and `step='fetch'`. The records hold no provider and no branch.
- **Background:**
  - From 7 to 14 December 2026, the fetch step of Boat creates took 11 s at the median and 27 s at p90 in production, also with an org image less than 1 hour old.
  - On 14 December 2026, a test on a new Boat cloud computer timed the local parts of the fetch at about 10.2 s cold and 0.5 s warm: program loads 3.2 s, first object reads 3.0 s, and the ref walk and the connectivity check over 410 refs 3.8 s. That test had no GitHub token.
  - On 15 December 2026, Cal chose that the org image keeps only the default-branch ref of each repository, and no tags. The import step of each build and refresh now deletes the other remote-tracking branches and the tags, and the fetch step fetches with `--no-tags`. A read-ahead of the Git files and a restore order on Boat stayed rejected until a measurement shows that they are needed.
  - The change can remove only about 3.8 s of the 10.2 s. `git ls-remote origin` still lists every ref of GitHub.
  - A local test with a cold page cache, on a copy of the Firna-AI/conductive repository with 580 refs, took 0.13 s to 0.20 s for a fetch of `main` with 580 refs, and 0.05 s to 0.06 s with 3 refs. A local disk does not show the cost of a lazy restore.
  - New workspaces get every branch and tag of an older org image until a build or a refresh replaces that image. The daily timer refreshes each image with an active admin within 24 hours, as `docs/protocol/org-image.md` says.
  - An image that a refresh made from an older image still holds the objects of every branch, until Git prunes them. A first build holds only the default-branch history.
- **Related:** `plans/follow-ups/install-script-refs-before-save.md`: options B, D, E, and F of that item change the refs that new workspaces of a build image hold, so they change what this measurement sees.
- **Task:** After the deploy, wait one day, so that the daily timer refreshes each Boat org image. Then read the fetch steps of Boat creates in `job_steps` for at least one week. Join them with `workspace_creation_plans` or `workspaces` for the provider account and the start branch. Compare the median and the p90 with 11 s and 27 s. Split creates from the default branch from creates from another start branch, because such a create now downloads the commits of its branch that the default branch lacks, and the split depends on the history of the image.
- **Impact if no action:** Nobody learns whether the change removed the wait, or whether a read-ahead of the Git files or a restore order on Boat is still needed.
- **Needs:** the deployed change, a refreshed org image on Boat, and read access to the production D1 database.
- **Done when:** A new follow-up item, or the pull request that deletes this item, gives the median and the p90 of the fetch step of Boat creates for one week after the refreshes, next to 11 s and 27 s, with the split by start branch, so that Cal can decide on the read-ahead and the restore order.
