# Two socket servers repeat the same steps

- **Severity:** Low. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-09, from branch `calummoore/instabox-sandbox-provider-2bkv`, the check of finding 202 of round 1 of its review.
- **Location:** `crates/cnd-cli/src/runner_reload/server.rs:55-104`, `crates/cnd-services/src/socket/server.rs:37-68`
- **Reason:** The branch does not change `crates/cnd-services`.

- **Background:** The runner control socket of the memory resume and the services socket each make a private folder, check for a live server, remove a stale file, bind, set mode 0600, accept, and remove the file at shutdown.
- **Problem:** The same steps live in two places, and only one has tests of the stale file.
- **Impact if no action:** A fix in one server can miss the other.
- **Root question:** How do both socket servers share one tested set of steps?
- **Options:**
  - **B.** Move the steps into one helper that both servers call, and test it once. Effort: Medium.
- **Left out:** Tests of the socket modes in each server, because the start command already makes `/run/conductive` private, so the modes have no visible effect. Only one approach is real.
- **Wider fix:** B.
- **Previous examples:** The check of review finding 202 of branch `calummoore/instabox-sandbox-provider-2bkv`.
- **Recommendation:** B. It removes the copy.
- **Action:** fix after merge, apply B, because it reaches a crate outside the branch.
