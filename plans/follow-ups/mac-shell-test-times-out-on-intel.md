# Mac shell test times out on Intel

- **Severity:** Medium. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-01, from the CI of pull request #710, branch `calummoore/svg-preview-in-chat-b8nb`.
- **Location:** `desktop/tests/shell.spec.ts:19`, its `finally` block at `desktop/tests/shell.spec.ts:171-174`, `desktop/playwright.config.ts`, `.github/workflows/desktop-ci.yml`, `.github/workflows/desktop-mac-checks.yml`
- **Reason:** The failure did not come back on a rerun, so its source is not known, and the flaky-test rule of the `testing` skill waits for the user until a reproduction names the source. The test is also outside the diff of the branch that met it.

- **Terms:**
  - **Mac app:** the Electron app under `desktop/`. Its Playwright specs under `desktop/tests/` launch the app.
  - **Intel Mac check:** the job `mac / Mac app x64` of the workflow "Desktop" (`.github/workflows/desktop-ci.yml`), which calls "Mac app checks" (`.github/workflows/desktop-mac-checks.yml`). It runs on the GitHub-hosted `macos-15-intel` runner, because InstaBox, the provider of the hosted Mac runners of the other Mac jobs, has no Intel Macs.
  - **`test:electron`:** the step that runs `desktop/scripts/smoke.ts`, which launches the unpackaged build with `electron .` and runs the Playwright specs.
- **Background:** The test "the bundled app keeps one isolated window and restores its bounds and sign-in session" launches the app with a new profile, checks the window, signs in, closes the app, launches it again, and checks that the bounds and the session come back. `desktop/playwright.config.ts` gives each test 60 seconds, and each expect and action 15 seconds.
- **Problem:** In run 46664837002 of pull request #710, attempt 1 (job 142703824087), the step `test:electron` of the Intel Mac check failed in this test with "Test timeout of 60000ms exceeded", then "Worker teardown timeout of 60000ms exceeded". The other 17 tests of the step passed, and the earlier step `test:logic` passed its 172 tests. The next step, `test:packaged`, did not run. Attempt 2 of the failed job passed on the same commit. The branch changed no file under `desktop/`, and it was not behind `main`. Suspected sources, not checked: the slower Intel runner, where two launches and a sign-in take close to 60 seconds, or a hang in `electron?.close()` in the `finally` block, which the teardown timeout points to.
- **Impact if no action:** The Intel Mac check fails now and then on branches that do not touch the Mac app, and each failure costs a rerun.
- **Root question:** How does the shell test finish well within its time on the Intel runner, every time?
- **Options:**
  - **A.** Download the trace of the failed attempt from its artifact `desktop-evidence-x64` (ID 15496713075, kept until about 2026-12-15), at `desktop/dist/test-results/shell-the-bundled-app-keep-94bce--bounds-and-sign-in-session/trace.zip`. Find the step that waits, and fix that wait with an explicit readiness signal, or bound the close in the `finally` block. Effort: Medium.
  - **B.** Split the test into two specs, one for the window and one for the restored session, so that each launch has its own time. Effort: Medium. It does not explain a step that hangs.
  - **C.** Raise the time limit of this test in `desktop/playwright.config.ts` for the Intel runner. Effort: Small. The `testing` skill needs the user's approval for a raised time limit, and it can hide a hang.
- **Left out:** Retries in the Playwright configuration, because they hide the flake.
- **Wider fix:** None. The `testing` skill already gives the rules for flaky tests.
- **Previous examples:** Commit `17baddd2d`, "test(desktop): wait for the current window-control geometry", fixed an earlier wait in the same spec.
- **Related:**
  - `plans/follow-ups/desktop-download-preview-record-flake.md`: another flaky spec in the same `test:electron` step, with the same limits and the same kind of fix.
  - `plans/follow-ups/tests-time-out-under-machine-load.md`: the same suspected cause, fixed limits on a slow machine.
  - `plans/follow-ups/desktop-ci-dmg-detach-busy.md`: another flaky failure in the same Intel Mac job, in another step, with another cause.
- **Recommendation:** A. A trace names the slow step, and an explicit signal fixes it without a longer limit.
- **Action:** ask the user, because the source is not known until the trace or a reproduction names it, and the flaky-test rule then waits for the user.
