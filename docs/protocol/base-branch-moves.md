# Base branches: the move in the cloud computer

This page belongs to [Base branches](base-branches.md). It holds the
requirements and the decisions in force for the move that takes the cloud
computer of a workspace to a new base branch. The terms are those of the
[architecture doc](../architecture.md#terms). A decision number names a
dated record, as [Decision numbers](../architecture.md#decision-numbers)
says.

## The fetch and the retry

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
