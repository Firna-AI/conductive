# Instabox rollout in production

- **Severity:** Medium. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-12-09, from branch `calummoore/instabox-sandbox-provider-2bkv`, the post-merge tasks and the vendor blockers of its plan.
- **Location:** `docs/deployment/provider-settings-and-keys.md`, `docs/sandbox-provider-accounts.md:50-53` and its section "Before a real org runs on Instabox" at line 218, `image/instabox/build-snapshot.mjs`, `image/instabox/README.md`, `src/marketing/privacy.ts`, and `src/marketing/legal-pages.md`.
- **Reason:** The work waits for the deploy of the build fix, a dedicated Instabox key for the Worker, and the written answers from Instabox.

- **Terms:**
  - **Weight:** the percent chance that a new org gets a given provider account. An operator sets it on the Providers tab of the operator section.
  - **Base snapshot:** the saved Instabox image that starts new org image builds. `image/instabox/build-snapshot.mjs` builds it. The `baseSnapshotId` field of the `instabox` account names it.
  - **Test org:** an org that holds no data of a real user, such as an org that an operator makes for a check. The Regions rule of `docs/protocol/provider-accounts.md` lets only test orgs run on `instabox` until step 7. On 13 December 2026, Cal answered that the org "Internal Tools" counts as a test org.
- **Background:**
  - Conductive added the Instabox provider with the account ID `instabox`. The 10 December 2026 production deploy published the relay fixes for localhost previews and the `conductive runner memory-resume` command.
  - The Instabox API reported snapshot `sn_agrfl4ryr43b2ohr7sv5ja4spu` ready that day. Cal chose separate key secrets and readable settings on 10 December 2026.
  - After the account is configured, an operator can use Create org or Switch account to put a test org on it.
  - The Regions rule of `docs/protocol/provider-accounts.md` keeps the weight at 0% until the Privacy page names the countries of the region. Until then, the rule allows only test orgs on `instabox`, also after a switch. Step 7 ends that condition.
  - On 13 December 2026, an agent session reported these production changes. It added the `instabox` entry with the base snapshot above to `SANDBOX_PROVIDER_SETTINGS`. It set `SANDBOX_PROVIDER_KEY_INSTABOX` to a temporary key, for testing only.
  - On 13 December 2026, the temporary key was the value of the org secret "instabox" in the workspace secrets of Conductive. Step 3 replaces it with a dedicated key, set directly in Cloudflare.
  - On the same day, a switch build of the org "Internal Tools" to `instabox` failed in its snapshot step. The org stayed on `boat`.
  - The cause: the org image build failed on a stopped build machine, and the Instabox save stops the machine cold before it saves the disks. The fix in `worker/lifecycle/image-build-steps.ts` accepts a stopped machine once the build has a snapshot name, and the publish step reads no machine.
- **Related:**
  - `plans/follow-ups/e2b-production-account.md`: the same settings variable and the same Privacy changes. It edits `SANDBOX_PROVIDER_SETTINGS` too. Keep the other account's entries whenever you edit it. Step 7 of both items also edits "Transfers to other countries" in `src/marketing/privacy.ts`, the effective date of the Privacy page, and the sources of `src/marketing/legal-pages.md`. Keep the text of the other provider when you edit them.
  - `plans/follow-ups/instabox-failed-create-retry.md`: work that waits for this task. Its **Reason** and **Action** rest on the fact that only test orgs run on `instabox`. Step 7 ends that condition, so that item then needs a new reason to wait.
  - `plans/follow-ups/internal-tools-image-after-deploy.md`: the same org. It tracks the failed builds of "Internal Tools" and the same `image_build_failed` warning. On 13 December 2026, a switch build of "Internal Tools" to `instabox` failed. On 13 December 2026, Cal answered that it counts as a test org, so step 4 can switch it again. A good switch build of "Internal Tools" then meets the **Done when** of that item.
  - `plans/follow-ups/legal-page-date-rule.md`: work that depends on its answer. Step 7 sets the date of the Privacy page by hand. With option D of that item, step 7 sets no date.
  - `plans/follow-ups/cloud-provider-transfer-agreement.md`: the same section. Both items edit "Transfers to other countries" in `src/marketing/privacy.ts`, for the protection of transfers from the UK. Keep the text of the other provider when you edit the section.
  - `plans/follow-ups/provider-switch-deployed-smoke-test.md`: the same check. It tests Switch account on production with `e2b`. Step 4 can run its checks for `instabox` too.
  - `plans/follow-ups/key-replace-check-after-revoke.md`: the same sequence. That item adds a check after the revocation to "Replace a key" in `docs/deployment/provider-settings-and-keys.md`. Steps 3 and 5 follow that sequence. When that item changes the guide first, run its new check after the revocation in step 5.
  - `plans/follow-ups/build-free-storage-live-check.md`: work that waits for this task. Its Instabox check needs a good build on an Instabox test org, so it waits for step 4.
  - `plans/follow-ups/services-production-smoke.md`: the same check. It runs the same idle stop and resume on an Instabox test workspace as step 5.
  - `plans/follow-ups/providers-tab-doc-three-accounts.md`: the same screen. Steps 3 and 7 use the Providers tab with three accounts, whose weight fields that item states in the protocol doc.
  - `plans/follow-ups/instabox-create-queue-wait.md` and `plans/follow-ups/instabox-env-write-three-calls.md`: their gains wait for real orgs on Instabox.
