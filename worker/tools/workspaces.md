# Workspace calls

This page belongs to the [agent workspace tools](README.md). It gives the
code paths of the workspace get, rename, move, retarget, and archive routes, the
options of the workspace list, and the replay of a create.
[Workspace calls](../../docs/protocol/workspace-calls.md) states their
requirements. [Agent tool access](../../docs/protocol/agent-tool-access.md)
states the reach, the turn rule, and the rights of the sender.
[Rust tool contracts](../../crates/cnd-runner-interface/src/tools/mod.rs) own the request and reply types.
[agent-workspaces.test-support.ts](../../src/shared/agent-workspaces.test-support.ts) holds the
path builders of the tests, `agentWorkspacePath` and `agentWorkspacePaths`.

[Workspace tool calls](../../tools/calls.md#workspaces) lists the CLI and
MCP calls, the list options, the first session title, and the create request ID.

## Routes and access

| Call | Route | Reply |
| --- | --- | --- |
| Get | `GET /v1/tools/workspaces/<workspaceId>` | `AgentWorkspaceResponse` |
| Rename | `POST /v1/tools/workspaces/<workspaceId>/rename`, with `name` | `AgentWorkspaceResponse` |
| Move | `POST /v1/tools/workspaces/<workspaceId>/move`, with a section, a parent target, or both | `AgentWorkspaceResponse` |
| Retarget | `POST /v1/tools/workspaces/<workspaceId>/retarget`, with `baseBranch` | `AgentWorkspaceResponse` |
| Archive | `POST /v1/tools/workspaces/<workspaceId>/archive` | `AgentWorkspaceResponse` |

- `workspace-routes.ts` matches these fixed routes. A read allows only GET,
  and a write allows only POST.
- The reserved target `current` resolves to the calling workspace from its
  token. Each other target must be a workspace of the calling org. An
  unknown target gives HTTP 404 `workspace_not_found`.
- A get needs only the workspace token. It also reads an archived
  workspace, also a removed one.
- A write calls `requireCallingToolTurn`. The stored active turn gives the
  sender. The sender must still be a member of the org who is not
  suspended. The request supplies no identity.
- A write reads the target before it acts. Its reply reads the target again,
  so it shows the stored result.

## Workspace details

`toolWorkspaceDetail` in `workspace-data.ts` builds `AgentWorkspaceDetail`:

- the fields of a list entry, with the owner as `id`, `githubLogin`, and
  `displayName`, and no avatar. A missing display name is `null`.
- the repository as `id`, `fullName`, and `defaultBranch`
- `baseBranch`: the stored base branch, else the repository default branch
- the section as `id` and `name`
- `createdAt`, and `lastActivityAt`, the row's `updated_at`, whose age the
  workspace list of the app shows
- `archivedAt`, and `restoreUntil` while a sandbox is kept
- `removedAt`: for a removed workspace, the time of the removal, 14 days
  after `archivedAt`. Else `null`. A removed workspace keeps the state
  `archived`.
- `parentId`, the stored parent ID or `null`, and `parent`, its list entry or `null`
- `depth`, counting stored parent links, including archived ancestors
- `children`, the direct sub-workspaces, oldest first, including archived ones

For live workspaces, the section comes from the shared
[row placement helper](../../src/shared/workspace-tree.ts).
For archived workspaces, it is the workspace's own section.
The helper takes top-level rows in their existing order, including archived rows.
It removes archived middle rows in place and keeps their shown sub-workspaces there.
A live row with no live ancestor uses its own section and input place.
The Archive write gives promoted rows their first places.
[The place of a row](../../docs/protocol/sub-workspaces.md#the-place-of-a-row)
states the rule.

## Rename and move

- Both writes call `changeWorkspaceMetadata` in the
  [app API](../app-api/README.md#key-code). The browser route uses the same
  function. It keeps the app's member check, the refusal of an archived
  workspace with HTTP 409 `workspace_archived`, and the section check with
  HTTP 404 `section_not_found`. It also keeps the guarded D1 write and the
  publication of the workspace metadata.
- A rename cleans the name with `sessionTitleFrom`, as
  [Names from the workspace tools](../../docs/protocol/tool-names.md) says.
  A blank result gives HTTP 400 `invalid_input`. The branch stays.
- The stored name blocks later automatic titles, because the app names only
  a workspace without a name.
- A section-only move puts the workspace first in its destination section. A move to
  the section that already holds the workspace changes nothing.
- A top-level row moves with every descendant, including archived ones.
  `writeWorkspaceTree` in [feature-workspaces-data.ts](../app-api/feature-workspaces-data.ts)
  selects the current descendants and top-level rows with recursive SQL
  inside its D1 batch. It ranks those top-level rows and writes each
  descendant's section. `RETURNING` supplies the moved IDs for metadata
  publication. The current-section check also runs inside the batch.
- A section-only move of a nested row changes nothing. The route still runs the existing member,
  workspace, and section checks. `readWorkspaceMove` reads the shown
  top-level workspace with the shared rule for the reply's `notice`:
  "Move W-<number> to move this workspace."
- A top-level row whose parent is archived moves independently.
  Restore of an ancestor shows it under the nearest live ancestor again.
- `workspace-move-input.ts` accepts `parentId` or `topLevel: true` as the
  target. With a target, `sectionId` is optional. Two targets, a null
  parent, or no section and no target get `invalid_input`.
- With a target, `changeWorkspaceMetadata` calls
  [workspace-parent-change-data.ts](../app-api/workspace-parent-change-data.ts).
  Its batch checks the current tree, pending creates, parent depth, archive
  state, membership, and section. It changes the parent link and each
  descendant's section together. It keeps the creator link.
- A nest follows the parent's shown section. A conflicting section gives
  the same notice as a create. A take-out puts the tree first in the named
  section, or in its shown section. A target equal to the current place
  changes nothing. [Parent changes](../../docs/protocol/parent-changes.md)
  states the placement rules and errors.

## Retarget

- [Change the target branch](../../docs/protocol/workspace-management.md#change-the-target-branch)
  states the rights, errors, and reply.
- [workspace-write-composition.ts](workspace-write-composition.ts) sends
  the request to `retargetWorkspace` on the target workspace object.
  It uses the sender and session of the stored calling turn.
- [workspace-retarget.ts](../features/workspace-retarget.ts) checks the
  member, workspace, and lifecycle state in the GitHub refresh queue.
  [retarget.ts](../github/retarget.ts) checks the branch and reads the
  open pull request with the sender's GitHub access. It edits the pull
  request with that access when its base needs to change.
- The call writes the target record, then saves the move and chat notes
  together before it refreshes the GitHub state. A scheduled GitHub read
  finishes that save after an interruption. If GitHub cannot finish the
  refresh, the object schedules another read. A fresh read can recover
  from a lost GitHub write reply.
- For a queued workspace, the object delegates the record and move to the
  existing [merge queue leave](../../docs/protocol/merge-queue.md#leaving-the-queue).

## Archive

- An archive calls the `archiveWorkspace` RPC of the workspace object, as
  the Archive of the app does. `workspace-write-composition.ts` makes this
  call with the sender as the user.
- Only the workspace owner or an org admin can archive. Any other sender
  gets HTTP 403 `archive_forbidden`, and nothing changes.
- An archive of an archived workspace changes nothing.
- The Archive batch selects its first live descendants through archived
  rows and gives them the archived row's section. Oldest first, they take
  consecutive places from the archived row's place. In that same guarded
  statement, each other row of the section above that place, live or
  archived, gains the promoted count minus one. With zero or one promoted
  row, no other row changes place. All other stored places stay.
  The shared tree-write helper writes these places only when Archive wrote.
- An archive of the calling workspace stops its sandbox and revokes its
  token. So the calling turn ends, and the caller can miss the reply.

## Workspace lists

`workspace-input.ts` reads the query options of `GET /v1/tools/workspaces`.
`listToolWorkspaces` in `workspace-data.ts` applies them.

| Option | Value |
| --- | --- |
| `ownerId` | An exact member ID. An unknown ID gives an empty list. |
| `parentId` | An exact workspace ID, for direct sub-workspaces. An unknown ID gives an empty list. |
| `state` | One workspace state. |
| `repositoryId` | An exact repository ID. |
| `query` | Text after trimming. A blank value counts as no option. |
| `updatedSince` | Signed epoch milliseconds, a safe integer, with no lower bound. |
| `archived` | `true` or `false`. |
| `removed` | `true` or `false`. A call without it counts as `false`. |
| `limit` | 1 to 100. |
| `offset` | A nonnegative safe integer. |

- The options combine with AND.
- `query` is a literal substring of the name. Both sides compare in
  Unicode lower case. A workspace without a name matches no text.
- `updatedSince` compares with the row's `updated_at`.
- `archived` uses the archive time and the archived state of the row.
- `removed` uses the archive time of the row. The row is removed when
  that time plus the 14 days of Restore is at or before the time of the
  read. So without `removed`, `archived` true or `state` archived gives no
  removed row. `archived` false with `removed` true gives an empty list.
- The list keeps creation order, with the ID as the tie breaker.
- `hasMore` is in the reply only when the call gives a limit.
- A malformed option gives HTTP 400 `invalid_input`.
- A call without options gives every workspace of the org that is not
  removed, also the archived ones.
- The owner filter reads no login and has no mine form.
- Each list entry gives `parentId`, or `null` for a top-level workspace.
- An empty `parentId` is malformed, as an empty `ownerId` is.

## Creation replay and first title

- `createFromTool` in `create.ts` hashes the operation, the calling
  workspace, the calling session, the sender, and the request ID. The hash
  is the ID of the first message.
- A create without `requestId` hashes a new random value, so it never
  replays. The current CLI and MCP server send a new request ID when the
  agent gives none. Tools from an older org image send none.
- `replayWorkspaceCreation` runs before the current defaults, the
  parent and depth checks, the repository check, the section choice, and the name cleaning. It calls
  `replayCreation` in the [lifecycle](../lifecycle/key-code.md), which
  joins the saved claim, plan, and admission of that message ID.
- So overlapping retries join one workspace and one provider allocation.
  After a restart or a lost reply, a retry keeps the workspace, its number,
  its session, its message, its choice, and its first message. The reply
  shows the current workspace metadata.
- A retry of an accepted create whose first start failed returns the same
  HTTP 502 `workspace_start_failed`. It allocates no second computer and
  does not retry the start.
- `firstSessionTitle` travels in the creation plan, in its
  `first_session_title` column, and in the start job, to the
  [chat first-message admission](../chat/key-code.md). Admission cleans the
  title once with `sessionTitleFrom`. It saves the title in the same
  transaction as the session, before the message.
- A blank title leaves the session without a title. A stored title blocks
  the workspace title from replacing it.
- `workspace-create-composition.ts` accepts the first message, records the
  calling workspace as the creator, and waits for the creation.
- `parentId` travels through `ToolWorkspaceCreation`, the lifecycle request,
  the creation plan's `parent_workspace_id`, and the start job to the workspace insert.
  A replay keeps that parent even when the repeated input names another one.
- Before a new creation claim, the lifecycle waits for a pending parent's
  saved admission or failure. The wait has the workspace start limit of
  20 minutes. A failed unadmitted parent or a missing parent gets HTTP 404
  `workspace_not_found`: "The parent workspace is not available."
  An admitted parent stays available after a later start failure.
  The parent read stays within the calling org. A replay checks its saved
  parent before it queues a pending creation.
- The insert reads the parent's own section in the statement that creates the workspace row.
  It also checks the parent's depth again inside the insert batch.
  `sectionId` still passes the org section check.
  When it differs from the inherited section, the saved admission and the create reply give a `notice`.
  An omitted section beside a parent stays omitted in the plan, so it gives no notice.
- `saveWorkspaceToolCreator` in `composition-data.ts` writes `created_by_workspace_id`.
  The separate `parent_workspace_id` stores the parent chosen by the create call.

## Tests

[handler.management.test.ts](handler.management.test.ts) checks the management route inputs and replies.
The [Rust tools crate](../../crates/cnd-tools/README.md) tests CLI and MCP request construction.

- `workspace-reads.test.ts`: token-only reads of archived and removed
  workspace facts, the removal time, the parent, depth, direct children,
  shown section, and the refusal of another org.
- `workspace-actions.test.ts`: a rename that automatic naming keeps, stale
  and archived writes, moves to a section top, unchanged same-section moves,
  stored-sender archive rights, and a self-archive that stops its turn and
  revokes its token.
- `workspace-tree-actions.test.ts`: a nested move's notice, its unchanged
  placement and activity time, its existing section check, and a tree move
  that also publishes a descendant's changed metadata.
- `workspace-parent-moves.test.ts`: parent move routes, target input,
  inherited section notices, and publication of each moved record.
- [Parent change tests](../app-api/workspace-parent-change.test.ts),
  [refusal tests](../app-api/workspace-parent-refusals.test.ts), and
  [race tests](../app-api/workspace-parent-races.test.ts): tree sections,
  places, unchanged targets, archived parents, all refusals, crossing moves,
  pending creates, and the second create depth check.
- [Corrupt tree tests](../app-api/workspace-tree-corruption.test.ts): bounded
  reads through repeated parent IDs in stored rows.
- `workspace-lists.test.ts`: each filter alone and together, removal at
  the 14-day boundary, default lists without removed workspaces, paging
  edges and `hasMore`, the direct-parent filter, and malformed options.
- `session-management-reads.test.ts`: session lists, session and message
  reads, and transcripts by ID after workspace removal.
- `handler.management.test.ts`, with `management-cases.test-support.ts`:
  the `removed` filter through the list route.
- The Rust tools crate: the `removed` filter of the CLI and the MCP
  server, and the removal time in a `get_workspace` reply.
- `workspace-creation.test.ts`, with `workspace-creation.test-support.ts`:
  overlapping creates, a lost reply after a restart or changed defaults, a
  titled first session, and the replay of a failed first start.
- `handler.workspace-parents.test.ts`: parent access, archived parents across repositories,
  the stored depth limit and sibling advice, and the existing section check.
- [workspace-tree.test.ts](../../src/shared/workspace-tree.test.ts): tree order and the place of rows after an archive.
- [workspace-data.test.ts](../lifecycle/workspace-data.test.ts): the parent's section at the insert when a move races with creation.
- [creation-parent.test.ts](../lifecycle/creation-parent.test.ts): the stored
  parent, section notice, replay after an admission restart, pending parent
  admission, failed provisional cleanup, and an admitted parent's later failure.
- [creation-admission-wait.test.ts](../lifecycle/creation-admission-wait.test.ts):
  a saved creation failure without an admission and the bounded admission wait.

## Key code

- [workspace-input.ts](workspace-input.ts) reads and validates each list filter.
- [workspace-data.ts](workspace-data.ts) applies the filters before paging
  and builds workspace details with `removedAt`.
- [lists.ts](lists.ts) and [workspace-routes.ts](workspace-routes.ts) pass
  the injected clock to list and detail reads.
- [workspaces.ts](../../src/shared/workspaces.ts) owns the Restore interval
  and the shared `workspaceRemovedAt` helper.
- [workspaces.rs](../../crates/cnd-runner-interface/src/tools/workspaces.rs)
  defines the list filters and workspace reply fields.
- [Workspace tool adapters](../../tools/README.md) expose the same calls
  through CLI and MCP.
