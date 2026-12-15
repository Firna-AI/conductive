# Provider settings and keys

This page belongs to [Deployment inputs](../deployment.md). It gives the
inputs of each sandbox provider account other than `boat`: the readable
settings, the separate key of each account, and the older combined
secret. It also says how to add an account, change an image ID, replace a
key, and move an account out of the combined secret.
[Sandbox provider accounts](../sandbox-provider-accounts.md) gives the
accounts of the app and the steps before a real org runs on each one.

## The inputs

| Name | Kind | Value |
| --- | --- | --- |
| `SANDBOX_PROVIDER_SETTINGS` | Text variable | Optional. One JSON object, keyed by account ID, with readable settings only. |
| `SANDBOX_PROVIDER_KEY_<ID>` | Secret | The raw API key of the account `<ID>`, with no JSON and no quotes. One secret for each account. |
| `SANDBOX_PROVIDER_ACCOUNTS` | Secret | Optional. The older combined secret: JSON text with the settings and the key of each account. Each valid entry keeps working. |

- The `boat` account always uses `BOAT_API_KEY` and `BOAT_ORG_ID`. An
  entry or a key for `boat` in these inputs does not replace them.
- An account ID of the settings has lowercase ASCII letters and digits,
  in groups that single hyphens separate, such as `instabox` or `e2b-eu`.
  It does not start or end with a hyphen.
- The name of the key secret is the ID in uppercase, with each hyphen
  changed to an underscore:

  | Account ID | Key secret |
  | --- | --- |
  | `e2b` | `SANDBOX_PROVIDER_KEY_E2B` |
  | `instabox` | `SANDBOX_PROVIDER_KEY_INSTABOX` |
  | `e2b-eu` | `SANDBOX_PROVIDER_KEY_E2B_EU` |

- An account with an ID of another form continues to use the combined
  secret.

## The settings

`SANDBOX_PROVIDER_SETTINGS` holds one entry for each account. The fields
depend on the `kind` of the account:

| Kind | Fields |
| --- | --- |
| `e2b` | `kind`, `domain`, and `templateId` |
| `instabox` | `kind` and `baseSnapshotId` |
| `boat`, for a second Boat account | `kind` and `orgId` |

```json
{
  "e2b": { "kind": "e2b", "domain": "e2b.app", "templateId": "<template ID>" },
  "instabox": { "kind": "instabox", "baseSnapshotId": "<snapshot ID>" }
}
```

- Never put a credential in the settings. Each person who can read the
  Worker settings can read this value. An entry with `apiKey` is invalid.
