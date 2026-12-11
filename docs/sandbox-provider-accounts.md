# Sandbox provider accounts

This page belongs to [Deployment inputs](deployment.md). It gives the
provider accounts of a deployment, their inputs, and the steps before a
real org runs on E2B or on Instabox.
[The provider](protocol/workspaces-and-sandboxes.md#the-provider) states
the requirements.

The Worker runs each cloud computer in a provider account of the app. Each
account has an ID:

| Account | Provider | Inputs |
| --- | --- | --- |
| `boat` | Boat | `BOAT_API_KEY` and `BOAT_ORG_ID`. Every deployment has this account. |
| `e2b` | E2B | The `e2b` entry of the settings and its own key secret. A valid `e2b` entry of the combined secret can supply the whole account, or each part that the settings and the key secret do not give. It is optional. |
| `instabox` | Instabox | The `instabox` entry of the settings and its own key secret. A valid `instabox` entry of the combined secret can also supply the whole account, or each missing part. It is optional. |

[Provider settings and keys](deployment/provider-settings-and-keys.md)
gives these inputs: the Worker variable `SANDBOX_PROVIDER_SETTINGS`, the
Worker secret `SANDBOX_PROVIDER_KEY_<ID>` of each account, and the older
combined secret `SANDBOX_PROVIDER_ACCOUNTS`. It also says how to change
an image ID, replace a key, and move an account out of the combined
secret.

- Each org runs on one account at a time, as
  [The account of an org](protocol/provider-accounts.md#the-account-of-an-org)
  says. A new org gets its account from the weights of the operator
  section, or from the choice of an operator. An operator can later switch
  the org to another account, as
  [Switch account](protocol/switch-account.md) says.
- Each workspace keeps the account that it started on. So after a switch,
  one org can have workspaces on two accounts.
- Only a configured account can have a weight, be chosen, or get a switch.
  The weights start at 100% for `boat`. So a new `e2b` or `instabox`
  account gets no org until an operator changes the weights, chooses it, or
  switches an org to it.
- Keep each account configured while an org, a workspace, or an org image
  uses it. Each call for a workspace or an org image goes to the account
  that its record names. So these calls fail while that account is not
  configured.
- After a switch, the older org image on the old account keeps that
  account in use until the org is deleted. So does each workspace whose
  sandbox is still there.
- Each account runs in one region. Boat runs in the EU, in Germany,
  Finland, and France. E2B runs in the United States, as
  [The app's E2B account](#the-apps-e2b-account) says. The Privacy page
  names only the EU countries today. So the `e2b` account needs the steps
  that [Regions](protocol/provider-accounts.md#regions) gives before a
  real org runs on it.
- Instabox names no region. Its API has no region setting, and its docs
  say that the platform chooses the place of each machine. So the
  `instabox` account needs the same steps, after Instabox names its
  region.

## The app's Boat account

Every cloud computer of the orgs on `boat` runs in the app's own Boat
organization. No org has a Boat key, and the Worker stores no Boat key in
D1.

- `BOAT_API_KEY` is the only Boat credential. Set it as a Worker secret.
- `BOAT_ORG_ID` names that organization on every Boat call. It is not a
  secret. Set it in the `vars` of `wrangler.jsonc`, next to
  `MACHINE_ORIGIN`.
- Both are settings of the Worker only. The key never goes to the browser,
  into a sandbox, into a log, or into a saved snapshot, as
  [The app's Boat key](protocol/isolation.md#the-apps-boat-key) says.
- [The app's Boat account](../worker/sandbox/app-accounts.md#the-apps-boat-account)
  says how to make the organization and the key.
- The key needs `exec` to start and read the detached attachment download
  commands. The cloud computer uses a one-use token to read each file from
  the machine host.

## The app's E2B account

Every cloud computer of the orgs on `e2b` runs in the app's own E2B
project, in E2B's default cluster, `e2b.app`. E2B's
[region table](https://docs.e2b.dev/faq/egress-ip-ranges) places that
cluster in the Google Cloud region `us-west1`, in the United States. The
same page says that E2B can run sandboxes in more than one Google Cloud
region, and can change their place over time.

1. Make an E2B project that holds only the app's sandboxes, templates, and
   snapshots. Keep other E2B work in other projects.
2. Ask E2B support for the settings that
   [Before a real org runs on E2B](#before-a-real-org-runs-on-e2b) lists.
3. Make an API key of that project.
4. Build the E2B template of the app in that project, and note its ID.
5. Set the key as the Worker secret `SANDBOX_PROVIDER_KEY_E2B`, as
   [Set the inputs in Cloudflare](deployment/provider-settings-and-keys.md#set-the-inputs-in-cloudflare)
   says.
6. Add the `e2b` entry to the Worker variable `SANDBOX_PROVIDER_SETTINGS`:

   ```json
   { "e2b": { "kind": "e2b", "domain": "e2b.app", "templateId": "<template ID>" } }
   ```

- The production Worker still reads its `e2b` account from the combined
  secret `SANDBOX_PROVIDER_ACCOUNTS`. That entry keeps working.
  [Move an account out of the combined secret](deployment/provider-settings-and-keys.md#move-an-account-out-of-the-combined-secret)
  gives the optional move to a separate key.
- To use a new template, change only its `templateId` in the settings, as
  [Change a template or a base snapshot](deployment/provider-settings-and-keys.md#change-a-template-or-a-base-snapshot)
  says. The Worker uses the existing key. If you include `domain`, use
  the existing domain of the account.
- `domain` is the domain of the cluster of the project: `e2b.app` for
  E2B's default cluster. Another cluster has its own domain, which E2B
  gives with the cluster. `templateId` is the ID of the template of the
  fourth step.
- The key never goes to the browser, into a sandbox, into a log, or into a
  saved snapshot, as
  [The app's E2B key](protocol/isolation.md#the-apps-e2b-key) says.
- The Worker asks for private traffic at each create. So the default of
  the project for public traffic does not matter.
- Local development needs no E2B account. To test one, put the settings
  and the key in `.dev.vars`, as
  [Local development](deployment/provider-settings-and-keys.md#local-development)
  says.

## Before a real org runs on E2B

Do the steps of this section before a real org runs on E2B. One step is a
change of the Privacy page: it names the United States, and the
protection of the transfer from the UK, as
[Regions](protocol/provider-accounts.md#regions) says. That protection
comes from the documents below. Until then:

- Keep the weight of `e2b` at 0% on the Providers tab.
- Put only test orgs on `e2b`, with the account choice of Create org or
  with Switch account on the page of an org.

No code enforces these steps. The operator keeps them.

Ask E2B for these documents:

- A signed data processing agreement. E2B's
  [security page](https://e2b.dev/security) offers a template, and a
  signed copy from `trust@e2b.dev`.
- The list of its subprocessors.
- The transfer protections that apply to personal data that leaves the
  European Economic Area or the UK, such as standard contractual clauses
  with the UK Addendum.

E2B is FoundryLabs, Inc., a company in the United States. Its public pages
do not show that these documents are signed for this deployment. So the
legal pages claim no signed protection until the documents arrive.

A workspace on E2B also needs two settings of the project from E2B
support:

1. Filesystem-only pauses and snapshots. E2B refuses them until support
   turns them on. Builds and the saves of an image use them.
2. A sandbox disk of 51 GB, as Boat's default size has. Confirm with
   support which plan and project settings supply this size for tests.

The idle stop and the backstop of an E2B sandbox pause with its memory, as
[Memory stops and cold stops](protocol/stop-and-resume.md#memory-stops-and-cold-stops)
says. Ask E2B what such a pause costs, and how long E2B keeps its memory,
before a real org runs on E2B.

The project needs no EU cluster. E2B gives its EU cluster only after the
project has a payment method and support turns the cluster on.

Move the project to E2B Pro before a real org runs on E2B. E2B's current
[Billing and limits](https://docs.e2b.dev/billing) gives the plan limits
for disk capacity, sandbox runtime, and the number of sandboxes at once.

## The app's Instabox account

Every cloud computer of the orgs on `instabox` runs in the app's Instabox
account, through the fixed API origin `https://api.instabox.sh`. That
account is the personal Instabox org of the operator, on Instabox's
Builder plan. The same org also runs the operator's CI jobs.

1. Keep the personal Instabox org on Builder. Builder allows 1,000
   machines, 200 running machines, and 1 TiB of pooled disk.
2. Make an API key of that org for the Worker. Keep it separate from the
   key of the snapshot builds, so that each key can be replaced or
   revoked alone.
3. Build the base snapshot of the app with the operator script under
   `image/instabox/`, and note its snapshot ID. The script pins the version
   of Instabox's `ci` template. It checks the result against a saved list
   of the removed folders and units, as
   [Base image](protocol/base-image.md) says. The Worker
   never builds this snapshot.
4. From a trusted computer, not from a cloud computer, set the key of the
   second step as the Worker secret `SANDBOX_PROVIDER_KEY_INSTABOX`, as
   [Set the inputs in Cloudflare](deployment/provider-settings-and-keys.md#set-the-inputs-in-cloudflare)
   says.
5. Add the `instabox` entry to the Worker variable
   `SANDBOX_PROVIDER_SETTINGS`. Keep each other entry, such as `e2b`, in
   the same JSON object:

   ```json
   { "instabox": { "kind": "instabox", "baseSnapshotId": "<snapshot ID>" } }
   ```

6. Check that the Providers tab lists `instabox` at 0%.

- To use a new base snapshot, change only its `baseSnapshotId` in the
  settings. No key changes.
- Never put the key in the settings, in the `vars` of `wrangler.jsonc`, in
  Git, or in a log.
- The key never goes to the browser, into a sandbox, into a log, or into a
  saved snapshot, as
  [The app's Instabox key](protocol/isolation.md#the-apps-instabox-key)
  says.
- Each build grows the `/data` disk of the machine to about 55 GiB, which
  holds the home folder. Beyond the pooled disk of the plan, Instabox bills
  each GiB of `/data` for each month, also while the machine is stopped.
- Risk: the CI jobs share the limits of the org with the app, such as the
  running machines and the starts in a minute, an hour, and a day. A
  workflow in a linked private repository can name a snapshot that was
  saved from a `ci` machine, such as the base snapshot.
- Local development needs no Instabox account. To test one, put the
  settings and the key in `.dev.vars`, as for E2B.

## Before a real org runs on Instabox

Do the steps of this section before a real org runs on Instabox. Until
then:

- Keep the weight of `instabox` at 0% on the Providers tab.
- Put only test orgs on `instabox`, with the account choice of Create org
  or with Switch account on the page of an org.

No code enforces these steps. The operator keeps them.

Get these from Instabox:

- Written consent that the app may run the code of its users on its
  Instabox account.
- The countries of the hosts, of the saved memory, of the snapshots, and
  of the object storage of Instabox.
- The company that runs Instabox, its data processing agreement, its
  subprocessors, and the protection of the transfers from the UK.
- The limits of the plan in writing. One page of the docs says 32
  commands at once, and another says 256 on Builder.
- The thresholds of the abuse checks, which can lock a machine for 24
  hours, and a review path for the app's account.
- A security report and the support terms of the plan.

Then change the Privacy page. It names the countries of the region, and
the protection of the transfer from the UK, as
[Regions](protocol/provider-accounts.md#regions) says.
