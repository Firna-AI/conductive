# The app's provider keys

This doc holds the requirements and the decisions in force for the keys of
the app's provider accounts: the Boat key, the E2B key, and the Instabox
key. It belongs to
[Isolation of orgs and sandboxes](isolation.md), which covers the checks
that keep the orgs apart, what a sandbox holds, and the agent logins and
the turn tokens in a sandbox. The terms are those of the
[architecture doc](../architecture.md#terms). A decision number names a
dated record, as [Decision numbers](../architecture.md#decision-numbers)
says. An e2b decision number names a decision of the change that adds E2B
as the second [sandbox provider](workspaces-and-sandboxes.md#the-provider),
as that doc says. An instabox decision number names a decision of the
change that adds Instabox as the third sandbox provider, as that doc also
says.

## The app's Boat key

- One Boat key, the app's own, runs every sandbox and every org image of
  the orgs on `boat` (decision 80). The Worker holds it as a Worker secret.
- The key never goes to the browser, into a sandbox, into a log, or into
  a saved snapshot. Reason: the key reaches the sandboxes of every org on
  `boat`.
- The key is limited to one Boat environment and to the actions that the
  app uses.
- The app's Boat account is a Boat organization of its own. It holds no
  other Boat work of the operator (decisions 5 and 80).
- Every Boat call names that organization. A Boat user can reach several
  organizations, so a change of the active one in Boat moves no work of
  the app.
- The deploy run never gets the key. It asks the Worker to build the
  [software image](org-image.md#the-software-image) with a token of its
  own.

## The app's E2B key

- One E2B key, the app's own, runs every sandbox and every org image of
  the orgs on `e2b` (e2b decision 222). The Worker holds it as a Worker
  secret.
- The key never goes to the browser, into a sandbox, into a log, or into
  a saved snapshot. Reason: the key reaches the sandboxes of every org on
  `e2b`.
- The app's E2B account is an E2B project of its own. It holds no other
  E2B work of the operator.
- The account runs in E2B's default cluster, in the United States, not in
  E2B's EU cluster. Reason: the EU is not a requirement, as
  [Regions](provider-accounts.md#regions) says, and the app's E2B project
  already runs in the default cluster. Regions gives the steps before a
  real org runs on the account.
- Every E2B sandbox has private traffic. A request to any of its ports
  needs the traffic token of that sandbox, as
  [Port previews](terminal-previews-and-desktop.md#port-previews) says.
- The Worker keeps the traffic token of each E2B sandbox encrypted in its
  own storage. The token never goes into a log. Reason: E2B gives the
  token when it creates or resumes the sandbox, and a later read of the
  token resumes a stopped sandbox.

## The app's Instabox key

- One Instabox key, the app's own, runs every sandbox and every org image
  of the orgs on `instabox` (instabox decision 1 D). The Worker holds it as
  a Worker secret.
- The key never goes to the browser, into a sandbox, into a log, or into
  a saved snapshot. Reason: the key reaches the sandboxes of every org on
  `instabox`.
- The Worker sends the key only to the fixed origin
  `https://api.instabox.sh`.
- The app's Instabox account is the personal Instabox org of the operator
  (instabox decision 8). That org also runs the operator's CI jobs. Test
  orgs only until a move, a move of the CI jobs to another Instabox
  workspace, and a new Instabox workspace for the app were rejected.
- Risk: a workflow in a private repository that is linked to that org can
  name a snapshot that was saved from a `ci` machine. The base snapshot of
  the app is such a snapshot, as
  [Base image](base-image.md) says. The CI jobs also
  share the limits of the account.
- No Instabox sandbox gets a credential or a stored env value from
  Instabox. Reason: Instabox shows such values to each process of the
  machine.
- No Instabox sandbox gets the port agent of Instabox. Reason: sandbox
  code could use its credential to make a private port public, or to give
  a port a new token.
- Each command asks Instabox to keep no record of its output. Reason:
  Instabox otherwise keeps the output of the latest commands of each
  machine.
- Every port of an Instabox sandbox that the app uses is a private port.
  A request to it needs the token of that port, as
  [Port previews](terminal-previews-and-desktop.md#port-previews) says.
- The Worker keeps the token of each such port encrypted in its own
  storage. The token never goes into a log. Reason: Instabox gives the
  token only when it publishes the port or gives it a new token.
