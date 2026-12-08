# Repository notice promises a repository after a switch build

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-08, from branch `calummoore/set-sandbox-provider-jnfp`, review finding 1.
- **Location:** `repositoryWaitOf` in `src/app/repository-changes.ts:14-21`, and `readBuildHistory` in `worker/lifecycle/build-data.ts`.
- **Reason:** Every fix adds a field to the builds reply that no requirement covers, or changes a requirement, so the user must choose.

- **Terms:**
  - **Switch build:** the build of the org image on a new provider account that an operator's Switch account starts. Members see it on the Cloud computer tab as any build.
  - **Waiting repository:** a repository that the org chose and that the org image does not hold yet. `changes.addedRepositories` of the builds reply lists it.
  - **Repository notice:** the notice on the Repositories and Cloud computer tabs that says when a waiting repository is ready. A note in New workspace says the same.
  - **Added build:** a build that starts by itself after a build ends, when an admin added repositories during that build.
- **Background:** `repositoryWaitOf` picks the words of the repository notice from the newest build of kind `build`. When that build runs and a repository waits, the words are "<name> is ready after the build" and "Ready after the build". A switch build copies the repositories of the last good image, and it never gets an added build, as "The switch build" in `docs/protocol/switch-account.md` says.
- **Problem:** Members now see switch builds, so a running switch build is the newest build. When a repository already waits, for example after a failed build, the notice says that the repository is ready after the build. The switch build does not add it, and no build adds it after the switch.
- **Screenshot:** The Cloud computer tab of an org whose switch build runs while a repository waits after a failed build. A box marks the notice title "<name> is ready after the build".
- **Impact if no action:** Members wait up to 60 minutes for a repository that the build never adds. Then the notice says "ready after the next build", and an admin must start a build.
- **Root question:** When no build that runs or follows will add a waiting repository, what does the notice say, and what makes it true?
- **Options:**
  - **A.** Add an optional field to each build of the builds reply that marks a build that does not take the saved changes, such as a switch build. `repositoryWaitOf` then does not count such a build as a build that runs, but the card still shows it as the newest build. Add this rule to "The repository notice" in `docs/protocol/org-image-repositories.md`. Older copies of the Mac app ignore the field and keep the wrong words. Effort: Medium.
  - **B.** Give a switch build an added build when a repository waits, as after an add during any build. This changes the rule that a switch build gets no added build. After a failed build, it also reruns by itself saved settings that just failed, which decision 12 avoids. Effort: Medium.
  - **C.** Let the Worker decide how the saved changes wait, from the inputs of the running job and its added-build rule, and return that state in `changes`. No app then works it out from the builds. Older copies of the Mac app still work it out themselves. Effort: Large.
- **Left out:** Change nothing, because members keep reading a wrong time. A guess in the app from today's reply, because the reply holds no inputs and no mark of a switch build. The inputs of each build in the reply alone, because a normal build also lacks a repository that an admin adds during it, so the app still needs a mark.
- **Wider fix:** C. The Worker then holds every fact that decides the wait, so a new kind of build cannot make the app wrong.
- **Previous examples:** `b25d8e0d3` (#188) set the rule that a refresh never counts as a build that runs, because a refresh adds no repository.
- **Recommendation:** A. It makes the words true in the current app with one optional field, and it keeps every rule of the switch build.
- **Action:** ask the user, because the recommended option adds a field to the builds reply that no requirement covers, and the other options change a requirement.
