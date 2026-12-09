---
title: Get started
description: Get access, connect GitHub and an agent, and create your first workspace from a message.
group: Start
order: 20
---

## Before you start

Have these ready:

- A GitHub account.
- GitHub read access to the repository where you will create a workspace.
- Permission to install a GitHub App if you will set up your own org.
- A usable personal or org login for at least one agent.

If you cannot install the GitHub App, ask a GitHub organization owner to help.
If you join an existing org, its admin manages repository access.
Your GitHub permissions still govern repository reads, pushes, merges, and other pull request changes made with your account.
Conductive runs the agents and repositories on cloud computers.
You can use the browser without a local copy of your repository.

## Sign in

1. Select **Sign in** in the site header.
2. Read the agreement above **Continue with GitHub**.
3. Select **Continue with GitHub** to accept the current Terms and continue.
4. Complete the authorization on GitHub.

Your first sign-in creates your Conductive account.
When sign-ups are open to everyone, the account gets access at once.
Otherwise, it waits for access before it can use **Get started**.

- [Read the Terms](/terms)
- [Read the Privacy notice](/privacy)

## Get access

During open sign-up, you get access at sign-in without an invite or approval.
If you already wait, return to the tab or window to open the app.
You can continue with **Get started** without an approval email.
You keep access if new accounts must wait later.

If your account still waits, the waitlist screen shows your GitHub account and the available ways to get access.
Use one of these ways:

- **Approval:** Return to Conductive after your account is approved.
  The waitlist screen shows the address for your approval email when one is available.
  If it shows no email address, return to the app to check for access.
- **Invite code:** Enter the code in **Invite code**.
  Then select **Use code**.
  An invite link applies its code when you sign in or open the link.
  During open sign-up, the link keeps its code unused.
- **Org invitation:** Select **Accept invitation** beside the org you want to join.
  Use a GitHub account with the invitation's address as a verified email.

Once you get access through open sign-up, approval, or a code, **Get started** opens for your account.
It guides you through the GitHub App, your first org, and an agent login.

