# Instabox rollout in production

- **Severity:** Medium. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-12-09, from branch `calummoore/instabox-sandbox-provider-2bkv`, the post-merge tasks and the vendor blockers of its plan.
- **Location:** `docs/sandbox-provider-accounts.md`, `docs/protocol/provider-accounts.md`, `src/marketing/privacy.ts`
- **Reason:** The steps need the deployed change, a sandbox software release, and answers from Instabox.

- **Terms:**
  - **Weight:** the percent chance that a new org gets a given provider account. An operator sets it on the Providers tab of the operator section.
  - **Base snapshot:** the saved Instabox image that each new Instabox sandbox starts from. `image/instabox/build-snapshot.mjs` builds it, and the `baseSnapshotId` field of the `instabox` account names it.
- **Background:** The change adds Instabox as a third sandbox provider kind, with the account ID `instabox`. It ships at 0% weight, so no new org gets it by chance. Only test orgs run on it, through Create org or Switch account. The preview relay of each sandbox needs a newer release for Instabox previews in localhost mode, which answer 403 until then. The Regions rule of `docs/protocol/provider-accounts.md` keeps the weight at 0% until the Privacy page names the countries of the region.
- **Task:**
  1. Release the sandbox software that holds the relay fixes and the `conductive runner memory-resume` command of the change.
  2. Build a base snapshot with `node image/instabox/build-snapshot.mjs` on the app's Instabox account, as `image/instabox/README.md` says.
  3. Put the `instabox` entry, with `kind`, `apiKey`, and `baseSnapshotId`, in the production `SANDBOX_PROVIDER_ACCOUNTS` secret, as `docs/sandbox-provider-accounts.md` says. Keep its weight at 0%.
  4. Create a test org on `instabox`, and run a workspace through create, a memory stop, a resume, Restart, a preview, and Archive.
  5. Get these answers from Instabox in writing: consent that the app may run its users' code on its account; the countries of its hosts, saved memory, snapshots, and object storage, because the API has no region setting; the company, its data processing agreement, its subprocessors, and the protection of transfers from the UK; the limits, because its docs say 32 commands at once on one page and 256 on Builder on another; the thresholds of its abuse checks, which can lock a machine for 24 hours, and a review path; a security report and the support terms of the plan.
  6. When the answers allow it, name the countries and the transfer protection on the Privacy page, as the Regions rule says. Only then raise the weight of `instabox`.
- **Impact if no action:** No real org runs on Instabox, and the code of the change stays unused in production.
- **Needs:** The deployed change, a sandbox software release, the app's Instabox key, and the answers of Instabox.
- **Done when:** A test org passed the run of step 4 in production, and the weight of `instabox` is above 0% with the Privacy page naming the region, or a recorded decision keeps it at 0%.
