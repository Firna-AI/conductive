# Merge queue calls

This doc holds the requirements and the decisions in force for the calls
of the workspace tools that read and change the merge queues of the org.
It belongs to [Agent tools](agent-tools.md). [Merge queue](merge-queue.md)
holds the rules of each queue, and the calls keep them.
[Agent tool access](agent-tool-access.md) states what each call reaches,
which calls need an active turn, and the rights of the sender. The terms
are those of [Merge queue](merge-queue.md#terms), of
[Agent tool access](agent-tool-access.md#terms), and of the
[architecture doc](../architecture.md#terms).

A decision number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. A queue
tools decision number, such as queue tools decision 1, names the dated
record of one decision of the change that adds these calls. Its plan keeps
these records while the change is open. Its pull request keeps them after
the merge.

## The calls

| Call | MCP tool | CLI command | Route | Needs |
| --- | --- | --- | --- | --- |
| List the merge queues | `list_merge_queues` | `conductive merge-queues list` | `GET /v1/tools/merge-queues` | The workspace token |
| Add an entry | `add_queue_entry` | `conductive queue-entries add` | `POST /v1/tools/workspaces/{workspaceId}/merge-queue/add` | An active turn |
| Remove an entry | `remove_queue_entry` | `conductive queue-entries remove` | `POST /v1/tools/workspaces/{workspaceId}/merge-queue/remove` | An active turn |
| Move an entry | `move_queue_entry` | `conductive queue-entries move` | `POST /v1/tools/workspaces/{workspaceId}/merge-queue/move` | An active turn |
| Merge an entry | `merge_queue_entry` | `conductive queue-entries merge` | `POST /v1/tools/workspaces/{workspaceId}/merge-queue/merge` | An active turn |

- Both workspace tools give the five calls. Their names follow decision
  278.
- Their routes are on `api.conductive.build`, as the routes of the other
  calls are. Reason: the other writes of one workspace use `POST` on a
  fixed action path, and the token gate of the machine host keeps one list
  of routes.
- Each write takes the workspace of its entry. A write that names no
  workspace names the calling workspace, as
  [Reach](agent-tool-access.md#reach) says. In a route, `current` names
  the calling workspace.
- The calls add no screen. The app shows each change of an agent in the
  same way as a change of a member.

## Which entries an agent may change

- The read gives the queues of the org of the calling workspace. The
  writes change the entry of each workspace of that org (queue tools
  decision 1 B). No call reaches the entries of another org.
- Each write acts for the sender, with the rights of the sender in the
  app, as
  [The rights of the sender](agent-tool-access.md#the-rights-of-the-sender)
  says. So a write needs the GitHub write access or more of the sender to
  the repository, as a change in the app does (decision 221).
- A sender without that access gets HTTP 403 with the error code
  `merge_queue_write_required`. Nothing changes.
- Each write makes the change of its action in the app, with the same
  checks. It keeps the rules of [Merge queue](merge-queue.md): the units,
  the leave, the readiness, and the token of the queuer.
- A change that the app refuses gets the refusal of the app, with its
  error code. Nothing changes.
- In the rules of the queue, the sender is the member who acts. So the
  sender is the queuer of an add and the merger of a merge.
- Reason: agents can then view and control each queue under the rules of
  the tools in force. Agents can already make an entry leave with an
  archive or with `gh`.
- Risk: an agent can remove or re-order the entries of other members in
  the name of the sender. A removed entry loses its place.
- The writes have no approval step. Reason: decision 277 rejected an
  approval for each call. The tool descriptions tell the agent to change a
  queue only when a member asks, as [Tool descriptions](#tool-descriptions)
  says.
- The turns of automation runs follow the same rules as every other turn.
  Reason: a smaller reach for those turns was rejected, as
  [Reach](agent-tool-access.md#reach) says.
- These ways were rejected (queue tools decision 1):
  - Writes only on the entry of the calling workspace. All calls would
    then not keep one reach. It also protects little, because an agent can
    send a message to the agent of another workspace.
  - Removals and moves only on the entries whose queuer is the sender. It
    adds a second set of rights below the rights of the app, against
    decision 277, and a new refusal.
  - An org setting that turns on the writes, for the cost of an org
    setting that [Reach](agent-tool-access.md#reach) gives.
  - A bot, the org, or the workspace owner as the actor. Work on GitHub
    always runs as a member (decision 50).

## Restack turns

- A change through the calls starts the steps of the queue, as the same
  change in the app does. So it can start restack turns in other
  workspaces of the org.
- Each restack turn goes as a message of the queuer of its entry, as
  [Restack turns](merge-queue-stack.md#restack-turns) says. It does not go
  as a message of the sender. So Git and `gh` in that turn use the GitHub
  token of that queuer.

## List the merge queues

- `list_merge_queues` is a read. It needs only the workspace token, and no
  active turn (decision 257).
- It gives the queues of the org of the calling workspace. It can take a
  repository ID, as the
  [repository list](create-call-lists.md#repositories) gives it. It then
  gives only the queue of that repository.
- Each queue gives its repository, its default branch, and its entries in
  place order, from place 1.
- Each entry gives its place, its unit, its state, and the number of its
  pull request. It also gives its workspace, with the ID, the number, the
  name, the link, and the branch.
- When the queue stores them, an entry also gives what it waits for, the
  pull request that blocks it, and the entries that leave with its
  removal.
- Reason: an agent needs these facts to choose a call.
- The read gives only the queues that have entries, as the Merge queue
  group shows them. A repository ID that matches no such queue gives an
  empty list. Reason: the other list calls give an empty list for a filter
  that matches nothing.
- Two orgs can save the same repository. The read gives only the entries
  of the org of the calling workspace, as
  [One queue for each repository](merge-queue.md#one-queue-for-each-repository)
  says.
- The read names no queuer. It does not say whether the sender has write
  access. Reason: write access is a fact of the viewer, and a read has no
  sender (decisions 257 and 282). The app names no queuer either.
- Every member already sees each queue of the org. So the read shows the
  members no new fact.
- The read gives the real branch names, as the other replies of the tools
  do. Reason: the labels that hide secret values are for the screens, as
  [Secrets that users enter](tokens-and-secrets.md#secrets-that-users-enter)
  says.

## Add an entry

- `add_queue_entry` takes a workspace. It adds the workspace to the queue
  of its repository, as
  [Add to merge queue](merge-queue-in-the-app.md#add-to-merge-queue) does.
- The sender becomes the queuer of the new entry. Reason: the app makes
  the member who adds the queuer.
- So an automatic merge whose highest layer is this entry uses the stored
  GitHub token and the merge method of the sender, as
  [The merge](merge-queue.md#the-merge) says.
- The workspace must be able to join, as
  [Who may join](merge-queue.md#who-may-join) says. An add on a draft
  first marks it ready for review with the GitHub token of the sender.
- An add on an upper workspace of a member stack also adds each lower pull
  request of the stack that is not queued yet, as
  [Member stacks](merge-queue.md#member-stacks) says.
- The new unit joins in the last place, at the top of the stack.
- The reply gives the queue of the repository after the change.
- An add sets no wake for the agent when the entry merges or fails.
  Reason: a member handles each failure, as
  [Failures](merge-queue.md#failures) says. An add that wakes the agent on
  a failure was rejected for that reason.

## Remove an entry

- `remove_queue_entry` takes a workspace and an optional choice to remove
  the entries above it: `removeEntriesAbove` in the MCP tool, and
  `--remove-entries-above` in the CLI.
- A removal runs the leave step, as
  [Remove from queue](merge-queue-in-the-app.md#remove-from-queue) does.
  The entry loses its place.
- A removal of a lower entry also removes the entries above it in its
  unit, as [Member stacks](merge-queue.md#member-stacks) says. Those
  entries can belong to other members.
- Such a removal needs the choice (queue tools decision 3 B). When the
  choice is absent or false, the Worker refuses the call with HTTP 409 and
  the error code `merge_queue_removal_confirmation_required`. Its message
  names the entries that would leave. Nothing changes.
- A removal that takes no other entry needs no choice.
- The reply gives the queue of the repository after the change.
- Remove from queue in the app keeps its question. Its route does not
  change.
- Reason: Remove from queue asks first in the app, and its question names
  the upper entries that leave. The choice keeps that question for the one
  case where an agent can miss the effect, at the cost of one field. A
  close of a session with a running turn needs a choice in the same way,
  as [Close a session](session-management.md#close-a-session) says.
- These ways were rejected (queue tools decision 3):
  - No choice, with the entries that leave in the read and in the reply.
    The agent then learns the effect only after the change.
  - A list of the workspaces that the agent expects to leave, which the
    Worker compares with the removal. It adds one more input to each
    removal.
  - A choice on every removal. The call already names the one entry that
    leaves.

## Move an entry

- `move_queue_entry` takes a workspace and a target. The target is the ID
  of a workspace of the unit that the entry moves before, or `null` for
  the end of the queue, as a drop in the app.
- A move takes the whole unit of the entry, as a drag does. It never
  splits a unit.
- A move rebuilds the GitHub stack of the queue, as
  [Re-order](merge-queue-stack.md#re-order) says. It cannot put an entry
  ahead of a layer that merges.
- The reply gives the queue of the repository after the change.
- One call that sets the whole order was rejected (queue tools decision
  1). The move call already reaches each order, one unit at a time, as a
  drag does. An entry that such a call leaves out would also lose its
  place.
- Merge now, which moves an entry to place 1, has no call of its own.
  Reason: decision 316 rejected it, and the move call gives the same
  result.

## Merge an entry

- `merge_queue_entry` takes a workspace and `ahead`: the number of entries
  ahead of it in the queue. It works as
  [Merge on a queued workspace](merge-queue-in-the-app.md#merge-on-a-queued-workspace)
  does (queue tools decision 2 B).
- The call asks the queue to merge up to that entry as its next step,
  without the wait for the layer above, as
  [The merge](merge-queue.md#the-merge) says. The entries ahead land with
  it.
- The merge uses the GitHub token and the merge method of the sender.
  GitHub then shows the sender as the merger.
- The call lands only ready entries. The entry and each entry ahead of it
  must be in the same GitHub stack and ready to merge.
- The Worker refuses an `ahead` that is not the place of the entry minus
  one, as the app does. Reason: the merge then lands only the entries that
  the agent counted, as Merge in the app lands only what its label names.
- That refusal is HTTP 409 with the error code `merge_queue_not_ready`.
  The same error covers layers that are not ready and work that is not
  pushed.
- The reply comes at once, with the queue whose entries now merge. Reason:
  the app route also replies before the merge ends, and an agent can read
  the queue again.
- When the send of the merge fails, the queue sends it again later. The
  reply can then show the entries as queued. A second call then gets HTTP
  409 with the error code `merge_queue_merging`.
- Reason for the call: the agent then uses the checked path of the queue,
  not `gh pr merge`.
- Risk: an agent can land the ready entries of other members at once,
  without the wait of up to 15 minutes. A merge into the default branch
  can deploy at once.
- These ways were rejected (queue tools decision 2):
  - No merge call, so that only the queue merges ready entries. A member
    must then press Merge for an urgent merge.
  - A direct merge outside the queue. Decision 316 rejected it.
  - A merge after the approval of a member. Decisions 228 and 277
    rejected it.
  - A block of `gh pr merge` on a queued pull request. The GitHub user
    token goes to GitHub directly, so the Worker cannot filter its calls.
- The tools have no call for
  [Merge stack](merge-queue-in-the-app.md#merge-stack). Reason: it needs
  the stack facts that only the bar shows. An agent can add the upper pull
  requests instead.

## Tool descriptions

- The help of the CLI and the descriptions of the MCP tools say these
  things:
  - Each change needs an active turn, reaches each workspace of the org,
    and acts as the sender, with the GitHub write access of the sender.
  - The agent changes a queue only when a member asks.
  - Before a removal, the agent tells the member which entries leave with
    it. A removal that takes upper entries needs the choice of
    [Remove an entry](#remove-an-entry).
  - A merge lands the entry and each entry ahead of it at once.
  - After `merge_queue_not_ready`, the agent pushes its work, and then
    reads the queue again.
  - After a failed send of a merge, the reply can show the entries as
    queued, and a second call gets `merge_queue_merging`.
  - The agent never merges a queued pull request with `gh pr merge`
    (queue tools decision 2).
- [What the instructions hold](agent-instructions.md#what-the-instructions-hold)
  states the guidance of the agent instructions on the queue calls.

## Older tools and Workers

- The calls only add to the tools and to the Worker. Older tools do not
  offer them.
- A newer tool can meet an older Worker, such as after a rollback. That
  Worker replies HTTP 501 with no error code. The tools then say that the
  Worker does not have the call yet, as
  [Workspace tools](agent-tools.md#workspace-tools) says.
