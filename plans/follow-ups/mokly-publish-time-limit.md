# The Mokly publish check stops at its time limit

- **Severity:** Medium. **Effort:** Medium. **Confidence:** Low. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-11-28, from the CI of pull request #706, branch `calummoore/remove-drag-to-merge-queue-p999`.
- **Location:** the `Mokly` check of the `mokly-ai` GitHub app, which runs `mokly publish --config mokly.config.json`; `mokly.config.json`; `docs/mockups/`.
- **Reason:** the cause is not known, and the time limit belongs to the Mokly cloud service, outside this repository.

- **Source:** CI. **Category:** Process.
- **Terms:**
  - **Mokly check:** the check that publishes the mockup catalogue of each commit to mokly.ai.
- **Background:** The `Mokly` check is not one of the checks that the `Protect main` ruleset requires. The local `npm run mockups:check` builds the same catalogue, 26038 files, and passes.
- **Problem:** The check ends with "Unable to publish" and "Publishing reached the time limit. Try again." after 15 minutes. It fails on `87f2f08e3` (pull request #706) and on the two newest `main` commits, `27d9595fe` and `3371d05f2`. The log stops during `mokly publish`, after the build starts. On 2026-11-30, pull request #705 upgraded Mokly to 0.23.0, which gives each cloud build attempt thirty minutes and adds 4 GiB of swap. The check on its commit `a2b0956b4` ran `mokly` 0.23.0 and still stopped, with the same message, after 30 minutes. On 2026-12-01, pull request #715 upgraded Mokly to 0.24.0, which streams the build output to disk, renders assembly views in parallel, and turns on swap in the cloud build template. The check on its commit `747a98a9e` ran `mokly` 0.24.0 and still stopped, with the same message, after 30 minutes. On that commit, a local `npm run mockups:check` took 34 minutes on 4 cores and built 26088 files. A local `npm run mockups:check` without a cache took 22 minutes 40 seconds on 4 cores and built 26017 files. `mokly publish` also takes `--base origin/main`, so it probably renders the base for the Changes view too. That part is not checked.
- **Impact if no action:** No pull request gets a published catalogue to review, and the red check hides a real mockup failure.
- **Root question:** How does the catalogue publish within the time limit of the Mokly service?
- **Options:**
  - **A.** Raise the publish time limit in the Mokly service again. Mokly 0.23.0 already raised it from 15 to 30 minutes, and the publish still did not end. Effort: Small, outside this repository.
  - **B.** Find what makes the publish slow, such as the number of pages or the upload, and make the catalogue or the Mokly publish faster. Effort: Medium.
  - **C.** Check whether pull request #705, which upgrades Mokly, changes the publish time. Done on 2026-11-30: with Mokly 0.23.0 the check still stops, now at 30 minutes. Done again on 2026-12-01: with Mokly 0.24.0 the check still stops at 30 minutes. Effort: Small.
- **Left out:** A rerun only, because the check fails on three commits in a row.
- **Wider fix:** None.
- **Previous examples:** None found.
- **Recommendation:** B. The doubled time limit was not enough, and the build speed changes of Mokly 0.24.0 were not enough either, so a higher limit alone may not end the failure. The first recommendation was C, then A, and C is now done.
- **Action:** ask the user, because the cause is not known and the time limit is a setting of a service outside this repository.
