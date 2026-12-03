# Workspace commands

[Workspace tool calls](calls.md#the-calls) lists the CLI and MCP names.
[Reach, turns, and rights](calls.md#reach-turns-and-rights) describes
access to the calls.

## Create a workspace

Create inherits the calling workspace's org and owner.
An omitted model or effort uses the owner's default.
Create uses fast mode only with `--fast true`, for a marked model.
An omitted section uses the org's default section.
`--parent ID` makes a sub-workspace. Agents usually pass their own workspace ID from their instructions.
Nest work that belongs to the calling workspace's task: a part of a large task that can run in parallel, follow-up work that the task starts, work in another repository for the same task, or a change that needs its own pull request. Each separate pull request needs its own workspace. Omit `--parent` for unrelated work. When a member names the place, follow the member. See [When to nest](../docs/protocol/sub-workspaces.md#when-to-nest).
The sub-workspace joins its parent's section. A supplied `--section` has no effect with `--parent`.
Nesting stops at depth 3. A create under a workspace at depth 3 fails with `nesting_limit`.
The error gives the `parentId` for a sibling. Pass that ID with `--parent`.
Start the sibling's name with a one-word group prefix, such as "Limits: ".
The create reply can give a `notice` about the section, as [Sub-workspaces](../docs/protocol/sub-workspaces.md) says.
`--start-branch` supplies the first commit of the workspace branch.
`--base-branch` sets its pull request target and Changes comparison.
With neither option, both branches use the repository default.
With only one option, both use that branch.
The MCP fields are `startBranch` and `baseBranch`.
Each named non-default branch gets the [branch check](../docs/protocol/start-from-a-branch.md#the-branch-check) with the calling turn sender's GitHub token.
Creation replay runs before that check and keeps the original branches.
The first message runs as the sender of the calling turn.
`--name` gives an optional workspace name, and `--first-session-title` an optional title of the first session.
Their help says: "Use plain words separated by spaces. Avoid underscores unless the user tells you to add them."
The Worker keeps the first line with text, makes white space single, removes a final full stop, and cuts at 60 Unicode code points.
It keeps whole words when possible and keeps an ellipsis.
It keeps each underscore, as [Names from the workspace tools](../docs/protocol/tool-names.md#the-name-rule) says.
A blank result counts as no name, and the app shows "Untitled".
The name does not change the branch.
The create answer holds the stored name, the first session ID, and its absolute `sessionLink`.
It also gives the initial accepted `turnId`. An older Worker can omit that field.
Create gives the complete workspace record, with its number and canonical web link.
That record gives `parentId`, or `null` for a top-level workspace.
That record also gives `github`, the GitHub summary of the workspace, or null.
A repeat with the same `--request-id` returns the first workspace, session, and message.
An omitted ID makes a new ID for that call only.
So keep and pass the same ID to retry without a second workspace.

## List workspaces

`workspaces list` without options returns every workspace in the org that is not removed, including archived workspaces.
A removed workspace is an archived workspace whose 14 days of Restore ended, so it left the list of the app, as [Removed workspaces](../docs/protocol/workspace-life.md#removed-workspaces) says.
Each list item gives its number, canonical web link, name, branch, and state.
It also gives `parentId`, or `null` for a top-level workspace.
Its owner gives the member ID, GitHub login, and display name, with no avatar.
The filters combine, and each filter is optional:

- `--owner` takes an exact member ID, never a login. An unknown ID gives
  an empty list.
- `--parent` takes a workspace ID and selects only its direct sub-workspaces.
  An unknown ID gives an empty list.
- `--state` takes one workspace state: `working`, `input`, `unread`,
  `ready`, `starting`, `stopped`, `error`, or `archived`.
- `--repository` takes a repository ID.
- `--query` matches part of the name, in any letter case.
- `--updated-since` takes a signed epoch time in milliseconds, as a safe
  integer. It selects newer activity.
- `--archived true` selects archived workspaces, and `--archived false`
  the others.
- `--removed true` selects only removed workspaces. `--removed false`
  selects the others, as a call without the option does.

So without `--removed`, `--archived true` and `--state archived` give only the archived workspaces that are not removed.
`--archived false --removed true` gives none.

`--limit` takes 1 to 100, and `--offset` the number of entries to skip.
A reply to a call with a limit gives `hasMore`.
`sessions list` takes the same two options.

The tools have no mine filter and no login lookup.
For the workspaces of the member who sent a message, pass the member ID from the sender line of that message.
[Sender IDs](../runner/agent-tools.md#sender-ids) gives that line.
For another member, take the ID from the owner fields of a listed workspace.
Do not infer an owner from the workspace token or the active turn.

## Read and change a workspace

`workspaces get` gives the list fields with the repository, base branch, section, creation and newest activity times, and archive, restore, and removal times.
It also gives `parent`, a list entry or `null`, and `depth`, counting each stored parent link.
Its `children` gives the direct sub-workspaces, oldest first, including archived ones.
It also reads an archived workspace, also a removed one, whose state stays `archived`.
`workspaces rename`, `move`, `retarget`, and `archive` reply with the same details.
A rename uses the name rule, and no automatic name replaces it later.
A blank result gets HTTP 400 `invalid_input`.
A section-only move puts a top-level row first in the section, with its whole tree.
A section-only move of a nested row moves nothing. Its reply gives a `notice` that names the top-level workspace to move instead.
For a parent change, pass `--parent ID` or MCP `parentId` to nest the whole tree under that parent.
Pass `--top-level` or MCP `topLevel: true` to take the tree out of its parent.
A move needs a section, a target, or both. A call with two targets gets `invalid_input`.
`topLevel: false` gives no target. A null `parentId` gets `invalid_input`.
A nest joins the parent's shown section. Another named section gives a `notice`.
A take-out puts the tree first in the named section, or in its shown section when no section is named.
A target equal to the current place changes nothing.
The Worker refuses a loop with `nesting_cycle` and a move past depth 3 with `nesting_limit`.
The depth error names the deepest workspace and the deepest allowed parent depth.
These checks cover archived links and leave the tree unchanged on refusal.
An archived parent is allowed. An archived moved workspace gets `workspace_archived`.
[Parent changes](../docs/protocol/parent-changes.md) states the requirements.
CLI JSON and MCP text and structured results keep all these reply fields.
An archive makes the same change as Archive in the app. A member can restore the workspace for 14 days. Then the workspace is removed.
Archiving the calling workspace ends the calling turn, so the caller can miss the reply.

### Change the target branch

`conductive workspaces retarget --base-branch BRANCH [--workspace ID]`
and MCP `retarget_workspace` change the target branch for pull requests
and Changes. Both send `POST /v1/tools/workspaces/{workspaceId}/retarget`
with `{ baseBranch: string }`. Omit the workspace ID to use the calling
workspace.

Every org member can make this call in an active turn. If the workspace
branch has an open pull request, the call changes its base on GitHub with
the turn sender's GitHub access.

The reply gives the target in `workspace.baseBranch`. After a GitHub edit,
`notice` names the pull request and its new base. A queue notice reports
when the workspace leaves the merge queue or when that leave is pending.
If the queue still holds the workspace with no open pull request, the
reply gives the current target and asks you to try again after it leaves.

The cloud computer targets the new branch after it fetches that branch.
Until then, use `gh pr create --base BRANCH` to open a pull request to
the new target. If GitHub cannot answer, the call returns HTTP 502
`github_unavailable`. Try again.

[Change the target branch](../docs/protocol/workspace-management.md#change-the-target-branch)
gives the full reply and refusal rules.

## Workspace links and related lists

A workspace link in a message names that workspace.
A workspace link in an answer shows as a chip.
The number is a display label. Links keep the workspace ID.
`repositories list` returns the repositories that a create accepts, with IDs and the current repository mark.
`sections list` returns the org's sections in sidebar order, with IDs and the default section mark.
`models list` returns the app's models, their agents, efforts, and boolean `fast` marks.
It gives the owner's default choice with fast mode off.
The default choice falls back to the app default, then to `null`.
[Repository, section, and model lists](../docs/protocol/workspace-calls.md#repository-section-and-model-lists) gives the list rules and errors.
