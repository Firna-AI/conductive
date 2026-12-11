# Independent sandbox provider credentials

Status: Active. On branch `calummoore/instabox-sandbox-provider-v2-t422`, no pull request yet. The pull request that completes the work deletes this plan.

The production Worker holds its E2B account in one JSON secret. Cloudflare
hides the value. Adding Instabox or changing an image ID should require
access only to the settings or key for that change.

Decision 1, 10 December 2026. Cal chose B. Give each account its own key
secret and put the settings in one readable Worker variable. Keep the
combined secret as a source for existing accounts. Option A put each
account's key and settings in a single secret. Option C put credentials
in encrypted database rows. B lets operators change image IDs without
replacing a key and keeps keys in Worker secrets.

Design calls, 10 December 2026:

- Use the Cloudflare Text variable `SANDBOX_PROVIDER_SETTINGS`. Read
  `SANDBOX_PROVIDER_KEY_<ID>` by its exact name so live environment
  bindings work. Use lowercase letters, digits, and hyphens for IDs of
  separately configured accounts. Uppercase the ID and map hyphens to
  underscores for its secret name. This gives each ID a distinct binding.
- Preserve the default Boat bindings. Keep each valid legacy account and
  overlay its readable settings and key independently. Keep its kind,
  E2B domain, or Boat org ID fixed during migration to protect existing
  resources and prevent sending a key to a different account.
- When settings for an account are invalid, keep its full valid legacy
  entry and emit the existing warning without account values. This
  covers an `apiKey` in the readable entry or a change to a pinned field.
  A new account needs valid settings and its own key.

Design call, 11 December 2026. Keep the legacy settings when an override
or its JSON is invalid. Use the valid separate key in that case, because
the operator may have revoked the combined secret's key after rotation.
An empty separate key keeps the legacy key while valid settings apply.
This replaces the choice to keep the full legacy entry.

Contract owners:

- [The app's provider keys](../docs/protocol/provider-keys.md).
- [Sandbox provider accounts](../docs/sandbox-provider-accounts.md).
- [Sandbox Worker adapters](../worker/sandbox/README.md).

## Milestone 1: Document provider settings and rotation

Depends on: none

- [x] Document separate settings and keys, compatibility with the
      combined secret, and independent image and key updates.
- [x] Update the provider setup instructions and active rollout steps.

## Milestone 2: Resolve provider settings in the Worker

Depends on: 1

- [x] Extend the Worker environment type and shared account reader.
- [x] Verify mixed configuration, independent updates, and safe recovery
      from malformed inputs.

## Milestone 3: Verify, review, and open the pull request

Depends on: 1, 2

- [x] Run the targeted tests, smoke check, and complete gate.
      Evidence is under `.context/provider-account-secrets/`.
- [x] Align the setup guide with independent fallback for settings and keys.
- [x] Commit with Conventional Commits and push the branch.
- [x] Review the complete diff against `origin/main` with the
      `implementation-review` skill. Apply the fix rule.
- [x] Preserve working keys in the migration guide. Link the E2B
      instructions to the separate build and Worker key procedures.
- [x] Verify other uses of a key before revoking it during rotation or
      migration.
- [ ] Delete this plan.
- [ ] Open the pull request. Include the decision, design calls, a
      permalink to the plan, and the rollout follow-up.

## Post-merge follow-up (non-blocking)

- [ ] Follow [Instabox rollout in production](follow-ups/instabox-production-rollout.md)
      after the new Worker deploys. A dedicated Instabox key must reach
      the Worker from outside a cloud computer.
