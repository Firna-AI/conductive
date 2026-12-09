# Sandbox providers

This page belongs to the [components page](components.md). It describes
the sandbox providers, the provider accounts of the app, and what each
provider keeps at a stop. It uses the terms of the
[architecture doc](../architecture.md#terms). A decision number names a
dated record, as [Decision numbers](../architecture.md#decision-numbers)
says. An e2b decision number and an instabox decision number name the
decisions of the changes that add E2B and Instabox as sandbox providers,
as [The provider](../protocol/workspaces-and-sandboxes.md#the-provider)
says.

## The providers

- Boat, E2B, and Instabox run the sandboxes and keep the saved snapshots
  (decision 2, e2b decision 222, and instabox decision 1 D). The app has
  one account with each.
- Boat was the first choice (decision 2). Sprites on Fly.io was the other
  option. Boat costs less, and it already has forks, saved snapshots, port
  URLs, desktop streams, and environments.
- E2B is the second provider, so that a Boat outage does not stop every
  org (e2b decision 222).
- Instabox is the third provider. It runs each sandbox as a microVM
  behind a REST API, and it can keep the memory of a stopped sandbox.
- Each org runs in one provider account at a time (decision 80, and e2b
  decision 222). That account holds the org image and the sandboxes of the
  new workspaces of the org.
  Its plan limits apply to its orgs together.
- A new org gets its account from the choice of an operator or from the
  weights. An operator can later switch the org to another account. The
  switch builds the org image on that account, and new workspaces start
  there when that build succeeds.
- Each workspace keeps its sandbox on the account that it started on. So
  after a switch, one org can have sandboxes on two accounts, and an older
  org image on the old account.
- The records name the account of each org, each sandbox, and each saved
  snapshot.
- The app does not depend on provider webhooks. The agent runner reports
  when a sandbox is ready. The Worker reads the state of a sandbox from the
  API of its provider when it needs it.
- A cold stop ends every process. Each provider keeps the disk and the
  enabled system services, and starts those services again at the next
  cold boot. The [services](../protocol/services.md) of a workspace run in
  transient units, not enabled ones, so no cold boot starts them.
- On E2B and Instabox, the idle stop and the backstop of the provider are
  memory stops. They keep every process for the next resume, as
  [Memory stops and cold stops](../protocol/stop-and-resume.md#memory-stops-and-cold-stops)
  says.
- E2B runs in its default cluster, in the United States, in an E2B project
  that holds only the app's work. Each E2B sandbox has private traffic.
- On E2B, the template gives the agents the same computer tools as on
  Boat (e2b decision 216). An E2B sandbox has no desktop stream.
- Instabox runs in the personal Instabox org of the operator, which names
  no region. The base image there is a saved snapshot that the app makes,
  as [Base image](../protocol/base-image.md) says. Each
  port that the app uses is private. That base image gives the agents the
  same computer tools as on Boat (instabox decision 2 G). An Instabox
  sandbox has no desktop stream.
