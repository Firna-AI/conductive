# The app's provider accounts

This page belongs to the [sandbox area](README.md). It says how to make
each provider account of the app, and which inputs the Worker reads for
it. [Provider accounts](README.md#provider-accounts) says how the Worker
reads the accounts.

## The app's Boat account

The Worker reads two values. The root [Get started](../../README.md#get-started)
says where to set them.

- `BOAT_API_KEY`: an API key for the app's own Boat organization. It is the
  only Boat credential, and a Worker secret.
- `BOAT_ORG_ID`: the ID of that organization. It is not a secret.

Make the organization and the key once, in the Boat dashboard:

1. Use a Boat organization that holds only the app's sandboxes and saved
   snapshots. Keep other Boat work in other organizations.
2. Read its `id` once with `GET /orgs`, using an operator credential with
   `account.read`. Set `BOAT_ORG_ID` to that value. The
   [organization reference](https://docs.boat.dev/api/reference/account/list-organizations)
   defines the reply. The [scope reference](https://docs.boat.dev/api-keys/scopes)
   gives the lookup permission.
3. Select that organization in the dashboard. Make an API key with Custom
   actions, and add these actions:
   `sandbox.create`, `sandbox.read`, `sandbox.update`, `sandbox.stop`,
   `sandbox.resume`, `sandbox.fork`, `sandbox.delete`, `exec`,
   `snapshot.read`, `snapshot.write`, `file.read`, `host`, and `desktop`.
4. Limit the key to one environment. Give it a lifetime of 365 days, and
   plan its replacement before that date.

Boat's `ci` preset deletes only the sandboxes that its own key created, so
the key needs custom actions. The fixed routes in [routes.ts](routes.ts) set
the actions. A new route can need a new action.
To replace the key, put the new key in the Worker secret. The new key must
reach the same organization, because the sandboxes and the org images
stay there.

## The app's E2B account

Put each E2B entry in `SANDBOX_PROVIDER_SETTINGS`, and its key in its own key secret.
Use the same names in `.dev.vars` for local development.
[Provider settings and keys](../../docs/deployment/provider-settings-and-keys.md) gives each input, and how to change a template or replace a key.
The `domain` is the domain of the project's E2B cluster: `e2b.app` for E2B's default cluster.
It gives the API host `api.<domain>` and the sandbox port hosts.
The `templateId` names the app's prepared template.
The API key stays inside the Worker.
The E2B client also needs D1 and `BOAT_KEY_ENCRYPTION_KEY` for durable state and traffic-token encryption.

Ask E2B for filesystem-only pause and snapshots, and the required disk size.
Use E2B Pro before real org use.
The [deployment guide](../../docs/deployment.md) gives the deployment inputs and requirements.
The [E2B README](e2b/README.md) gives its fixed control routes and recovery rules.

## The app's Instabox account

Put the `instabox` entry in `SANDBOX_PROVIDER_SETTINGS`, and its key in `SANDBOX_PROVIDER_KEY_INSTABOX`.
The client calls only the fixed origin `https://api.instabox.sh`.
The `baseSnapshotId` names the base snapshot that the operator script under `image/instabox/` builds.
The API key stays inside the Worker.
The client stores each private port token encrypted in D1, because Instabox returns it only once.
It sends that token only as the `__Host-instabox_port_auth` cookie, and the
[port credential](README.md#port-credentials) strips that cookie both ways.
The Instabox client also needs D1 and `BOAT_KEY_ENCRYPTION_KEY`, as the E2B client does.
[The app's Instabox account](../../docs/sandbox-provider-accounts.md#the-apps-instabox-account)
gives the setup and the steps before a real org.
The [Instabox README](instabox/README.md) gives its fixed routes, its auto stop, and its recovery rules.
