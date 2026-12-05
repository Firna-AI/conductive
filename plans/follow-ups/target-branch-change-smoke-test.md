# Smoke-test the target branch change

- **Severity:** Medium. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Post-merge task.
- **Added:** 2026-12-04, from the branch `calummoore/change-base-branch-e2ho`, the post-merge tasks and the development smoke test of its plan.
- **Location:** `worker/features/workspace-retarget.ts`, `worker/github/refresh.ts`, `src/ui/components/chat/TargetChangedLine.tsx`.
- **Reason:** The call writes to GitHub with the sender's token and moves a real cloud computer, so only the deployment with a real GitHub repository shows the whole path.

- **Terms:**
  - **Target branch:** the stored base branch of a workspace. The pull request bar, Create PR, Changes, and `gh` in the cloud computer use it.
  - **The call:** the workspace tool call `retarget_workspace`, or `conductive workspaces retarget --base-branch BRANCH`, that changes the target branch.
  - **Follow rule:** while the workspace branch has an open pull request outside the merge queue, the target branch is the base of that pull request on GitHub.
  - **Target note:** the chat line in each session that names a new target branch and what changed it.
- **Background:** The branch added the call and the follow rule. Vitest covers the Worker route, the fake GitHub server, the saved cloud move, and the note. The branch did not run the call from a workspace on the development page, because a tool call needs a workspace token and an active agent turn there. No check has run against GitHub or a cloud computer.
- **Task:**
  1. In a test workspace with no pull request, ask the agent to change the target branch to another branch of the repository. Check that the reply names the new target, that the pull request bar and Changes use it, and that each session shows the target note with the member and the session chip.
  2. Open a pull request from that workspace. Ask the agent to change the target branch again. Check that the pull request on GitHub has the new base, and that the bar and Changes follow.
  3. Change the base of the pull request on GitHub by hand. Check that the target note names the pull request, and that Changes follows after the cloud computer fetches the new base.
  4. In the cloud computer terminal, run `git config branch.<workspace branch>.gh-merge-base` and check that it names the new target.
- **Impact if no action:** A defect at the boundary with GitHub or the cloud computer can reach members without notice.
- **Needs:** The deployment at `conductive.build`, a test repository with at least two branches, and a member with write access to it.
- **Done when:** All four steps give the expected result, or each failure has its own follow-up item.
