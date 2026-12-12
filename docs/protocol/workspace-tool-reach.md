# What the workspace tools reach

This doc holds the requirements and the decisions in force for what the
workspace tools of a sandbox reach, and the risks of that reach. It
belongs to
[Isolation of orgs and sandboxes](isolation.md#what-the-workspace-tools-reach).
The terms are those of the [architecture doc](../architecture.md#terms).
A decision number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. A secrets
decision number names a decision of the change that adds
[secrets](secrets.md), as that doc says.

- The calls of the [workspace tools](agent-tools.md#workspace-tools) of a
  sandbox reach each workspace of its org, and no workspace of another org
  (decisions 257 and 277). [Reach](agent-tool-access.md#reach) gives the
  reasons and the smaller reaches that were rejected.
- Risk: every process in a sandbox can read its workspace token, and so can
  every member with a terminal there. With the token, such a process can
  read every chat of the org at any time, also between turns. It can also
  read each workspace, session, and message of the org, and list the
  previews of each workspace.
- Risk: a copy of the token keeps these reads after the member who copied
  it leaves the org or is suspended. The copy works until the token stops
  working, as
  [Workspace tokens and runners](operator-actions.md#workspace-tokens-and-runners)
  says.
- Risk: while a turn of its workspace runs, such a process can also start
  sessions and turns. It can do so in each workspace of the org that is
  not archived.
- Each such turn goes in the name of the sender of the running turn. It
  runs on the login of its session.
- Risk: such a message also starts the cloud computer of a workspace that
  does not run, as an open does. Each start counts toward the starts that
  the orgs of its provider account share.
- Risk: while a turn of its workspace runs, such a process can also
  rename, move, and archive workspaces, close and stop sessions, change the
  sections, and open and close previews in the whole org. It acts with the
  rights of the sender of the turn.
- So with a turn of an admin, such a process can archive each workspace of
  the org. Archive deletes the cloud computer of a workspace 14 days later.
  Until then, a member can restore the workspace, as
  [Restore](workspace-life.md#restore) says.
- Risk: a read gives each Mac command of a session with its output, as a
  copy does. So sandbox code in each workspace of the org can read output
  from the Mac of a member.
- With the token, such a process can also list the names and the
  descriptions of the secrets of the org. The list gives no value.
- Risk: while a turn of its workspace runs, such a process can also make a
  run call in the name of that turn. It then gets the value of each secret
  that the session of that turn may use, with no request.
- Risk: while a turn of its workspace runs, such a process can also make
  images that the [image login](image-calls.md#terms) of the sender pays
  for, as [Risks](image-calls.md#risks) says.
- Risk: a turn that such a process starts through the session calls uses
  the grants of its workspace and its session with no request
  (secrets decision 5 C). [Secrets](secrets.md#turns-that-no-person-started)
  states this risk.
