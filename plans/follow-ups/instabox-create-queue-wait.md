# Instabox waits 22 s before it boots

- **Severity:** Medium. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-14, from branch `calummoore/cloud-startup-slow-mkap`, its measurement of one Instabox create by hand.
- **Location:** `worker/sandbox/instabox/allocation.ts:114-145` (`createSandbox`), `worker/sandbox/instabox/operations.ts:18-38` (`awaitOperation`), `worker/sandbox/instabox/parsers.ts:49` and `:106-119` (`readMachine`, `readOperation`).
- **Reason:** The wait is inside Instabox, and each option needs more test machines on the provider account, contact with Instabox, or a new design.

- **Terms:**
  - **Operation:** an Instabox record of a slow change, such as a create. The Worker reads it with a long poll, `GET /v1/operations/{id}?wait=25s`, which Instabox holds until the operation changes, for at most 25 s.
  - **Environment write:** the three guest calls of `writeEnvironment` in `worker/sandbox/machine/environment.ts:26-72`, which write the workspace env file after each boot.
- **Background:** On Instabox, the Worker makes a new cloud computer in one call, `createSandbox`. On 14 December 2026, one production create spent 36.8 s in that call. A create by hand with the same calls took 37.5 s: the `POST /v1/machines` took 1.0 s, the operation wait 28.7 s, and the environment write 7.8 s. Only test orgs run on Instabox today, as `docs/protocol/workspaces-and-sandboxes.md:64-67` says.
- **Problem:** Instabox's own timestamps give 22.25 s from `queued` to the phase `booting`, 2.60 s to the machine's `readyAt`, and 4.24 s to `succeeded`. So 26.5 s of each create, 70 %, is Instabox time outside the boot, and the API does not say what fills it. Only one sample exists, and its snapshot was 1 hour old.
- **Impact if no action:** Each new Instabox workspace waits about 30 s for Instabox before any setup starts.
- **Root question:** How can a new Instabox computer be ready sooner, when most of the wait is inside Instabox?
- **Options:**
  - **A.** Change nothing until Instabox runs real orgs. Effort: Small.
  - **B.** Make three to five more timed creates, with a fresh and an older snapshot. Send Instabox the operation and request IDs, and ask what fills the 22 s and the 4.2 s. On 14 December 2026, Cal rejected a question to Instabox as the only fix for slow file reads, because its result is unknown. Here the question comes with more samples, and the samples alone show whether the wait repeats. Effort: Small.
  - **C.** Start the environment write when a read of the machine shows `readyAt`, not at `succeeded`. This can save up to 4.2 s. The Worker reads neither `readyAt` nor the operation phase today, and the operation carried no machine until `succeeded`. So C needs machine reads during the wait, parser changes, and a live test that an exec works before `succeeded`. Effort: Medium.
  - **D.** Keep a pool of ready machines for each org image. This can remove most of the 29 s. It costs idle machines, a refresh for each new image, and a new design. On 14 December 2026, Cal rejected a pool of booted sandboxes for Boat for now, until a measurement confirms the cause. Effort: Large.
- **Left out:** Shorter or more frequent long polls, because each poll already returned within 0.1 s of the change.
- **Wider fix:** None. The cost is in the provider, not in the code.
- **Previous examples:** None found.
- **Related:**
  - `plans/follow-ups/instabox-env-write-three-calls.md`: the same create. The two options C conflict: option C here starts the environment write earlier, and option C there removes it.
  - `plans/follow-ups/instabox-failed-create-retry.md`: the same create and its key. Its option B gives each retry of a failed create a new key and a new machine, so each such retry pays the queue wait again.
  - `plans/follow-ups/instabox-production-rollout.md`: the gain waits for real orgs on Instabox.
- **Recommendation:** B. It is cheap, and it shows whether C or D is worth its cost.
- **Action:** ask the user, because option B needs more machines on the provider account and contact with Instabox, which are actions outside the repository.
