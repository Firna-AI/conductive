# Smoke-test a provider switch on production

- **Severity:** Medium. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-12-08, from branch `calummoore/set-sandbox-provider-jnfp`, the post-merge task of the plan `plans/operator-provider-switch.md`.
- **Location:** None.
- **Reason:** The test needs the deployed Worker with `PROVIDER_SWITCH` set to `"on"` and a test org on production.

- **Terms:**
  - **Provider account:** one account with a sandbox provider, `boat` or `e2b`. Each org has one, and each workspace keeps the account that it started on.
  - **Switch account:** the operator action on the page of an org in the operator section. It builds the org image on another account, then moves new workspaces of the org there.
  - **Switch build:** the build of the org image on the new account that a switch starts. Members see it on the Cloud computer tab, as any build.
- **Background:** `wrangler.jsonc` sets `PROVIDER_SWITCH` to `"on"`, so operators can switch an org. The rules live in `docs/protocol/switch-account.md`. Tests cover the switch with fake providers only.
- **Related:** `plans/follow-ups/instabox-production-rollout.md`: the same check. Step 4 of that task switches a test org to `instabox` on production. It can run the checks of this task for `instabox` too.
- **Task:**
  1. Pick a test org on `boat` that has a good org image and one workspace.
  2. In the operator section, open the page of the org and switch it to `e2b`.
  3. As an admin of the org, open Settings, then the Cloud computer tab. Check that the switch build shows as a build that runs, with its log, and that no text names a provider.
  4. When the switch build succeeds, check that the page of the org gives `e2b` as its account, and that the tab shows the switch build as the current build.
  5. Create a new workspace. Check that it starts on `e2b`.
  6. Resume the old workspace. Check that it still runs on `boat`.
- **Impact if no action:** A defect that only real providers show, such as a failed copy of the image on `e2b`, reaches the first real org that an operator switches.
- **Needs:** The deployed change, operator access, and a test org on production.
- **Done when:** Each check of the task passed on production, or each failure has its own follow-up item.
