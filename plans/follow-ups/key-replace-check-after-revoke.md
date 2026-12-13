# Key replacement does not check after revocation

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-13, from branch `calummoore/instabox-sandbox-provider-v3-3gk9`, a problem outside the scope that a review check of round 2 found.
- **Location:** `docs/deployment/provider-settings-and-keys.md:147-155` (the sequence "Replace a key"), `docs/deployment/provider-settings-and-keys.md:185-187` (the move sequence, which runs its test again after the removal), `worker/sandbox/app-accounts.md:37-39` (the replacement of `BOAT_API_KEY`, with no check at all).
- **Reason:** Commit `d2acc0bb9` put the guide on `origin/main`, and the branch that found the gap does not change the guide.

- **Terms:**
  - **Key secret:** the Worker secret `SANDBOX_PROVIDER_KEY_<ID>` that holds the raw API key of one sandbox provider account, such as `SANDBOX_PROVIDER_KEY_INSTABOX`.
  - **Combined secret:** the older Worker secret `SANDBOX_PROVIDER_ACCOUNTS`, with the settings and the key of each account in one JSON text.
  - **Providers tab:** the tab of the operator section that lists each configured account, its weight for new orgs, and its count of orgs.
- **Background:**
  - `docs/deployment/provider-settings-and-keys.md` tells an operator how to set the inputs of each sandbox provider account other than `boat`.
  - Its sequence "Replace a key" has four steps. Make a new key in the same provider account. Set it as the key secret. Start or resume a workspace of a test org on the account. Then revoke the previous key, as "Revoke a superseded key" says.
  - Its sequence "Move an account out of the combined secret" tests each account with a workspace start, then deletes the combined secret. Then it runs the test of each account again, at lines 185-187, before the revocation of the old keys.
  - The Providers tab reads only the Worker inputs and D1, in `readOperatorProviders` of `worker/operator/providers.ts`. It makes no provider call, so it does not check a key.
  - Commit `d2acc0bb9`, "feat(sandbox): separate provider keys from settings (#738)", added both sequences on 13 December 2026.
  - `worker/sandbox/app-accounts.md:37-39` gives a third key replacement, for `BOAT_API_KEY` of the `boat` account: "To replace the key, put the new key in the Worker secret." It gives no test and no revocation step.
  - `readSeparateAccount` in `worker/sandbox/accounts.ts:162-188` reads the key secret of an account. When the account is also in the combined secret, an empty key secret falls back to the key of the combined secret (lines 172-176 and 183). It marks the empty key as invalid at line 174, and `configuredProviderAccounts` then logs `provider_accounts_invalid` at line 142. Line 81 of `docs/deployment/provider-settings-and-keys.md` says the same: "An empty separate key falls back to a valid key in the combined secret."
- **Problem:** "Replace a key" checks the new key only before the revocation. The check also passes when the new value did not take effect and the Worker still uses the old key. A review check found this on 13 December 2026, from a read of the guide. The new value fails to take effect in two cases:
  - A key secret that the operator sets under a wrong name, or on a wrong Worker, leaves the old secret in use.
  - An empty key secret, for an account that is still in the combined secret, falls back to the combined key (`worker/sandbox/accounts.ts:172-183`). The production `e2b` account is such an account: `docs/sandbox-provider-accounts.md:98-99` says that the production Worker still reads it from `SANDBOX_PROVIDER_ACCOUNTS`.
- **Impact if no action:** When the new value did not take effect, the revocation breaks the account. A revoked working key stops every start on the account until an operator sets a new key, and nobody sees it until a start fails.
- **Root question:** How does an operator know that the Worker uses the new key before the account depends on it alone?
- **Options:**
  - **A.** Run the test again after the revocation, as the move sequence does. Add a fifth step to "Replace a key": start or resume a workspace of a test org on the account again. When it fails, set a working key at once. Cost: one more step in the guide. The check finds a failure only after the revocation, but at once, not at the next start of a user. Effort: Small.
  - **B.** Check the new key before the revocation with a read-only provider call from the operator's own computer. For an Instabox account, read the base snapshot with `GET https://api.instabox.sh/v1/snapshots/<baseSnapshotId>` and the header `X-API-Key`. That route is the `getSnapshot` route of `worker/sandbox/instabox/routes.ts:38-43`. Read the key with `read -s`, so that it stays out of the shell history:

    ```sh
    read -rs INSTABOX_API_KEY
    printf 'X-API-Key: %s\n' "$INSTABOX_API_KEY" | curl -sS -H @- "https://api.instabox.sh/v1/snapshots/<baseSnapshotId>"
    unset INSTABOX_API_KEY
    ```

    A reply with `"status": "ready"` shows that the key reaches the Instabox org that holds the snapshot. As a longer check, run the live check of `image/instabox/live-check.md` with the new key in `LIVE_INSTABOX_KEY`. It creates real machines and takes about 45 minutes. Cost: the guide needs one read-only command for each provider kind. The call checks that the new key works, not that the Worker uses it. Effort: Medium.
  - **C.** Add a key check to the Providers tab of the operator section: one read-only provider call for each account, with the key that the Worker uses. Cost: a protocol change of "The Providers tab" in `docs/protocol/operator-section.md`, a mockup in `docs/mockups/src/screens/OperatorProvidersScreen.tsx`, the UI, a Worker route, and tests. Like the workspace start, the check passes with the old key too, so the guide still needs a check after the revocation. Effort: Large.
- **Left out:** Change nothing, because a revoked working key stops every start on the account. `npx wrangler secret list`, because it shows only the names of the secrets, not the value that the Worker uses. The list shows a key secret under a wrong name, and an empty key secret makes the Worker log `provider_accounts_invalid` (`worker/sandbox/accounts.ts:142` and `:174`). Neither proves that the Worker uses the new value. A digest of each key in Workers Logs, because the guide says at line 118 of `docs/deployment/provider-settings-and-keys.md` that no key goes in a log. A digest of each key on the Providers tab, because it sends data that comes from a stored secret to the browser. The secrets rule of `CLAUDE.md` says that a stored secret never goes back to the browser.
- **Wider fix:** A. It gives each key replacement the same rule: run the check again after the old key or input goes. The class has three replacements: the two sequences of the guide, and the replacement of `BOAT_API_KEY` in `worker/sandbox/app-accounts.md:37-39`, which has no check at all. Option A applies to the Boat replacement too: start or resume a workspace of a test org on `boat` after the new key is set, revoke the old key, and then run the start again. No screen and no log shows which key the Worker uses, so no option of this item can tell the old key from the new one before the revocation.
- **Previous examples:** None found. The move sequence in the same guide already runs its test again after it removes the old input.
- **Related:**
  - `plans/follow-ups/instabox-production-rollout.md`: the same sequence. Its step 3 and step 5 follow "Replace a key" to replace the temporary Instabox key. When this item changes the guide first, that task runs the new check after the revocation in its step 5.
  - `plans/follow-ups/providers-tab-doc-three-accounts.md`: the same section. Option C must edit the section "The Providers tab" of `docs/protocol/operator-section.md`, which that item also edits. When both changes are made, make the second on top of the first.
- **Recommendation:** A. One more step in the guide closes the gap, and it matches the sequence that the guide already uses for a move.
- **Action:** fix after merge, apply A, because the gap is in a guide on `origin/main` that the branch that found it does not change.