- **Task:**
  1. Check that the Deploy workflow passed for commit `d2acc0bb9`, "feat(sandbox): separate provider keys from settings (#738)", of 13 December 2026.
  2. Confirm that the current base snapshot in "The current base snapshot" of `image/instabox/README.md` is ready in the app's Instabox account:
     - Read a key of that Instabox org into the shell with `read -s`, so that it stays out of the shell history. Then read the snapshot with `GET https://api.instabox.sh/v1/snapshots/<baseSnapshotId>` and the header `X-API-Key`. The Worker uses the same route, in `worker/sandbox/instabox/routes.ts:38-43`.

       ```sh
       read -rs INSTABOX_API_KEY
       export INSTABOX_API_KEY
       printf 'X-API-Key: %s\n' "$INSTABOX_API_KEY" | curl -sS -H @- "https://api.instabox.sh/v1/snapshots/<baseSnapshotId>"
       ```

     - The snapshot is ready when the reply has `"status": "ready"`. The Worker reads the same field, with the values `ready`, `pending`, and `failed`, in `readSnapshot` of `worker/sandbox/instabox/parsers.ts`.

     When the snapshot is not ready or does not exist, build a new snapshot:
     - Install the runner packages with `npm ci --prefix runner`, and use Node 24. `image/instabox/README.md:29-30` and `image/developer-scripts.md:13` say that the build needs them.
     - Keep `INSTABOX_API_KEY` in the process environment, as above. `image/instabox/README.md` says to put no key in a command, a file, `.env`, or `.dev.vars`.
     - Run `node image/instabox/build-snapshot.mjs`. It prints the new snapshot ID.
     - Put the new ID in the `baseSnapshotId` field of the `instabox` entry of `SANDBOX_PROVIDER_SETTINGS`.
     - Put the new ID in "The current base snapshot" of `image/instabox/README.md`.

     At the end of this step, remove the key from the shell with `unset INSTABOX_API_KEY`.
  3. The `instabox` entry of `SANDBOX_PROVIDER_SETTINGS` exists since 13 December 2026, as the Background says. Replace the temporary key with a dedicated key. Follow the sequence [Replace a key](../../docs/deployment/provider-settings-and-keys.md#replace-a-key) in `docs/deployment/provider-settings-and-keys.md`, with the changes below:
     - Make a dedicated API key in the Instabox org that holds the snapshot.
     - Use your own computer to set it directly in Cloudflare as `SANDBOX_PROVIDER_KEY_INSTABOX`. Follow "Set the inputs in Cloudflare" in the same guide.
     - When you edit `SANDBOX_PROVIDER_SETTINGS` or `SANDBOX_PROVIDER_ACCOUNTS`, keep each other entry. Each write replaces the whole value. On 13 December 2026, `SANDBOX_PROVIDER_ACCOUNTS` held the live `e2b` account.
     - Check that the Providers tab of the operator section lists `instabox` at 0%. The Providers tab reads only the Worker inputs and D1, so this check does not test the key.
     - Do not revoke the temporary key in this step. The switch build of step 4 and the workspace start of step 5 are the check of the sequence. Step 5 revokes the temporary key after its workspace start succeeds.
     - The order differs from the guide because no build on `instabox` can succeed before the build fix deploys, so the guide's check can run only in step 5.
  4. After the deploy of the build fix, switch a test org to `instabox` with Switch account. Use "Internal Tools", which counts as a test org, as the Terms say. A new org that you make for this check with Create org on `boat` also works. The build fix keeps its name: the commit title "fix(builds): publish an org image after its save stops the machine". It is commit `5dd1827b0` of branch `calummoore/instabox-sandbox-provider-v3-3gk9`.
     - The pull request of that branch gets the same title. So the squash commit on `main` has that title too, with the pull request number at its end, but another commit ID. Find the fix on `main` by its title.
     - As a second way, find the merged pull request of branch `calummoore/instabox-sandbox-provider-v3-3gk9` on GitHub.
     - Check that the switch build succeeds and that the org then runs on `instabox`.
     - Read D1 with `npx wrangler d1 execute DB --remote --config wrangler.jsonc --command "<query>"`. Use only `SELECT` queries, so that the check stays read-only.
     - Find the org ID in `orgs`: `SELECT id FROM orgs WHERE name = '<org name>'`.
     - Find the build ID in the column `build_id` of the switch, in `org_provider_switches`: `SELECT id, state, build_id FROM org_provider_switches WHERE org_id = '<org ID>' ORDER BY requested_at DESC LIMIT 1`. As a second way, take the newest row of `image_builds` of the org on the account: `SELECT id, state, snapshot_name FROM image_builds WHERE org_id = '<org ID>' AND provider_account = 'instabox' ORDER BY started_at DESC LIMIT 1`.
     - In `job_steps`, read the column `outcome` of the row with `job_id` equal to the build ID and `step` equal to `phase:publish`. It must be `done`.
     - In `instabox_snapshots`, read the columns `state` and `snapshot_id` of the row with `provider_account` equal to `instabox` and `name` equal to the build's `image_builds.snapshot_name`. The state must be `ready`, and the snapshot ID must not be null.
     - When the build fails, read the `image_build_failed` warning in the Worker logs and the `phase:snapshot` step in `job_steps`. Then stop the rollout.
  5. Use a test org on `instabox`: the org of step 4, or a new test org from Create org. Do these steps:
     - Start a workspace.
     - When the workspace start succeeds, revoke the temporary key, as "Revoke a superseded key" in `docs/deployment/provider-settings-and-keys.md` says. Check for other uses of the key, and give each use its own working key. Then revoke the temporary key at Instabox. The rest of this step then runs with only the dedicated key valid.
     - When the workspace start fails, do not revoke the temporary key. Stop the rollout.
     - After a program starts, wait for the idle stop time with no workspace activity or running turn. The idle stop time is the value on the Settings tab of the operator section, 30 minutes by default, as `docs/protocol/stop-and-resume.md` says.
     - Resume the workspace and check that the program continues. Then check Restart, a port preview, and Archive.
     - After the revocation, these calls are the only check that the Worker uses the dedicated key. When a call fails after the revocation, such as the idle stop, the resume, or Restart, make a working key in the Instabox org at once. Set it as `SANDBOX_PROVIDER_KEY_INSTABOX`, as "Set the inputs in Cloudflare" in `docs/deployment/provider-settings-and-keys.md` says. Then stop the rollout.
  6. Get these answers from Instabox in writing: consent that the app may run its users' code on its account; the countries of its hosts, saved memory, snapshots, and object storage, because the API has no region setting; the company, its data processing agreement, its subprocessors, and the protection of transfers from the UK; the limits, because its docs say 32 commands at once on one page and 256 on Builder on another; the thresholds of its abuse checks, which can lock a machine for 24 hours, and a review path; a security report and the support terms of the plan.
  7. When the answers allow it, name the countries and the transfer protection in "Transfers to other countries" in `src/marketing/privacy.ts`. Set the effective date at the top of the Privacy page, in the `lead` text of `src/marketing/privacy.ts`, to the date of the change. Update the sources of `src/marketing/legal-pages.md` with the sources of the new facts. In the same change, update the two parts of `docs/sandbox-provider-accounts.md` that then become wrong:
     - Lines 50-53 say that Instabox names no region, and that the `instabox` account needs the steps of Regions after Instabox names its region. Replace them with the countries that Instabox named.
     - The section "Before a real org runs on Instabox", at line 218, keeps the weight at 0% and allows only test orgs until these steps end. Record that the steps are done, or remove the section.

     Only then raise the weight of `instabox`.
- **Impact if no action:** No real org runs on Instabox, and the code of the change stays unused in production.
- **Needs:** The deployed Worker with separate provider keys, the deploy of the build fix of step 4, a ready base snapshot, and a dedicated Instabox key for the Worker. The tester needs admin access to the Instabox org, to make the dedicated key and to revoke the temporary key. The tester also needs access to the production Worker settings, the app's operator section, the Worker logs, and read access to the production D1 database. Real orgs also need the answers from Instabox.
- **Done when:** A test org passed the switch build of step 4 in production. A test org on `instabox`, the same one or another, passed the run of step 5. The weight of `instabox` is above 0% with the Privacy page naming the region, or a recorded decision keeps it at 0%.
