# The env helper exits 0 for an unknown kind

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-15, from branch `calummoore/start-speed-one-instabox-environment-alo4`, the finding check of review finding 2, outside its scope.
- **Location:** `worker/sandbox/machine/environment.py:126-140` (`main`), `worker/sandbox/e2b/file-write.py:17-28` (`operate`).
- **Reason:** The fall-through was on `main` before that branch, and its direct fix adds a new rejection, which the user must approve.

- **Source:** Review. **Category:** Product bug.
- **Terms:**
  - **Env helper:** the Python program `worker/sandbox/machine/environment.py`. The Worker runs it in a cloud computer to write the env file `/run/ascii-secrets/env.sh` and the preview ingress file.
  - **Helper kind:** the `kind` of the config of the env helper, such as `environment_prepare` or `environment_write`.
- **Background:**
  - The Worker runs the env helper for each step of an env write and for each preview alias. `main` picks the step by `config["kind"]`.
  - The Worker reads a clean exit 0 as a success, in `InstaboxGuest` of `worker/sandbox/instabox/process.ts` and in `executePython` of `worker/sandbox/e2b/process.ts`. It maps each other exit to `ProviderError('unavailable', 503)`.
  - A start retries an `unavailable` provider call until its time limit of 10 minutes, at `worker/lifecycle/start-allocation.ts:142-151` and `worker/lifecycle/start-provider-retry.ts:48-62`.
- **Problem:** For a config with `temporary`, `main` does nothing and exits 0 when it does not know the kind. So a dropped or renamed kind looks like a successful write to the Worker. A config without `temporary`, such as that of `preview_ingress`, already fails with `KeyError` at line 130.
- **Impact if no action:** A mismatch between the Worker and the helper gives a cloud computer with no new env file and no error. Programs then start with old values or with none.
- **Root question:** How does a mismatch between the Worker and the env helper fail loudly?
- **Options:**
  - **A.** Make `main` raise for a kind that it does not know, so the call exits non-zero. `main` of `image/e2b/port-relay.py` already rejects an unknown command this way. The Worker then gets `unavailable`, so each start retries for up to 10 minutes before it fails. It adds a new rejection, so the user must approve it. Effort: Small.
  - **B.** Keep `main` as it is, and catch a mismatch in tests that run the shipped helper, as option B of `plans/follow-ups/provider-fakes-copy-env-helper-kinds.md` proposes. A mismatch then fails a test before a merge, not a start. Effort: Large.
  - **C.** Apply A to `operate` of `worker/sandbox/e2b/file-write.py` too, which has the same fall-through. Effort: Small.
- **Left out:** A check of the kind in the Worker, because the Worker builds each kind itself, and the helper is the side that can differ.
- **Wider fix:** B for the env helper. It covers the env kinds of both fakes, and the `file_write_*` copies of the E2B fake stay.
- **Previous examples:** `operate` in `worker/sandbox/e2b/file-write.py:17-28` also exits 0 for a kind that it does not know.
- **Related:** `plans/follow-ups/provider-fakes-copy-env-helper-kinds.md`: the same code. Its tests find a mismatch before a merge, and A makes a mismatch fail at run time.
- **Recommendation:** A. A mismatch then fails the start with an error, not with a missing env file. B best protects the codebase, because it finds a mismatch before a merge.
- **Action:** decide after merge, because option A adds a new rejection, which the user must approve.
