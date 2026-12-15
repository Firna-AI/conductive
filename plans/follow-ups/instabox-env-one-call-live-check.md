# Live-check the one-call Instabox env write

- **Severity:** Medium. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-12-15, from branch `calummoore/start-speed-one-instabox-environment-alo4`, the post-merge task of its plan.
- **Location:** `worker/sandbox/machine/environment.py` (`write` and `elevate`), `worker/sandbox/instabox/environment.ts`, `worker/sandbox/instabox/process.ts` (`executeWithInput`), `image/instabox/live-check.md`, `image/instabox/live-basics.ts:200-221`, `image/instabox/live-probe.py:126-134`.
- **Reason:** The check needs the `instabox` key, the base snapshot ID, and a real machine, which the branch did not have.

- **Terms:**
  - **Env file:** `/run/ascii-secrets/env.sh` in the cloud computer. It holds the org env vars and the workspace token as `export` lines, with mode 0600, in a memory folder.
  - **Guest call:** a call that runs inside the machine, an exec or a file read. On Instabox each one costs about 2 seconds.
- **Background:**
  - The branch above makes Instabox write the env file in one guest call, not three. The call runs the shared env helper as the machine's user, with the values on its command input. The helper runs its root `environment_prepare` and `environment_commit` steps through `sudo -n` from its own process, with no input. It writes the protected temporary file as the user. The config of the call holds the helper source, so the call sends about 5 KB more.
  - Worker tests use a fake Instabox, which never runs the shipped helper, as `plans/follow-ups/provider-fakes-copy-env-helper-kinds.md` says. A local root smoke test ran the shipped launcher and helper through `sudo -n` on a cloud computer, in a private mount namespace. No check ran on a real Instabox machine.
  - The live check drives the real Instabox adapter from a local checkout against a real Instabox account. It does not need the deployed Worker.
  - `plans/follow-ups/env-input-limit-boundary-test.md` pins the 1 MiB input limit in tests. No check has confirmed on a real machine that Instabox accepts an input of exactly 1 MiB.
  - Only test orgs run on Instabox. Steps 4 and 5 of `plans/follow-ups/instabox-production-rollout.md` set up such an org and start and resume one of its workspaces. `plans/follow-ups/live-check-steps-own-pass-conditions.md` covers the step list of the live check guide.
- **Task:**
  1. After the merge, run `node image/live-check.mjs --provider=instabox` from the merged code, with `LIVE_INSTABOX_PAUSE_MINUTES=1`, as `image/instabox/live-check.md` says.
  2. Check that the `environment` step passes. Its conditions are in `image/instabox/live-basics.ts:200-221` and `image/instabox/live-probe.py:126-134`: the env file holds the current value, with mode 0600 and the owner UID 1000, and the ingress file is read-only, owned by root, and names the machine.
  3. Check that the `coldCycle` step passes. Its resume writes the env file again.
  4. After the deploy, compare the job step records of one Instabox create of a test org before and after the change, in the D1 tables `job_runs` and `job_steps`, as `docs/protocol/step-timing.md` says. The records time the whole create, so the create must be about 5 seconds shorter. When the records also hold the parts of a create, the `environment` part must be near one guest call, about 2.5 seconds.
- **Impact if no action:** A difference between the real template and the local smoke test shows only as failed creates and resumes of the test orgs on Instabox. Examples are the `PATH` that the helper's own `sudo` call sees, or a limit of Instabox on the size of one command.
- **Needs:** The merged code, the `instabox` key in `LIVE_INSTABOX_KEY`, and the base snapshot ID in `LIVE_INSTABOX_SNAPSHOT_ID`. Step 4 also needs the deployed change, an Instabox test org, and read access to the production D1.
- **Done when:** The `environment` and `coldCycle` steps pass, and one Instabox create is about 5 seconds shorter than before the change.
