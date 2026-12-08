# Base branches

This doc holds the requirements and the decisions in force for the base
branch of each workspace. It covers a change by an agent, an open pull
request, the merge queue, and a base branch that GitHub deletes. It belongs
to
[Workspaces and sandboxes](workspaces-and-sandboxes.md), which covers the
start of a workspace and its tools.
[Pull request runs](pull-request-runs.md) says which events start a pull
request run. The terms are those of the
[architecture doc](../architecture.md#terms).

A decision number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. A retarget
decision number, such as retarget decision 1, names one dated decision of
the change that lets an agent change the base branch. Its plan keeps these
records while the change is open. Its pull request keeps them after the
merge.

## The base branch of a workspace

- Each workspace has a base branch, the branch that its work targets
  (decision 507 G):
  - A workspace from New workspace has the target that the member chose,
    as [The target choice](start-from-a-branch.md#the-target-choice) says
    (decision 301). A start from the default branch has the default branch.
  - A workspace from the create call of an agent has the base branch of
    that call (decision 302).
    [Create a workspace](workspace-calls.md#create-a-workspace) gives the
    defaults. A call that names no branch gives the default branch.
  - The run of a schedule or of Run now has the default branch of its
    repository.
  - The run of an opened or pushed pull request has the head branch of that
    pull request.
  - The run of a merged pull request has the base branch of that pull
    request.
- A create that names the default branch as its base gets the same base
  branch as a create that names none. Reason: that base branch then
  follows a rename of the default branch.
- A workspace keeps its base branch at each start: the create, a resume,
  and, on Boat, the restart near day 14 of a stop. The agent runner gets
  the base branch at each start.
- An agent can change the base branch later, as
  [A change by an agent](#a-change-by-an-agent) says.
- After a merge, Continue makes the branch that the pull request merged
  into the base branch of the workspace. When GitHub no longer has that
  branch, Continue takes the default branch, as
  [The base and the new branch](continue.md#the-base-and-the-new-branch)
  says (decision 300). Continue also replaces a base branch that an agent
  set after the merge.
- A repository change makes the latest default branch of the new
  repository the base branch of the workspace, as
  [The base and the new branch](repository-change.md#the-base-and-the-new-branch)
  says.
- A repository change stores that default base as null, as a create and
  Continue do (decision 312). The base then follows a later rename.
  Keeping its name was rejected, because a rename would look like a
  deleted base and give the wrong cause in the pull request bar.
- Outside the merge queue, the workspace follows the base of its open
  pull request on GitHub, as
  [The base of an open pull request](#the-base-of-an-open-pull-request)
  says (retarget decision 1 C). This changes decisions 301 and 304.
- The base branch of a queued workspace follows the queue and GitHub, as
  [The base of a queued workspace](#the-base-of-a-queued-workspace) says
  (decision 313).
- Changes and each diff compare the branch with its base branch, from the
  merge base of the two.
- Reason: the base branch can move while a workspace works. A plain
  comparison would show the newer commits of the base branch as reverted.
- The pull request bar names the base branch, and "Create PR"
  opens a pull request into it, as
  [Banner states](github-banner.md#banner-states) says.
- A pull request that the agent opens with the GitHub CLI, `gh`, targets the
  base branch by default.
- So a pull request run shows only its own work. It sends that work to the
  pull request that started it.
- A comparison with the default branch for every workspace was rejected. A
  pull request run would then show the commits of its pull request as its
  own work. "Create PR" would offer them in a second pull
  request.
- A base that also stores the commit where the branch starts was rejected.
  The merge base already keeps the newer commits of the base branch out of
  Changes.
- A comparison with the head commit alone was rejected, because the run of
  a merged pull request targets another branch.
- Two groups in Changes, the work of the run and the changes of the pull
  request, were rejected. They need a second list in the reports of the
  agent runner.

## A change by an agent

- An agent can change the base branch of a workspace with a call of the
  workspace tools (retarget decision 1 C).
  [Change the target branch](workspace-management.md#change-the-target-branch)
  states the call, its refusals, and its reply.
- Without an open pull request, the call stores its branch as the new base
  branch.
- While the workspace branch has an open pull request, the call changes
  the base of that pull request on GitHub (retarget decision 2 C). The
  base branch then follows that base, as
  [The base of an open pull request](#the-base-of-an-open-pull-request)
  says.
- A new base branch that is the default branch is stored as null, as for a
  create (decision 312). It then follows a later rename.
- The cloud computer then moves to the new base branch, as
  [The move in the cloud computer](#the-move-in-the-cloud-computer) says.
- The call does not merge or rebase the workspace branch. Reason: the
  agent does each step that changes code (decision 220), and
  [Merge latest](command-palette-actions.md#merge-latest) asks it to merge
  the latest target branch.
- The app has no control that lets a member pick another base branch for a
  workspace. Reason: the user asked for a change by an agent.

## The base of an open pull request

- Outside the merge queue, while the workspace branch has an open pull
  request, its base branch is the base of that pull request on GitHub
  (retarget decision 1 C). A draft counts as open.
- Each GitHub read of the workspace compares that base with the stored
  base branch. When the two differ, the Worker stores the base of the pull
  request. The cloud computer then moves to it, as
  [The move in the cloud computer](#the-move-in-the-cloud-computer) says.
- An archived workspace keeps its stored base branch when the pull
  request's base changes. The first GitHub read after
  [Restore](workspace-life.md#restore) follows the pull request if it is
  still open.
- A null stored base compares with the default branch of the same read. A
  base on the default branch is stored as null, as for a create
  (decision 312).
- So after a rename of the default branch, a null stored base stays null.
  The move of [A new default branch on GitHub](#a-new-default-branch-on-github)
  then moves the cloud computer.
- A `pull_request` webhook of the workspace branch, such as `edited`,
  starts a GitHub read. So the base branch follows a new base from a
  member, from an agent that runs `gh pr edit --base`, and from GitHub's
  own retarget of a stack.
- A merged or a closed pull request does not count. The base branch then
  stays until another change, such as a call, Continue, or the move of a
  deleted base.
- A call and a GitHub read of the same workspace change its base branch
  one at a time. Reason: a read must not follow a pull request halfway
  through a call.
- Reason for both ways: only the call and this rule together keep the
  pull request bar, Changes, and the cloud computer on the real target.
- These ways were rejected (retarget decision 1):
  - This rule only, where the agent runs `gh pr edit --base`. It gives no
    way to change the base branch before a pull request opens.
  - The call only. The workspace then does not follow a later new base on
    GitHub: an edit by the agent or a member, or GitHub's own retarget of
    a stack.

## A base branch that GitHub deleted

- When GitHub deletes the base branch of a workspace outside the queue
  with no open pull request, the Worker moves it to the default branch
  (decision 304 and retarget decision 1 C). Continue takes the default
  branch when the merged pull request's base is gone (decision 300).
- Only an answer of GitHub that the branch does not exist moves the base
  branch. A failed read of GitHub keeps it.
- The cloud computer follows the move, as
  [The move in the cloud computer](#the-move-in-the-cloud-computer) says.
  Changes, the diffs, and a pull request that the agent opens with `gh`
  then use the default branch.
- The pull request bar then names the default branch, and a message under
  the bar says that the base moved, as
  [Banner states](github-banner.md#banner-states) says.
- Reason: GitHub can delete a branch after its pull request merges, also
  when another workspace stacks on it. After the move, the bar can read its
  state, and Create PR opens a pull request into a branch that exists.
- These ways were rejected (decision 304):
  - No move. A normal stack then ends with a bar that cannot read its
    state, and Create PR targets a branch that does not exist.
  - A bar state that turns off Create PR. The app then gives no way back.

## A new default branch on GitHub

- When a repository webhook saves a new default branch, each live
  workspace of that repository with a null stored base gets a base move
  (decision 310). Its stored base stays null, because it already follows
  the saved default.
- A workspace with a stored base keeps its base and its cloud target.
- The move uses [the saved move and retry](#the-move-in-the-cloud-computer).
  A running cloud computer fetches the new default branch, then targets
  it. A stopped computer runs the same move when it resumes.
- Reason: the app and cloud computer must agree on the target. An old
  copy can show merged work in Changes and target a branch that is gone.
- These ways were rejected (decision 310):
  - No move. Members would need Continue or a new workspace after each
    rename.
  - A fetch at each start. A running computer waits for its next start,
    and each start needs a token.

## The base of a queued workspace

- The base branch of a workspace in the [merge queue](merge-queue.md)
  follows the queue and GitHub (decision 313). Decisions 301 and 304 stay
  in force for each workspace outside the queue.
- Reason: each queued pull request targets the branch of the layer below
  it, and that branch changes with each join, leave, re-order, and merge.
- A queued workspace stores the branch of the layer below it as its base
  branch. The bottom entry stores a null base, which means the default
  branch, as a create and Continue store it (decision 312).
- Each change of that base runs a base move in the cloud computer. The
  cloud computer first fetches the newest commit of the new base branch,
  and only then targets it, with the saved retry of
  [The move in the cloud computer](#the-move-in-the-cloud-computer)
  (decisions 307 and 308). The fetch uses the token of the workspace
  owner, as [A moved base](github-tokens-worker.md#a-moved-base) says.
- When GitHub changes the base of a queued pull request, such as after a
  merge below it, the stored base moves to the new base on GitHub
  (decision 313). The same change gives the same result when it arrives
  twice, also for the base changes that the queue makes.
- A base change on GitHub that the queue did not make is a leave, as
  [Leaving the queue](merge-queue.md#leaving-the-queue) says.
- After a leave, each workspace whose pull request targets the trunk
  again stores a null base again. An upper workspace of a member stack
  keeps the branch below it as its base, as
  [Leaving the queue](merge-queue.md#leaving-the-queue) says.
- After a merge, GitHub rebases each layer that stays in the queue. So the
  branch of each such workspace gets new commits on GitHub.
- The Worker then syncs the local branch in each such cloud computer, when
  no session runs a turn and the repository folder has no changes. The
  sync fetches the branch. When the local branch is at the old head on
  GitHub, the sync moves it to the new head. Otherwise the queue sends a
  restack turn, as
  [Restack turns](merge-queue-stack.md#restack-turns) says.
- Reason: an old local branch would make the next push of the agent fail,
  or undo the rebase of GitHub.

## The move in the cloud computer

- A move takes the cloud computer to a new base branch. It follows a
  deleted base, a new default branch, a call of an agent, or a new base of
  the open pull request. Each new base of a queued workspace also gets a
  move. Continue and a repository change use their own steps.
- Each move first fetches the latest commit of the new base branch from
  GitHub into the cloud computer. Only after that fetch does the cloud
  computer target the new base branch (decision 307).
- Reason: Changes compare from the merge base. An old copy of the new base
  branch lacks its newer commits, such as a merge commit of the deleted
  branch. Changes would then show merged work as work of the workspace.
- [A moved base](github-tokens-worker.md#a-moved-base) says whose GitHub token
  the fetch uses, and gives the ways that decision 307 rejected.
- Until the fetch succeeds, the cloud computer keeps its earlier target.
  Changes and the diffs then still work, against the earlier base branch.
- One saved retry owns each unfinished move, in the record of the
  workspace and in the cloud computer (decision 308). After each failure,
  it tries again. It waits longer each time, up to a fixed longest wait.
- A new base branch replaces an unfinished move (decision 308). The cloud
  computer then fetches and targets only the newest base branch. Reason:
  the record of the workspace names only that branch.
- Each resume of the cloud computer also runs an unfinished move. A
  failure then does not stop the resume, and the saved retry stays.
- The GitHub read, repository webhook, agent call, or queue step that
  starts a move saves that retry. The retry runs the cloud command
  independently, so a cloud failure cannot fail the bar read or the call.
- Reason: one retry for each move keeps the tries of a long failure few.
  The pull request bar does not depend on the cloud computer.
- A retry inside the GitHub read was rejected (decision 308). A failure in
  the cloud computer then also fails that read.

## The branch of a pull request run

[The branch of a pull request run](pull-request-runs.md#the-branch-of-a-pull-request-run)
states how the run creates and uses its workspace branch.
