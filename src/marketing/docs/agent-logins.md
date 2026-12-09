---
title: Agent logins
description: Use a personal or org login for agents powered by Claude, Codex, and Antigravity, and manage personal login sharing.
group: Start
order: 30
---

## Before you connect

Sign in to Conductive with GitHub first.
Your account needs access before you can connect an agent.

Your personal logins serve all your Conductive orgs.
An org login serves only the members and workspaces of that org.
You need no personal login when a usable org login serves your chosen agent.
For a personal login, choose one of these:

| Agent | Supported login |
| --- | --- |
| Claude | A Claude subscription token, an Anthropic API key, or an own endpoint |
| Codex | An OpenAI API key, a ChatGPT plan, or an own endpoint |
| Antigravity | A Google sign-in to your Google AI Pro or Ultra plan |

Use a login that you have permission to use.
A subscription token, a provider API key, or a Google AI plan bills model use to its connected account.
An own endpoint is a gateway or proxy that you choose, with its address and key.
Model use on an own endpoint bills where its owner runs it.

- [Get access to Conductive](/docs/get-started#get-access)

## Use an org login

An admin can connect one org login for Claude and one for Codex.
It can be an Anthropic API key for Claude, an OpenAI API key for Codex, or an own endpoint.
A Claude subscription token or ChatGPT sign-in cannot be an org login.
Antigravity has no org login.
Each member signs in once with their own Google account.
The admin must have permission to use the key or endpoint for the org.
The account of that key or endpoint pays for model use, including automation runs.

To connect an org login as an admin:

1. Open the org's **Settings**.
2. Open **Agents**, after **Cloud computer**.
3. Find Claude or Codex.
4. Select **Connect**.
5. Choose **API key** or **Own endpoint**.
6. Enter the key and, for an endpoint, its address.
7. Select **Connect**.

Other members see this tab read-only.
It shows the login's kind, the host of an endpoint, and **Use for every member**.
Nobody sees the saved key or full endpoint address.
The login stays when the admin who connected it leaves the org.

Your usable personal login comes first for a new session.
Without one, the new session uses the org login when available.
**Use for every member** starts off.
An admin can turn it on to give the org login priority for new sessions.
If the org login cannot be used, your usable personal login serves instead.
Older sessions keep their login when the switch changes.

Automation runs follow the same rule for their owner.

The message box names an org login, such as **Acme's login**.
**Get started** shows **Ready** when the org login serves you.
You can start without connecting your own login.
You can connect a personal login later in **Account**.

An admin uses **Replace** or **Remove** on the org's **Agents** tab to change or remove its login.
The current login serves until its replacement saves.
**Replace** keeps **Use for every member**, also when the login kind changes.
The org login has no personal share switch.
Each member can send messages in sessions on it.

## Connect Claude

1. Open **Settings**.
2. Select **Agents** under **Account**.
3. Find Claude.
4. Select **Connect**.
5. Choose **Subscription token** or **API key**.
6. Paste the token or key into its field.
7. Select **Connect**.

For a subscription token, run this command on a computer where the `claude` command is installed:

```bash
claude setup-token
```

Complete the browser authorization that the command opens.
Paste the printed token into **Subscription token**.
You can use an Anthropic API key if that command is unavailable.
The API key form has a link to create a key with Anthropic.

After you save the login, the row shows **Connected** and its kind.
Conductive keeps the stored login hidden in Account.

## Connect Codex

1. Open **Settings**.
2. Select **Agents** under **Account**.
3. Find Codex.
4. Select **Connect**.

### Use a ChatGPT plan

Sign-in works with any ChatGPT plan, including Plus and Pro.
First turn on device code sign-in in your ChatGPT security settings.
Ask your ChatGPT admin if you cannot change that setting.

- [Open ChatGPT settings](https://chatgpt.com/settings/security)

1. Choose **ChatGPT plan**.
2. Select **Get a code**.
3. Open [OpenAI's sign-in page](https://auth.openai.com/codex/device).
4. Sign in to ChatGPT.
5. Enter only a code that Conductive shows in **Agents**.

Never share the code.
The code expires in 15 minutes.
Keep **Agents** open in **Settings** while it shows **Waiting for you to sign in**.
If the code expires, select **Get a new code**.
If ChatGPT refuses sign-in, check the security setting, then select **Get a code** again.

Conductive renews your saved ChatGPT sign-in for you.
OpenAI offers its own **Sign in with ChatGPT** for apps only to partners.
OpenAI can block this device code sign-in.
Use an OpenAI API key if that happens.

### Use an OpenAI API key

1. Choose **API key**.
2. Paste your OpenAI API key.
3. Select **Connect**.

The form has a link to create a key with OpenAI.
The row shows **Connected** after either connection succeeds.

Choose a model for the connected agent when you send a message.
The message box asks you to connect only when no usable personal or org login serves the agent.

## Connect Antigravity

Antigravity is Google's own agent program.
It runs the Gemini models on your Google AI Pro or Ultra plan.
The model menu names each Gemini model, such as **Gemini 4 Neon High**.
You sign in to Google once, for all your workspaces and orgs.
Sign in with a Google account that can reach no Google Cloud project of value.
[Know the reach of your sign-in](/docs/agent-logins#know-the-reach-of-your-sign-in) says why.

1. Open **Settings**.
2. Select **Agents** under **Account**.
3. Find **Antigravity**.
4. Select **Sign in to Google**.
5. Wait while a cloud computer starts for the sign-in.
   This can take about a minute.
6. Open **Google's sign-in page**, and sign in to Google.
7. Paste the code from Google's page into **Code from Google**.
8. Select **Sign in**.

The row then shows **Signed in** and the email of your Google account.
The cloud computer of the sign-in runs only that sign-in.
Conductive deletes it when the sign-in ends.

You can also sign in from **Get started** or **New workspace**, in the same way.
In a workspace, a Gemini model without a Google sign-in shows **Sign in to Google** in the message box.
**Send** stays off until you sign in.
That sign-in uses the cloud computer of the workspace.
If that computer is stopped, **Sign in to Google** also starts it.

Never share the code.
The sign-in link expires after 15 minutes.
Select **Try again** to start a new sign-in.
If Google does not accept the code, paste it again from Google's page.

Antigravity has no API key and no own endpoint login.

### Know Google's limits

Google's terms limit how other software may use an Antigravity sign-in.
Conductive keeps a copy of your sign-in and gives it to each Antigravity turn.
Google can treat this as a use that its terms do not allow.
Google can then suspend your Antigravity access.
Read Google's terms before you sign in, and decide if this use is right for you.

### Know the reach of your sign-in

Your Google sign-in gives access to Google Cloud too, not only to Antigravity.
So each copy of it can reach every Google Cloud project that your Google account can reach.
This holds for a copy in a cloud computer and for the copy that Conductive keeps.
Someone with a copy can first add lasting access to such a project, such as a service account key.
Removing Antigravity's access in your Google account does not end that lasting access.
Sign in with a Google account that can reach no Google Cloud project of value.

### Let turns that no person typed use your sign-in

Some turns start without a message that a person typed:

- An automation run.
- The first message of a workspace or a session that an agent creates.
- A message that an agent sends to another session.
- A turn that a [watch wake](/docs/sessions-and-chat#delegate-work-to-another-session) starts.

These turns run a Gemini model on your Google sign-in only while you allow it:

1. Open **Settings**.
2. Select **Agents** under **Account**.
3. In the **Antigravity** section, turn on **Let turns that no person typed use your Google sign-in**.

The switch sits under the share switch, and only you see it.
It starts off, also after each new sign-in.
While it is on, these turns spend your Google AI plan while no person watches.
Text that steers such a turn, such as a comment on a pull request, can make it copy your sign-in while it runs.

While the switch is off:

- An agent cannot create a workspace or a session, or send a message, that would run a Gemini model on your sign-in.
  Its call fails, and the cause names the switch.
- When an agent creates a workspace or a session with no model, a Gemini default model gives way to the app's default model.
- A turn that a watch wake starts on your sign-in fails, and its cause names the switch.
- An automation can still have a Gemini model, and it saves.
  Its page shows its owner a hint with a link to **Agents**.
  Each run fails at its start and creates no workspace.
  Three failed runs in a row turn the automation off.
- When your default model is a Gemini model, a new automation gets the app's default model.

Without a Google sign-in, the hint and the failed runs ask the owner to sign in to Google instead.

### Sign out of Google

1. Open **Settings**.
2. Select **Agents** under **Account**.
3. Select **Sign out** in the **Antigravity** section.

Sign out removes the copy of your sign-in that Conductive keeps.
A turn that runs at that time keeps the sign-in until it ends.
After Sign out, each Gemini model asks you to sign in again.

### End every copy of your sign-in

While an Antigravity turn runs, your Google sign-in is in the cloud computer of its workspace.
Code and members with terminal access there can read and copy it.
A copy works outside Conductive until you remove Antigravity's access in your Google account.
Sign out does not end such a copy.

A copy can also add lasting access to your Google Cloud projects, such as a service account key.
Removing Antigravity's access does not end that access.
If you think that someone copied your sign-in, check each Google Cloud project that your account can reach.
Remove the access that you did not add.

When you leave an org or lose access to it, its cloud computers no longer get your Google sign-in.
A copy of the sign-in can outlive that.
To end every copy, remove Antigravity's access in your Google account.

## Connect an own endpoint

Connect the endpoint separately for each agent that will use it.
The endpoint must support the API and key format of that agent:

| Agent | Required API | Key format | Example endpoint |
| --- | --- | --- | --- |
| Claude | Anthropic Messages API | `x-api-key` header | `https://gateway.example.com` |
| Codex | OpenAI Responses API | Bearer token | `https://gateway.example.com/v1` |

1. Open **Settings**.
2. Select **Agents** under **Account**.
3. Find the agent.
4. Select **Connect**.
5. Choose **Own endpoint**.
6. Enter the address in **Endpoint**.
7. Paste the endpoint's key into **API key**.
8. Read the address hint.
9. Select **Connect**.

Use a public `https://` address with a host name.
The address must have no user name or password.
An IP address alone does not work as the host.
A host name that points to your public IP address works when the server has a certificate for that name.
For example, the free name `<IP address>.sslip.io` points to that IP address.

The hint shows the request address from the address you type.
For Claude, Conductive drops a final `/v1` before saving the address.
The hint also shows the saved Claude address when its format changes.
Conductive adds routes such as `/v1/messages` for Claude.
For Codex, it adds `/responses` to the saved address.
The saved Codex address can differ from the hint after Conductive checks the model list.

After you connect, the agent's row shows **Connected** and **Own endpoint**, with the host below the agent.
It includes the port when the port is not the default.
Conductive keeps the address and key encrypted.
Your browser gets neither the saved key nor the full saved address back.

The endpoint gets the messages, files, and command results of each turn on the login, whoever sent the message.
Its owner is responsible for the endpoint and its terms.
Claude asks for a one-hour prompt cache on every turn with an own endpoint login.
Check the endpoint's support and charges for that cache.
A turn with **Fast** on also asks the endpoint for fast output.
If the endpoint refuses it, the turn fails with the endpoint's cause.
Turn **Fast** off in that session to continue.

### Keep the model list current

Conductive reads the endpoint's model list with its key when you save the login.
For Codex, it first reads `<address>/models` at the address you type.
If that read fails, it also tries `<address>/v1/models` unless the address already ends with `/v1`.
It makes no second read if the endpoint gives no HTTP response.
If only the second read works, Conductive saves the address with `/v1` added.

**Agents** then shows this note under the Codex row:

> Conductive added /v1 to the address, because the endpoint lists its models there.

The note stays until you reload the page.
A new save or **Remove** also clears it.

When that list omits an app model, **Agents** names the missing models, their IDs, and the last successful read.
Select **Refresh** there to read the list again.
Conductive also reads the list in the background when a turn on the login starts, at most once in 10 minutes.
Refresh and background reads keep the saved address.

For Claude and Codex, a failed model list read during a save or **Refresh** shows this warning under the agent's row:

> Conductive couldn't read the model list of this endpoint. Check the address and the key.

Select **Refresh** beside the warning to try again.
A successful **Refresh**, a new save, **Remove**, or a page reload clears the warning.
A failed background read shows no warning.

Your model pickers hide app models that the last successful list does not name.
This also hides favourites for those models from the menu.
The favourites stay saved in **Account**, under **Preferences**.
A failed read keeps the last successful list.
Before the first successful read, your pickers show all app models for the agent.
They also show all app models for that agent when the list names none of them.
An existing session keeps its current model.
Other members' pickers in sessions on your personal endpoint still show all app models.
In a session on an org endpoint, every member's picker follows that endpoint's model list.
This includes new workspaces, sessions, and automations that use the org login.
Only an admin sees the org endpoint's model list and **Refresh** on the org's **Agents** tab.
Your choices remain the models that Conductive offers.

- [Manage model favourites](/docs/sessions-and-chat#set-your-favourites)

## Choose who can use your login

Each session keeps its starter's personal login or the org login.
This share setting applies only to your personal login.
Other members can spend it in sessions that you start on it when you allow them.

In **Account**, find **Let other members use this login** under the connected agent.
The switch saves each change at once.

| Setting | What another member's message does in your session |
| --- | --- |
| On | Uses your login and its connected account or endpoint |
| Off | Starts a new session on that member's personal or org login under the rule above |

Sharing starts off for a new Claude subscription token, ChatGPT sign-in, or Google sign-in.
It starts on for a new API key or own endpoint login.
The share switch stays available for a ChatGPT plan.
Only its owner may use a ChatGPT plan under OpenAI's terms.
An endpoint can use personal subscriptions that other members then spend.
Turn sharing off if their terms do not allow that use.

For Antigravity, the switch is **Let other members use your Google sign-in**, under your Google account.
Each new Google sign-in starts with sharing off, also after a Sign out.
Google's terms forbid sharing a Google AI plan with other people.

A new session on a personal or org login has no copy of your conversation.
The earlier session keeps its history.

Share a login only when the provider's terms allow that use.

## Replace or remove a login

1. Open the agent's row in **Account**.
2. Note your choice for **Let other members use this login** before you remove the login.
3. Select **Remove**.
4. Select **Connect** if you want to save a replacement.
5. After connecting a replacement, check **Let other members use this login**.
6. Set the switch to your preferred choice if needed.

Removing a login keeps the session history.
A later request can need a working login before it runs.
Use **Stop** in chat to interrupt an agent that is working.

If a login is exposed, revoke it with its provider.
Removing it from Conductive does not revoke a copy held elsewhere.
For a Google sign-in, [end every copy](/docs/agent-logins#end-every-copy-of-your-sign-in) in your Google account.

## Recover from a login error

**Connected** confirms that Conductive saved the login.
The first agent request can still report an authentication error.
For an org login, ask an admin to check the login on the org's **Agents** tab.
The steps below manage your personal login in **Account**.

Conductive shows **Signed out** in place of **Connected** when OpenAI no longer accepts your ChatGPT sign-in.
This also applies after Conductive renewed it.
A turn on that sign-in stops with a login error.
The row shows the cause, such as **ChatGPT access expired.**
Select **Sign in again**.
Then complete the [ChatGPT sign-in steps](/docs/agent-logins#use-a-chatgpt-plan) again.

If the error says the agent software cannot use your ChatGPT or Google sign-in, ask an admin to run **Build computer**.
After it succeeds, create a new workspace.
For Codex, you can also connect an OpenAI API key.

If Google refuses a Gemini model, the turn shows Google's cause.
Check that your Google AI plan includes that model, or choose another model.

Check the error from the provider.
Make sure you connected the account you want to use.
Note your choice for **Let other members use this login** before removing the login.
Remove the saved login if you need to replace it.
Then connect the correct token, key, or endpoint.

Check **Let other members use this login** after connecting.
Set the switch to your preferred choice if needed.

A failed token or API key save keeps the secret in its field.
Correct the cause shown by the form before you try again.
If a share-setting change fails, the switch returns to its saved value.

## Understand access to credentials

Conductive stores agent logins encrypted.
It keeps these logins outside cloud computers, except your Google sign-in for Antigravity.

Model requests and answers of Claude and Codex pass through Conductive on Cloudflare.
Conductive adds the session's personal or org login before sending each request to Anthropic, OpenAI, or the chosen endpoint.
Each of their turns gets a temporary credential called a turn token.
Code and members with terminal access can read or copy that credential.

They can use it only through Conductive on the session's login while the turn runs.
A copied token also works from outside the computer during that turn.
A copied token cannot start a new model request after the turn ends.
A program that keeps running can read tokens of later turns, including turns in other members' sessions.
Your ChatGPT sign-in never enters a cloud computer.

Antigravity sends its model requests from the cloud computer straight to Google, with the Google sign-in of the session.
Code and members with terminal access can read or copy that sign-in while the turn runs.
A copy works outside Conductive, also after the turn ends.
It can also reach the Google Cloud projects of your Google account, as [Know the reach of your sign-in](/docs/agent-logins#know-the-reach-of-your-sign-in) says.
A program that keeps running can read the Google sign-in of later Antigravity turns, including turns in other members' sessions.
[End every copy of your sign-in](/docs/agent-logins#end-every-copy-of-your-sign-in) if you think that someone copied it.

An own endpoint's address and key never reach a cloud computer.
Each turn needs supported agent software.
If Conductive reports unsupported agent software, ask an admin to run **Build computer**.
After it succeeds, create a new workspace.

The share switch does not hide turn tokens or a Google sign-in from code or members with terminal access.
Older agent software could expose the saved login itself.
Updating or resuming that computer does not revoke a login that someone copied earlier.
If a login was exposed, revoke it with its provider.
Removing it from Conductive does not revoke a copy held elsewhere.

Work in an org with people you trust with your agent and GitHub logins.

- [Understand sessions and chat](/docs/sessions-and-chat)
- [Read the security guide](/docs/security)
- [Build the current computer setup](/docs/cloud-computer#apply-setup-changes)
