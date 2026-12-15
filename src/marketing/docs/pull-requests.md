---
title: Pull requests
description: Create and merge pull requests, use the merge queue, ask agents to fix checks and conflicts, and continue after a merge.
group: Work
order: 50
---

## Before you open a pull request

Use a workspace whose repository the GitHub App can reach.
Your GitHub account also needs permission for the work you want to push.
Joining a Conductive org does not add GitHub permissions to your account.

Review the edits before you push them.
The bar can ask the agent to create a pull request with files not committed or commits not yet pushed.

- [Inspect files and changes](/docs/files-and-changes#inspect-changes)

## Create a pull request with the agent

1. Open **Changes** to review the branch's edits.
2. Open the chat session you want the agent to use.
3. Select **Create PR** in the pull request bar.
4. Read the agent's result in that session.

The action asks the agent to commit the changes, push this branch, and open a pull request.
It targets the workspace's base branch, which is the branch this work will merge into.
A workspace you create targets the branch you select in **New workspace**.
You can choose the default branch as the target instead.
For a pull request run, its first message names the initial target under **Your work goes to**.
On a computer, the pull request bar names the workspace's base branch.
On a phone, the top of **Checks** shows the branch and its base while the branch has no pull request.
After **Continue**, it targets the branch the pull request merged into, or the default branch if that branch is gone.
After a repository change, the workspace targets the latest default branch of the new repository.
Your draft and its attached files stay unchanged.
Conductive then shows the pull request's state for that branch.

Outside the merge queue, Conductive fetches the default branch if GitHub deletes the workspace's base branch.
The cloud computer uses the new base only after that fetch succeeds.
The bar explains that change until a pull request opens.

A workspace that targets the default branch also follows a later rename of that default branch.
This includes a workspace after a repository change.
Conductive fetches the new default before the cloud computer targets it.
A stopped computer completes this move when it resumes.
Outside the merge queue, a workspace that targets another branch keeps that target.

If the computer cannot complete the move, Conductive retries it automatically, also when the computer resumes.
The pull request bar still shows GitHub state while that update waits.

Outside the queue, changing a pull request's target on GitHub leaves the workspace's base unchanged.
Check the target on GitHub before merging after such a change.
The base of a queued workspace follows its pull request's target on GitHub.
If you change that target on GitHub, the pull request leaves the queue.

If the bar shows **No commits yet**, make a change or ask the agent to start the task.
GitHub write access enables the agent actions.
An archived workspace or suspended org keeps only its GitHub links.

## Open the pull request on GitHub

Select the number of the pull request in the bar to open it on GitHub.
On a phone, use **Open on GitHub** at the top of **Checks**.

You can also create the pull request on GitHub yourself:

1. Review the edits in **Changes**.
2. Ask the agent to commit and push the work you want to include.
3. Open the branch on GitHub and complete the pull request there.

You can also ask the agent to create a pull request with the GitHub CLI.
The CLI is authenticated on computers with the current software.

GitHub operations in an agent turn use the person whose message started that turn.
Commands in any workspace terminal use the workspace owner's GitHub account.

Commits in each place name that same person as both author and committer.
An `author` or `committer` setting in the repository or in the global Git settings takes priority over the workspace owner's author.
In a workspace with older cloud computer software, agent commits name the workspace owner.
[Apply setup changes](/docs/cloud-computer#apply-setup-changes) says how to get newer software.
Conductive uses their GitHub display name, or their login when the display name is missing or unusable.
Each commit uses their private GitHub no-reply address, `<id>+<login>@users.noreply.github.com`.
Here, `<id>` is their GitHub user ID and `<login>` is their GitHub login.
GitHub links the commit to their account without showing their private email.

## Read the pull request state

On a computer, the bar sits above the file lists.
Select the pull request number in the bar to open the pull request on GitHub.
On a phone, the compact pull request row opens **Checks**.
The actions and GitHub links sit at the top of that view.

| State | Useful next action |
| --- | --- |
| No pull request, with local work or commits on GitHub that its base branch does not have | **Create PR** asks the agent to prepare it. |
| Checks running | Wait for the checks to finish. |
| Checks failed | **Fix checks** asks the agent to investigate, fix, commit, and push. |
| Merge conflict | **Resolve conflicts** asks the agent to bring in the latest target branch, fix conflicts, test, and push. |
| Changes requested | **Address review** asks the agent to read the comments, change code, commit, and push. |
| Draft | **Ready for review** marks it ready for review on GitHub. |
| Blocked | Open GitHub for the reason it blocks the merge. |
| Ready to merge | Select the displayed merge action when available. |
| Merged | Choose **Continue**, or **Archive** when you own the workspace or are an admin. |
| Closed without a merge | Open GitHub to review what happened. |

On an open pull request, local work gives **Commit and push** or **Push** priority over Merge, **Ready for review**, and the fix actions.
Local work means files not committed or commits that have not been pushed.
When any file is not committed, **Commit and push** asks the agent to commit and push that work.
When only commits are left, **Push** asks the agent to push the branch.

Each agent action you select sends a fixed message to the chat session you viewed last.
It uses that session's model, effort, **Fast** setting, and normal send rules.
It preserves your draft and uploads.

Outside the queue, open the command palette and choose **Merge latest** to bring in the latest target branch.
The row names the target branch, as in **Merge latest main**.
It asks the agent to merge that branch, fix conflicts, test, commit, and push.
It sends its message in the same way as the agent actions of the bar.
You see it when the agent actions are available to you.
It is not offered after the pull request merges.

**Resolve conflicts** and **Merge latest** check the queue when you select them.
While the workspace is queued, they ask the agent to move only this pull request's commits onto the branch that the queue selected.

**Address review** asks the agent to change code without replying on GitHub.
Select the pull request number to read, reply to, or resolve review comment threads on GitHub.
On a phone, use **Open on GitHub** at the top of **Checks**.
GitHub also has the other pull request controls.

- [Use actions in a chat session](/docs/sessions-and-chat#use-pull-request-actions-in-chat)

## Merge the pull request

Review the changes before selecting the merge action.
For a pull request that lands alone, the button shows **Merge**, **Squash and merge**, or **Rebase and merge**, according to the merge method.
One selection starts the merge without a confirmation question.

The merge uses your GitHub account.
You need GitHub write access or more to see the action.
GitHub also needs to allow a merge method.
If Conductive cannot read that access, it hides Merge.
Local work on an open pull request shows **Commit and push** or **Push** instead.

GitHub checks your access and the branch's rules before completing the merge.
The bar shows **Merging** until the result arrives.
The merge alone does not archive the workspace.

If the branch has new commits, review them before merging again.
If the error says your GitHub access does not allow the merge, ask a GitHub repository admin for access.
For another refusal, use **Open on GitHub** to inspect the cause.

### Merge a GitHub stack

On a workspace outside the queue, **Merge stack (N)** counts your pull request and the open pull requests below it that will land together.
When those lower pull requests are outside the queue, the merge uses your GitHub account and merge method directly.
If a lower pull request is in this org's queue, the click goes through that queue.
The queued layers must be ready at the front.
If a lower pull request is queued in another org, the bar explains why you cannot merge the stack.

## Merge queue

The merge queue merges pull requests in order into the repository's default branch, such as `main`.
The first pull request in a stack builds on the default branch.
Each other pull request in that stack builds on the one directly ahead of it.
The queue can merge several ready pull requests in the same GitHub stack together.

### Add a pull request

You need GitHub write access to add, remove, or re-order pull requests.
The workspace needs an open pull request.
Pull requests from forks cannot join.

A pull request that targets another branch, such as `develop`, cannot join on its own.
If you already made a stack of pull requests, its first pull request must target the default branch.
Adding a pull request from that stack also adds the earlier ones that are still outside the queue.
You can queue the bottom part of your stack by adding a pull request in the middle.
An automatic merge lands the queued pull requests from your stack.
The ones you left out stay open. Use **Merge stack** on an upper pull request to include it in a merge through this org's queue.
Later queue entries wait for those pull requests to merge, then rebase onto the default branch.
The queue cannot accept pull requests if the default branch requires GitHub's own merge queue.
It also cannot accept them while another org has entries or is creating its GitHub stack for the same repository.

Add the pull request in one of these places.

- Select **Add to merge queue** in the pull request bar.
- Open the workspace row's menu and select **Add to merge queue**.
- Select the workspace name in the header and choose **Add to merge queue**.
- Open the command palette and select **Add to merge queue**.
- Drag the workspace row into **Merge queue** in the sidebar.

You can drag a row into the queue only while **Merge queue** shows, so another workspace must already be in a queue.
If a workspace cannot join, the drop target shows the reason.
A pull request that joins on its own goes at the end of its repository's queue.
Adding a draft marks it ready for review on GitHub with your account.

### Follow or change the queue

The **Merge queue** group appears at the top of the sidebar when it has entries.
Each repository has its own queue, with place 1 first.
A vertical line joins the workspace marks of each stack.
A line under the pull request bar shows the place and what the pull request builds on or waits for.
On a phone, open **Checks** to see that line.

Drag a row within its repository's queue to change its place.
On a phone, press and hold the row to start the drag.
A stack you made moves together.
Wait for a merge to finish before moving a row ahead of it.

A pull request with failed checks or requested changes keeps its place.
Ready pull requests ahead of it can still merge, including while an entry rebases after a re-order.
The ones after it wait.
Use **Fix checks** or **Address review** to ask the agent to help.
The queue waits while the workspace has work that has not been pushed.
It checks again after a local change is discarded, and when it could not check local work earlier.

Each time the queue rebases a pull request onto new work, it starts one agent turn as the member who added the pull request.
After a merge, GitHub rebases the pull requests that stay in the queue.
The queue then also starts a turn when the workspace's computer is stopped or has commits that are not on GitHub.
The turn runs in a new session named after the pull request, such as **Restack #482**.
The session opens at the end of the tab row, and the tab that you read stays shown.
It uses the **Merge queue** model of the member who added the pull request.
It runs on that member's personal or org login for the agent of that model.
Suppose that member kept **Same as default model** and never changed **Model and effort** in **New workspaces**.
If no login serves them for the agent of Conductive's default model, the turn uses their first favourite whose agent has a login that serves them, with **Fast** off.
Otherwise, without a login for the agent of the model, the queue waits until one serves that member.
The queue also waits while a turn runs in any session of the workspace.
If the turn leaves a conflict, select **Resolve conflicts** or remove the pull request from the queue.

To choose the model of these turns for the pull requests that you add:

1. Open **Settings**.
2. Select **Preferences** under **Account**.
3. Find **Merge queue**.
4. Choose a model and its effort in **Model and effort**.

The setting saves at once.
**Same as default model** uses the **Model and effort** of **New workspaces**.
A new account starts with it.
To go back to it, choose **Same as default model** at the top of the menu.

Before the merge starts, use **Remove from queue** under the bar or in the row or header menu.
Select **Remove** to confirm.
The question names the branch that the pull request will target after it loses its place.
A pull request that joined on its own targets the default branch again.
An upper pull request in a stack you made can keep the branch below it.
If you remove a pull request from a stack you made, the later ones in that stack leave with it.

### Merge from the queue

An automatic merge uses the GitHub account of the member who added the last pull request that the queue asks GitHub to merge.
GitHub checks that account's access and the branch rules.

The merge action appears when this pull request and the ones ahead of it are ready to merge in the same GitHub stack.
For example, **Merge with 2 ahead** asks the queue to merge this pull request and the two ahead of it as its next step.
The first pull request's button names the merge method, such as **Squash and merge**.
Selecting the action uses your GitHub account and merge method.

## Mark a draft ready for review

Select **Ready for review** in the bar of a draft pull request.
Conductive marks the pull request ready for review on GitHub at once.
No agent turn runs.

The change uses your GitHub account.
You need GitHub write access or more to see the action.
If Conductive cannot read that access, it hides **Ready for review**.
The bar shows **Marking ready** until GitHub answers.
The bar then shows the new state of the pull request.

If GitHub refuses the change, a message under the bar says so.
Use **Open on GitHub** to inspect the cause.

## Inspect checks

Open **Checks** to see the results that GitHub reports.
Each row shows the check's state.
A finished check also shows its duration.

Before a pull request exists, the view explains when its checks will appear.
**Fix checks** asks the agent to read failed check results and available failure logs.
For checks from other services, the agent can inspect their details or run them locally.
Use GitHub to browse detailed job output or rerun a check yourself.

## Recover from missing GitHub state

If the bar says **GitHub state did not load**, select **Try again**.
GitHub can also need time to update a pull request's merge state.
Follow the error's retry action when that happens.

If an agent action cannot send while you stay in the workspace on the same branch, the chat opens with the cause.
If you leave or change the branch before the failure arrives, your chosen page stays open.
The cause waits in that session's message box, also if you return before the failure arrives.
Open a session or connect its required login before trying again.
The action follows the same login and sharing rules as a message you write.

A computer with older software can lack the GitHub CLI.
If it is missing or fails, Create PR still asks the agent to push the branch.
After that push, create the pull request on GitHub.
Fix checks asks the agent to run the checks locally instead.
Address review asks the agent to stop and report the GitHub CLI failure.

If GitHub refuses a push or pull request, check your repository permissions.
Ask the org admin to check the GitHub App's repository access when needed.

- [Use updated computer software](/docs/cloud-computer#apply-setup-changes)

## Continue after a merge

Every org member can select **Continue** after the workspace's pull request merges.
It starts a branch from the latest commit of the branch that the pull request merged into.
If that branch no longer exists, it uses the repository's default branch.
That starting branch becomes the workspace's new base branch.
The new branch name uses the workspace name and a version, such as `v2`.
It keeps the computer, files, sessions, and workspace name.
Your GitHub account supplies the repository access for that fetch.
Continue waits while an agent turn runs in any session of the workspace.

- [Continue with local work or recover from a failed move](/docs/workspaces#continue-after-a-merge)

## Archive after a merge

After a merge, the workspace owner and org admins can select **Archive** in the bar.
Archive stops its cloud computer at once, without checking the work or asking a question.
It keeps the computer and its files for 14 days.
The workspace stays in **Archived** for those 14 days.
Its chat is read-only, with no file lists or tools.

The notification after Archive offers **Restore**.
It also gives the day the workspace leaves the list.
Every member of an active org can restore the workspace while its computer and Restore window remain available.
Restore returns the workspace to its place in the list, stopped.
Select **Resume** if the restored workspace is already open.
The archived bar and the command palette also offer Restore during that window.
On a computer, point to its row in **Archived** to find **Restore**.

Restore ends after 14 days.
Conductive then deletes the computer and its files.
The workspace leaves **Archived** and the command palette.
A direct link or a chat link still opens its read-only chat.
Conductive keeps its chat history until the org is deleted.
The merge alone does not archive the workspace.

- [Archive a workspace](/docs/workspaces#archive-a-workspace)
- [Restore an archived workspace](/docs/workspaces#restore-an-archived-workspace)
- [Understand Terminal's GitHub identity](/docs/terminal-and-previews#know-which-github-account-a-command-uses)
