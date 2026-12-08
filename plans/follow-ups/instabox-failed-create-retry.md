# Instabox start retries repeat a failed create

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-08, from branch `calummoore/instabox-sandbox-provider-2bkv`, Milestone 5 of the Instabox provider plan, finding 2.
- **Location:** `worker/sandbox/instabox/allocation.ts`
- **Reason:** Only test orgs run on the `instabox` account until Instabox names its region, so a rare failed start costs little before the fix.

- **Terms:**
  - **Idempotency key:** the key that the app sends with each sandbox create, so that a lost reply does not make a second sandbox. Instabox keeps each `Idempotency-Key` for 7 days and returns the first reply again for the same key.
- **Background:** The Instabox adapter sends the app's own idempotency key of a start as the Instabox `Idempotency-Key` of `POST /v1/machines`. It keeps no D1 record of the create. A lost reply then recovers by the same key and the unique machine name. The app retries a failed start with the same key for up to 10 minutes.
- **Problem:** Instabox returns the same failure again for a key whose create operation failed, for example `no_capacity` (Instabox docs, errors page: "A create whose operation failed replays it for the same `Idempotency-Key`, so retry with a new key"). So every retry of the app repeats the first failure.
- **Impact if no action:** A short capacity gap at Instabox fails the whole start after 10 minutes, where a fresh create would work. The member's next Try again uses a new key and works.
- **Root question:** How does a retry after a failed Instabox create get a fresh attempt?
- **Options:**
  - **A.** Change nothing. The Instabox README records the limit. Effort: Small.
  - **B.** Store an attempt count for each app key in a D1 table. Send the Instabox key `<app key>-<attempt>`, and raise the attempt after a create operation that failed. A lost reply still recovers by the current attempt's key. Effort: Medium.
  - **C.** No table. Each retry tries the keys with a numbered suffix in order and takes the first one that did not fail. Each retry repeats the earlier keys, and a failed machine can be left behind. Effort: Medium.
- **Left out:** None.
- **Wider fix:** B, because each later failure kind gets a fresh attempt the same way.
- **Previous examples:** The E2B adapter keeps D1 create claims for the same reason.
- **Recommendation:** B. It is simple, and the reason to avoid a D1 record no longer holds.
- **Action:** fix after merge, apply B, because only test orgs use Instabox until the region is named.