An accepted org invitation opens that org instead.
Its admin manages its repositories and cloud computer.
If its org login serves your chosen agent, you need no personal login.
Otherwise, connect an agent in **Account**.
Then continue with [Create your first workspace](/docs/get-started#create-your-first-workspace).

If a code is not found, check its text.
Then try again.
If a code no longer works or is used up, ask for another code.
If **Sign-ups are paused** appears, try again later.
The pause keeps your code unused and your org invitation available.
The pause also stops open sign-up.

- [Join or manage an org](/docs/orgs-and-members)

## Install the GitHub App

1. Select **Install the GitHub App** in **Get started**.
2. Choose the GitHub account that owns your repository.
3. Review the requested permissions on GitHub.
4. Give the app access to the repositories you want to use.
5. Finish the installation.
6. Return to Conductive.

The step shows **Installed** and the GitHub accounts connected to the app.
Use **Add another account** if your repositories belong to more than one GitHub account.

GitHub can require an organization owner to approve an installation request.
If GitHub shows a request instead of an installation, ask that owner to complete it.
Then return to Conductive.

## Create your first org

An org holds your workspaces, chosen repositories, and shared setup.
You can create one for yourself or for a team.

1. Select **Create org** in **Get started**.
2. Enter a **Name** for the org.
3. Set **Initials** if you want different initials in the org list.
4. Find a repository in **Repositories**.
5. Select **Add** beside each repository you want to use.
6. Select **Create org**.

Choose at least one repository to enable **Create org**.
The list contains repositories that both your GitHub account and the GitHub App can reach.
If a repository is missing, open **Manage access** to check the app's access on GitHub.
Then return to Conductive.

You become the org's first admin.
Conductive starts its first cloud computer build automatically.
The build prepares copies of the chosen repositories for new workspaces.
The org step shows **Preparing** while it runs.

Continue to the agent login while the build runs.
You can also open the org before the build finishes.
**New workspace** lets you write a message, but keeps its send button off until the first build succeeds.

If the build fails, select **Open the log** to read its cause.
Correct the problem.
Then select **Try again**.
If the org shows **No build yet**, select **Build computer**.
These build actions are available to org admins.
You can also find the build in **Settings**, under **Cloud computer**.

## Connect an agent

If a usable org login serves you, **Connect Claude, Codex, or Antigravity** shows **Ready** and names the org login.
You can start without connecting your own login.
You can connect a personal login later in **Account**.
An admin connects org API keys or endpoints in **Settings**, under **Agents**.

- [Understand org logins and their order](/docs/agent-logins#use-an-org-login)

Without a usable org login, connect at least one personal login in **Connect Claude, Codex, or Antigravity**.
Choose the login you want to use:

| Agent | Login | What to enter |
| --- | --- | --- |
| Claude | Subscription token | Select **Subscription token**. Paste a token from `claude setup-token`. |
| Claude | Anthropic API key | Select **API key**. Paste your Anthropic API key. |
| Claude | Own endpoint | Select **Own endpoint**. Enter **Endpoint** and **API key**. |
| Codex | OpenAI API key | Select **API key**. Paste your OpenAI API key. |
| Codex | Own endpoint | Select **Own endpoint**. Enter **Endpoint** and **API key**. |
| Codex | ChatGPT plan | Select **ChatGPT plan**. Select **Get a code**. Complete the ChatGPT sign-in. |
| Antigravity | Google sign-in | Select **Sign in to Google**. Sign in on Google's page. Paste the code from that page. |

For a subscription token, run this command on a computer where the `claude` command is installed:

```bash
claude setup-token
```

Complete the browser authorization that the command opens.
Paste the token it prints into Conductive's **Subscription token** field.
If the command is unavailable, you can use the Anthropic API key option.

For an Anthropic or OpenAI API key, the form provides a link to create one with the provider.
Paste the key into its field.
Select **Connect**.
The agent row then shows **Connected**.

An own endpoint is a gateway or proxy that you choose for model requests.
Use a public `https://` address with a host name and no user name or password.
For Claude, it must serve the Anthropic Messages API.
For Codex, it must serve the OpenAI Responses API.
Read the hint under **Endpoint** to check the request address before selecting **Connect**.
The connected row shows the host, including any non-default port.

An own endpoint gets the messages, files, and command results of turns on that login.
Model use bills where its owner runs the endpoint.
Your personal own endpoint login starts with sharing on.
Open **Agents** in **Settings** to change **Let other members use this login**.

For a ChatGPT plan, first turn on device code sign-in in your ChatGPT security settings.
Ask your ChatGPT admin if you cannot change that setting.
ChatGPT sign-in also works with Plus and Pro.
Follow [Connect Codex](/docs/agent-logins#connect-codex) for the sign-in steps.

- [Open ChatGPT settings](https://chatgpt.com/settings/security)

Never share the code.
Enter only a code that the Conductive page shows.
The code expires in 15 minutes.

For Antigravity, you need a Google AI Pro or Ultra plan.
**Sign in to Google** starts a cloud computer for the sign-in, which can take about a minute.
You sign in once, for all your workspaces.
Read [Connect Antigravity](/docs/agent-logins#connect-antigravity) for the steps, Google's limits, and the reach of your sign-in before you sign in.
Sign in with a Google account that can reach no Google Cloud project of value.

One agent with a usable personal or org login is enough to finish setup.
You can connect the others later in **Account**.

If a request on an org login reports a login error, ask an admin to check the org's **Agents** tab.
For an error on your personal login, open **Agents** in **Settings**.
Remove that agent's login.
Then connect the correct token, key, account, or endpoint.
If the Codex row shows **Signed out**, select **Sign in again** instead.

- [Connect an own endpoint and check its models](/docs/agent-logins#connect-an-own-endpoint)
- [Manage logins and sharing](/docs/agent-logins)

## Create your first workspace

At the end of **Get started**, select **Open** followed by your org's name.
If you accepted an org invitation, your org is already open.

1. Select **New workspace**.
2. Choose the repository for your task.
3. Keep the default branch, or choose another starting branch.
4. If you choose another branch, open the branch control again and choose its target under **Target**.
5. Choose a favourite or a model in **All models** for an agent available to you.
6. Adjust the effort and **Fast** in the same menu if needed.
7. Describe your task in the message box.
8. Select **Create** in the dialog, or **Send** on the page.

The target is the branch where your work will merge.
The starting branch is the target unless you choose the default branch instead.

- [Choose a starting branch and target](/docs/workspaces#start-from-another-branch)

A favourite sets the model, effort, and **Fast** together.
With no favourites to show, choose a model in **All models**.

- [Set your model favourites](/docs/sessions-and-chat#set-your-favourites)

For a first task, you can use this message:

```text
Explain how to run the tests in this repository.
```

On a computer, **Enter** sends and **Shift+Enter** adds a line.
On a phone, **Enter** adds a line.
On a computer, **New workspace** opens as a dialog with a **Create** button.
On a phone, it opens as a page with a **Send** button.
To open the page on a computer too, change **Open New workspace in** under **Preferences** in **Account**.

The first message creates the workspace, its branch, and its first session.
The new branch starts from the latest commit of your selected branch.
Conductive shows the start steps as it starts the workspace's cloud computer.
Your accepted message waits until the agent can begin.
You can send more messages while that computer starts.
The workspace keeps them for the agent.

This wait happens after the org has a successful build.
Before that first build succeeds, keep your message in **New workspace** until its send button becomes available.

If the workspace's computer cannot start, read the error.
Select **Try again** in the same workspace.
The workspace keeps its accepted messages after a failed start.
If the create request itself fails, **New workspace** keeps your draft with **Try again**.

Read the agent's answer in chat.
Ask a follow-up in the same session when you need more detail.
Open **Changes** to inspect the listed edits.

- [Continue in sessions and chat](/docs/sessions-and-chat)
- [Review files and changes](/docs/files-and-changes)
- [Use Terminal and previews](/docs/terminal-and-previews)

## Optional setup

You can create your first workspace without writing an install script or a startup script.
Add a script when your repository needs extra software or commands.
Only an org admin can change these settings.

For example, an npm repository with a committed `package-lock.json` can install its dependencies during a build.
This example assumes its folder is `~/code/storefront`:

```bash
set -e
cd ~/code/storefront
npm ci
```

Repository folders normally use `~/code/<repo>`.
When repository names repeat, folder names include their GitHub owner, such as `~/code/acme-storefront`.
Use your repository's folder name in the script.

1. Open the org's **Settings**.
2. Select **Cloud computer** under the org's name.
3. Enter your install script under **Install software**.
4. Select **Save script**.
5. Select **Build computer** after any current build finishes.

New workspaces use the changed setup after its build succeeds.
A failed build keeps the last successful setup.
Existing workspaces keep their files.

Use **Startup script** for commands needed when you start or resume a workspace.
It starts in the workspace's repository folder.
Use **Environment variables** for values your application needs.
Changed values apply at the next start of each workspace's cloud computer.
Use **Secrets** for keys that agents should use only with a member's approval.

- [Read the Overview](/docs)
- [Configure the cloud computer](/docs/cloud-computer)
- [Understand credential access](/docs/security)
