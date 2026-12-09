# Each output event reads secrets in three trips

- **Severity:** Low. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-09, from branch `calummoore/instabox-sandbox-provider-2bkv`, finding 105, its wider fix of round 1 of its review.
- **Location:** `worker/lifecycle/output-secrets.ts`, `worker/secrets/grant-data.ts:34`, `worker/chat/runner-output.ts`
- **Reason:** The direct fix makes the environment reads one statement now, and the agent secrets read is outside the branch.

- **Terms:**
  - **Output filter:** Code that hides secret values in chat events, event labels, and service logs.
- **Background:** Each runner output event reads the running environment, the kept environments of earlier starts, and the agent secrets in `org_secrets`, in sequence. `secretCiphertexts` also runs a query when the list of secret IDs is empty.
- **Problem:** Each event waits for more than one D1 trip, from the Worker in its region to D1 in Western Europe.
- **Impact if no action:** Streamed agent output waits longer for each event.
- **Root question:** How does each output event get every secret value that it must hide in one database trip?
- **Options:**
  - **F.** Read the running environment, the kept environments, and the agent secrets in one `db.batch` in `runnerOutputSecretValues`, and skip the agent secrets read when no secret is in use. Effort: Medium.
  - **E.** Keep the values in the memory of the workspace object, and clear them at each recorded start. A missed clear leaves a new value unhidden. Effort: Medium.
- **Left out:** A cache across workspaces, because secrets belong to one org.
- **Wider fix:** F, because one batch leaves no second trip.
- **Previous examples:** Review finding 105 of branch `calummoore/instabox-sandbox-provider-2bkv`; `plans/follow-ups/org-routes-wait-for-sequential-checks.md`.
- **Recommendation:** F. It keeps the filter exact and removes the trips.
- **Action:** fix after merge, apply F, because it reaches the secrets code outside the branch.