- Select the Text type and enter a JSON string, as
  [How to set the inputs](../deployment.md#how-to-set-the-inputs) says.
- The variable is one value. Each change replaces the whole object, so
  keep each other entry.

## How the Worker combines the inputs

- A new account, which the combined secret does not hold, needs a
  complete entry in the settings and its own key secret. Without both,
  the Worker does not configure it.
- A valid entry of the combined secret keeps working with no other input.
  It supplies each field and the key that the settings and the key
  secrets do not give.
- For such an account, the settings can change only the `templateId` of
  E2B or the `baseSnapshotId` of Instabox, with no new key. Its own key
  secret replaces the key of the combined secret, with no change of the
  settings.
- Such an account keeps its `kind`, its E2B `domain`, and its Boat
  `orgId`. A settings entry that gives a different value is invalid.
  Reason: the sandboxes and the images of the account stay where they
  are, and the key must not go to another provider account.
- Keep these fields for the lifetime of each account ID. Use a new ID
  for a different provider account.
- When the settings entry of an account is invalid, the Worker keeps the
  valid settings from the combined secret and uses the current key.
  An empty separate key falls back to a valid key in the combined secret.
  The Worker logs `provider_accounts_invalid` without account values.
  Find it in Workers Logs with `kind = provider_accounts_invalid`.
- If the settings are invalid JSON, the Worker reads the combined secret
  and any separate key for those accounts. Accounts that need the
  settings are unavailable until the JSON is valid. Check the JSON
  before you save it, for example with `jq . < settings.json`.
- A new ID or key changes no weight. A new account gets no org until an
  operator gives it a weight, chooses it, or switches an org to it, as
  [Sandbox provider accounts](../sandbox-provider-accounts.md) says.

## Set the inputs in Cloudflare

Use your own computer to put the key directly into the Worker. The key
then stays out of workspace computers.

To set the settings, use the Cloudflare dashboard:

1. Open Workers & Pages, then the Worker `conductive`, then Settings.
2. Under Variables and Secrets, add or edit `SANDBOX_PROVIDER_SETTINGS`
   with the type Text.
3. Paste the whole JSON object on one line, and deploy.

To set a key, use Wrangler:

```sh
npx wrangler secret put SANDBOX_PROVIDER_KEY_INSTABOX --name conductive
```

Paste the key at the prompt. The key then goes into no command line and
no shell history. The dashboard can also add a key, with the type Secret.

- Each save in the dashboard and each `wrangler secret put` deploys a new
  version of the Worker with the new value.
- `wrangler.jsonc` sets `keep_vars`, so each deploy from `main` keeps the
  dashboard value of `SANDBOX_PROVIDER_SETTINGS`. Do not put it in the
  `vars` of `wrangler.jsonc`.
- Never put a key in the settings, in `wrangler.jsonc`, in Git, or in a
  log.

## Add an account

1. Make an API key for the Worker in the provider account. Do not reuse
   the key of an image build. A separate key can then be replaced or
   revoked without a change of the other.
2. Set the key as `SANDBOX_PROVIDER_KEY_<ID>`.
3. Add the complete entry of the account to `SANDBOX_PROVIDER_SETTINGS`.
4. Check that the Providers tab of the operator section lists the
   account, at 0%.
5. Test the account with a test org, before any weight goes above 0%.

## Change a template or a base snapshot

Edit the `templateId` or the `baseSnapshotId` of the account in
`SANDBOX_PROVIDER_SETTINGS`, and deploy. The Worker uses the existing key.
For E2B with an account in the combined secret, this entry suffices:

```json
{ "e2b": { "templateId": "<new template ID>" } }
```

The new ID changes each allocation that starts from the base of the
account, such as an image build. A workspace normally starts from an
existing org image. So existing org images, and the workspaces that start
from them, do not change.

## Replace a key

1. Make a new key in the same provider account. The new key must reach
   the same E2B project, Instabox org, or Boat organization, because the
   sandboxes and the images of the account stay there.
2. Set it as `SANDBOX_PROVIDER_KEY_<ID>`. The new value replaces the old
   one.
3. Start or resume a workspace of a test org on the account.
4. [Revoke the previous key](#revoke-a-superseded-key).

### Revoke a superseded key

Check for other uses of the key. The earlier E2B setup can use it for
template builds. Give each use its own working key. Then revoke the
superseded key at the provider.

## Move an account out of the combined secret

Nobody needs the value of the combined secret for this move. The
Providers tab of the operator section lists each configured account. It
does not show which input supplies each account.

1. Record the IDs that the Providers tab lists. These are the expected
   accounts. Each one other than `boat` can depend on the combined secret.
2. Copy the complete settings of the account to
   `SANDBOX_PROVIDER_SETTINGS`, with the same `kind`, `domain`, or `orgId`.
   After the deploy, check Workers Logs for a new
   `provider_accounts_invalid` warning. A wrong `domain` or `orgId` gives
   that warning. Correct any warning before you continue.
3. Check Variables and Secrets for `SANDBOX_PROVIDER_KEY_<ID>`. Keep the
   binding if it exists. Otherwise, make a new key in the same provider
   account and set it as that secret.
4. Start or resume a workspace of a test org on the account. If the test
   fails, keep the combined secret. To restore the previous key setup,
   remove only a key secret that you added in step 3.
5. Do steps 2 to 4 for each expected account other than `boat`. Check
   Workers Logs for `provider_accounts_invalid` during the tests. Verify
   that every account has complete settings and a working key secret.
6. Only then delete `SANDBOX_PROVIDER_ACCOUNTS`. Check that the Providers
   tab lists each expected account, and run the test of step 4 again for
   each one.
7. [Revoke the combined keys](#revoke-a-superseded-key) that step 3 replaced.

You can keep the combined secret during migration. Delete it only after
each account has been moved and verified.

## Local development

Local development needs no provider account other than `boat`. To test
one, put the settings and the key in `.dev.vars`, which Git ignores. Put
the JSON text in single quotes:

```sh
SANDBOX_PROVIDER_SETTINGS='{"instabox":{"kind":"instabox","baseSnapshotId":"<snapshot ID>"}}'
SANDBOX_PROVIDER_KEY_INSTABOX=<Instabox API key>
```

A `SANDBOX_PROVIDER_ACCOUNTS` value in `.dev.vars` keeps working, with
the same rules as in a deployment.
