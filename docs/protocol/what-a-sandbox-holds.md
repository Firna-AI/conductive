# What a sandbox holds

This doc holds the requirements and the decisions in force for the
secrets and the credentials that a sandbox holds. It covers the secrets of
a start, the saved snapshots, the memory that a memory stop keeps, and the
GitHub access of a sandbox. It belongs to
[Isolation of orgs and sandboxes](isolation.md#what-a-sandbox-holds). The
terms are those of the [architecture doc](../architecture.md#terms). A
decision number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. A secrets
decision number names a decision of the change that adds
[secrets](secrets.md), as that doc says. An instabox decision number names
a decision of the change that adds Instabox as the third
[sandbox provider](workspaces-and-sandboxes.md#the-provider), as that doc
says.

## The secrets of a start

- A sandbox gets none of the secrets of the app's provider accounts. On
  Boat, every sandbox starts with Boat's `noEnv` setting for that reason.
  On Instabox, every sandbox starts with no credential and no stored env
  value from Instabox, as
  [The app's Instabox key](provider-keys.md#the-apps-instabox-key) says.
- At a start, a sandbox gets only two secrets: its workspace token and the
  env vars of its org.
- The sandbox gets them at create and at each resume, also at a memory
  resume. A changed secret applies at the next start. A program that kept
  running through a memory stop keeps the values of its own start, as
  [A memory resume](startup-script-and-env-vars.md#a-memory-resume) says.
- The restart of an archived sandbox near day 14 gets neither of them, as
  [Stop and resume](workspace-life.md#stop-and-resume) says.
- A sandbox gets no agent login at a start.
  [Agent logins in a sandbox](isolation.md#agent-logins-in-a-sandbox) says
  how each turn uses an agent login.
- A sandbox gets no value of a [secret](secrets.md) at a start. The value
  of a secret reaches it only in the reply to a run call that a grant
  allows, while the turn of that call runs (secrets decision 1 B). Builds
  and refreshes make no run call.

## Saved snapshots and saved memory

- No saved snapshot holds the secrets of a start. Builds and refreshes get
  none of them.
- A saved snapshot keeps only the disk of its sandbox, never its memory,
  on each provider. Reason: the memory of a build can hold a secret, such
  as the token of a repository copy.
- The software image holds no org data and no secret, because every org
  uses it. Its build sandbox starts with no env var, no token, and no
  repository.
- The memory that a memory stop keeps belongs to the stopped sandbox
  alone. It never starts another sandbox, and no org image and no software
  image holds it. It is not a saved snapshot.
- Risk: that memory can hold the secrets of the sandbox, such as its
  workspace token, the env vars of its org, and each value that a running
  program copied. The provider keeps it while the sandbox is stopped.
- A sandbox that holds memory boots cold at its next resume after an
  Archive, a suspension, or a revocation of its workspace token (instabox
  decision 6 A). So no program from before such an action keeps a revoked
  token.

## GitHub access

- GitHub access reaches a workspace sandbox only through the git credential
  helper.
- A build sandbox gets GitHub access only for the Git command that copies
  each repository, as [GitHub tokens](tokens-and-secrets.md#github-tokens)
  says (decision 90).
