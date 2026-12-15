# Each output event reads secrets in two trips

- **Severity:** Low. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-09, from branch `calummoore/instabox-sandbox-provider-2bkv`, finding 105, its wider fix of round 1 of its review.
- **Location:** `worker/chat/runner-output.ts:24-32`, `worker/lifecycle/output-secrets.ts`, `worker/lifecycle/start-environment.ts:62-80`, `worker/secrets/output-values.ts:34`, `worker/secrets/grant-data.ts:34`
- **Reason:** The read of the agent secrets is code outside the branch, and the branch already made the environment reads one statement.

- **Terms:**
  - **Output filter:** Code that hides secret values in chat events, event labels, and service logs.
  - **D1:** The SQL database of the app, in Western Europe. Each read from the Worker is one network trip.
- **Background:** `runnerOutputSecretValues` in `runner-output.ts` runs for each runner output event. `runnerOutputLabelFilter` (`runner-output.ts:35-41`) also calls it for the labels of the tree and Changes reads, through `worker/files/list-reads.ts:55`. It first calls `runningOutputSecrets`, which reads the running environment and the kept environments of earlier starts with one `UNION` statement in `outputEnvironments`. Then it calls `agentOutputSecrets`, which reads the used agent secrets from `org_secrets` with `secretCiphertexts`. `secretCiphertexts` runs its query also when the list of secret IDs is empty.
- **Problem:** Each output event waits for two D1 trips in sequence, from the Worker in its region to D1 in Western Europe. The two awaits are at `worker/chat/runner-output.ts:30-31`.
- **Impact if no action:** Streamed agent output waits longer for each event.
- **Root question:** How does each output event get every secret value that it must hide in one database trip?
- **Options:**
  - **F.** Read the running environment, the kept environments, and the agent secrets in one `db.batch` in `runnerOutputSecretValues`. Skip the agent secrets read when no secret is in use. Cost: `runningOutputSecrets` and `agentOutputSecrets` must expose their statements, so that one caller can batch them. Effort: Medium.
  - **E.** Keep the values in the memory of the workspace object, and clear them at each recorded start. A missed clear leaves a new value unhidden. Effort: Medium.
- **Left out:**
  - The direct fixes of the review, one `UNION` statement or one batch for the running and the kept environments. The branch applied the `UNION` statement. This item keeps the letters E and F that the review gave its wider options.
  - A cache across workspaces, because secrets belong to one org.
- **Wider fix:** F, because one batch leaves no second trip.
- **Previous examples:** `outputEnvironments` in `worker/lifecycle/start-environment.ts`, with its test `hides the secret values of every start since the last cold boot` in `worker/lifecycle/memory-data.test.ts`, once read the two environment tables in two statements. `plans/follow-ups/org-routes-wait-for-sequential-checks.md` records the same class of sequential D1 trips.
- **Related:**
  - `plans/follow-ups/org-routes-wait-for-sequential-checks.md`, the same class of sequential D1 trips in other routes.
  - `plans/follow-ups/diff-and-file-labels-miss-used-secrets.md` and `plans/follow-ups/open-tab-labels-miss-new-secrets.md`: the same code, the readers of the secret values of the output filters. No options conflict. Make the second change on top of the first.
- **Recommendation:** F. It keeps the filter exact and removes the second trip.
- **Action:** fix after merge, apply F, because it reaches the secrets code outside the branch.
