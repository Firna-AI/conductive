# Instabox rollout in production

- **Severity:** Medium. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-12-09, from branch `calummoore/instabox-sandbox-provider-2bkv`, the post-merge tasks and the vendor blockers of its plan.
- **Location:** `docs/deployment/provider-settings-and-keys.md`, `docs/sandbox-provider-accounts.md`, `image/instabox/build-snapshot.mjs`, and `src/marketing/privacy.ts`.
- **Reason:** Adding `instabox` needs the deployed Worker that reads `SANDBOX_PROVIDER_SETTINGS` and `SANDBOX_PROVIDER_KEY_INSTABOX`.
- **Related:** `plans/follow-ups/e2b-production-account.md` edits the same settings variable. Keep the other account's entries whenever you edit it.

- **Terms:**
  - **Weight:** the percent chance that a new org gets a given provider account. An operator sets it on the Providers tab of the operator section.
  - **Base snapshot:** the saved Instabox image that starts new org image builds. `image/instabox/build-snapshot.mjs` builds it. The `baseSnapshotId` field of the `instabox` account names it.
- **Background:** Conductive added the Instabox provider with the account ID `instabox`. The 10 December 2026 production deploy published the relay fixes for localhost previews and the `conductive runner memory-resume` command. The Instabox API reported snapshot `sn_agrfl4ryr43b2ohr7sv5ja4spu` ready that day. Cal chose separate key secrets and readable settings on 10 December 2026. After the account is configured, an operator can use Create org or Switch account to put a test org on it. The Regions rule of `docs/protocol/provider-accounts.md` keeps the weight at 0% until the Privacy page names the countries of the region.
- **Task:**
  1. Check that the Deploy workflow passed for the commit that added separate provider keys.
  2. Confirm that the current base snapshot from `image/instabox/README.md` is ready in the app's Instabox account. Build a new snapshot with `node image/instabox/build-snapshot.mjs` if the current one is unavailable.
  3. Make a new API key in the Instabox org that holds the snapshot. Use your own computer to set it directly in Cloudflare as `SANDBOX_PROVIDER_KEY_INSTABOX`. Add the `instabox` entry with `kind` and `baseSnapshotId` to the Text variable `SANDBOX_PROVIDER_SETTINGS`. Follow "Set the inputs in Cloudflare" in `docs/deployment/provider-settings-and-keys.md`. Keep the other entries of that variable. Each write to `SANDBOX_PROVIDER_ACCOUNTS` replaces the whole value, which holds the live `e2b` account. Use the new bindings for Instabox. Check that the Providers tab lists `instabox` at 0%.
  4. Create a test org on `instabox` and start a workspace. After a program starts, wait for the configured idle stop time with no workspace activity or running turn. Resume the workspace and check that the program continues. Then check Restart, a port preview, and Archive.
  5. Get these answers from Instabox in writing: consent that the app may run its users' code on its account; the countries of its hosts, saved memory, snapshots, and object storage, because the API has no region setting; the company, its data processing agreement, its subprocessors, and the protection of transfers from the UK; the limits, because its docs say 32 commands at once on one page and 256 on Builder on another; the thresholds of its abuse checks, which can lock a machine for 24 hours, and a review path; a security report and the support terms of the plan.
  6. When the answers allow it, name the countries and the transfer protection in "Transfers to other countries" in `src/marketing/privacy.ts`. Update the effective date and the sources in `src/marketing/legal-pages.md`. Only then raise the weight of `instabox`.
- **Impact if no action:** No real org runs on Instabox, and the code of the change stays unused in production.
- **Needs:** The deployed Worker with separate provider keys, a ready base snapshot, and an Instabox key for the Worker. The tester needs access to the production Worker settings and the app's operator section. Real orgs also need the answers from Instabox.
- **Done when:** A test org passed the run of step 4 in production, and the weight of `instabox` is above 0% with the Privacy page naming the region, or a recorded decision keeps it at 0%.
