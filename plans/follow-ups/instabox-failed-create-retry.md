# Instabox start retries repeat a failed create

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-08, from branch `calummoore/instabox-sandbox-provider-2bkv`, the Instabox adapter work of the plan `plans/instabox-sandbox-provider.md`, its finding 2.
- **Location:** `worker/sandbox/instabox/allocation.ts:18-31` (`machineName`), `:72-78` (the create with its key), and `:128-141` (`cleanupAllocation`), `worker/sandbox/instabox/README.md:63-64`, `PROVIDER_RETRY_WINDOW_MS` in `worker/lifecycle/provider-retry.ts:4`, and the key of a start in `worker/lifecycle/start-machine.ts:104`
- **Reason:** Only test orgs run on the `instabox` account until Instabox names its region, as `docs/sandbox-provider-accounts.md:43-46` says, so a rare failed start costs little before the fix.

- **Terms:**
  - **Idempotency key:** the key that the app sends with each sandbox create, so that a lost reply does not make a second sandbox. Instabox keeps each `Idempotency-Key` for 7 days and returns the first reply again for the same key, as the Instabox docs say.
- **Background:** The Instabox adapter sends the app's own idempotency key of a start as the Instabox `Idempotency-Key` of `POST /v1/machines`. It keeps no D1 record of the create. A design call of the Instabox change, made on 4 December 2026, chose this. Its reason: the same key and the unique machine name already recover a lost reply. The key of a start is the attempt of its start job (`idempotencyKey: job.attempt` in `start-machine.ts:104`). The app retries a failed provider call of that start with the same key for up to 10 minutes (`PROVIDER_RETRY_WINDOW_MS`, 600,000 ms). The unique machine name is a digest of the account and the app's key (`machineName`). `cleanupAllocation` finds the machine of a create for cleanup by that name, or replays the same create with the same key.
- **Problem:** Instabox returns the same failure again for a key whose create operation failed, for example `no_capacity` (Instabox docs, errors page: "A create whose operation failed replays it for the same `Idempotency-Key`, so retry with a new key"). So every retry of the app repeats the first failure.
- **Impact if no action:** A short capacity gap at Instabox fails the whole start after 10 minutes, where a fresh create would work. The member's next Try again uses a new key and works.
- **Root question:** How does a retry after a failed Instabox create get a fresh attempt?
- **Options:**
  - **A.** Change nothing. The Instabox README records the limit. Effort: Small.
  - **B.** Store an attempt count for each app key in a D1 table. Send the Instabox key `<app key>-<attempt>`, and raise the attempt after a create operation that failed. Build the machine name from the same Instabox key, so that each attempt has its own name. `cleanupAllocation` then reads the current attempt and replays its key and name. A lost reply still recovers by the current attempt's key. Effort: Medium.
  - **C.** No table. Each retry tries the keys with a numbered suffix in order and takes the first one that did not fail. Each retry repeats the earlier keys, and a failed machine can be left behind. Effort: Medium.
- **Left out:** None.
- **Wider fix:** B, because each later failure kind gets a fresh attempt the same way.
- **Previous examples:** The E2B adapter keeps a D1 record of each create in the table `e2b_create_operations`, from `migrations/202611101110_e2b_provider_state.sql`. `worker/sandbox/e2b/create-data.ts` reads and writes it.
- **Related:**
  - `plans/follow-ups/instabox-production-rollout.md`: this item waits for that task. The **Reason** and the **Action** here rest on the fact that only test orgs run on `instabox`. Step 7 of that task ends that condition, so this item then needs a new reason to wait.
  - `plans/follow-ups/refused-setup-step-rejects-made-machine.md`: the same file and the replay of a create with the same key. A refused setup step after the machine exists marks the ledger row rejected.
  - `plans/follow-ups/instabox-create-queue-wait.md`: each retry with a new key pays the Instabox queue wait again.
- **Recommendation:** B. The key replay also replays a failure, so the key alone no longer gives a reason to avoid a D1 record.
- **Action:** fix after merge, apply B, because only test orgs use Instabox until the region is named.
