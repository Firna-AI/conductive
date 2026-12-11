# Mokly check refuses the 0.27.0 catalogue upload

- **Severity:** Medium. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-11, from `calummoore/merge-queue-session-selection-zaeq` (pull request #739), from its CI.
- **Location:** `package.json`, `package-lock.json`, `mokly.config.json`
- **Reason:** The fix changes the Mokly catalogue service in the separate `mokly-cloud` repository and needs its deploy, which a member must approve.

- **Terms:**
  - **Mokly check:** the GitHub check named `Mokly`, which the Mokly GitHub App adds to each commit. It builds the mockup catalogue of `docs/mockups/` and uploads it to the Mokly catalogue service at `mokly.ai`.
  - **Mokly catalogue service:** the server that stores the uploaded catalogue builds. Its code lives in the `mokly-cloud` repository. Its publication checks live in `crates/mkc-publications/` there.
- **Background:** The Mokly check runs `mokly publish --config mokly.config.json --repository github.com/Firna-AI/conductive --base origin/main` with the `mokly` program from `node_modules`. The program renders the catalogue, compares it with `origin/main`, and uploads the result. No ruleset requires the Mokly check, and `Complete gate` does not wait for it.
- **Problem:** Since commit `4954d9d57` on `main` (`chore(main): release 0.40.0 (#725)`), the Mokly check fails with the title "Unable to publish". The `mokly` program reports version `0.27.0`. It renders the catalogue and the changes, then the upload fails with this text: `[mokly/upload-unsupported-version] The catalogue service does not support this Mokly version. Update the service and try again.` The same failure shows on `4954d9d57` on `main` and on the open pull requests #737, #738, and #739. The four `main` commits before `4954d9d57` show "Catalogue published.".
- **Impact if no action:** No pull request gets a catalogue to review on `mokly.ai`, and each pull request shows a red Mokly check.
- **Root question:** How does the Mokly check upload catalogues again?
- **Options:**
  - **A.** Update the Mokly catalogue service so that it accepts uploads from Mokly 0.27.0, and deploy it. The version floor and the refusal live in `crates/mkc-publications/src/preflight.rs` and `crates/mkc-publications/src/error.rs` of `mokly-cloud`. Then rerun the Mokly check of an open pull request. Effort: Small.
  - **B.** Pin the `mokly` package of this repository back to the last version that the service accepts, until the service updates. Cost: the mockup build loses the changes of the newer Mokly, and the pin must go later. Effort: Small.
- **Left out:** Mark the Mokly check as not required. It is already not required, and it still gives no catalogue.
- **Wider fix:** None. The service and the program release together, and their own release process owns that order.
- **Previous examples:** None found.
- **Recommendation:** A. The error text asks for a service update, and a pin would hold this repository on an older Mokly.
- **Action:** ask the user, because the fix changes and deploys a shared production service outside this repository.
