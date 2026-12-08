# Components

This page describes each component of Conductive, its responsibilities, and
its boundaries. It uses the terms of the
[architecture doc](../architecture.md#terms). The [flows page](flows.md)
describes how the components work together. A decision number names a
dated record, as [Decision numbers](../architecture.md#decision-numbers)
says. A large-upload decision number names a decision of the change that
lets a message carry files of up to 1 GB. An e2b decision number names a
decision of the change that adds E2B as the second
[sandbox provider](../protocol/workspaces-and-sandboxes.md#the-provider), as
that doc says.

## Marketing site

The [marketing site page](marketing-site.md) gives the responsibilities and boundaries of the public site.

## Web app

- A React app, built with Vite, that uses the `@firna/ui` components.
- It lives on `app.conductive.build`, behind the GitHub sign-in.
- It shows the orgs, the workspaces, the automations, the chat, the files, the tools, and
  the org settings. It follows the phone and the desktop layouts of the
  [mockups](../mockups/README.md) (decision 15).
- For an operator, it also shows the operator section at `/operator`. The
  section gives counts across every org. It finds any org or user, and it
  suspends or lifts it. It switches an org to another provider account.
  It also approves people who wait, makes and disables codes, pauses
  sign-ups, turns the waitlist off and on, and sets the weights of new
  orgs.
  [Operator section](../protocol/operator-section.md) states its rules.
- Tabs are links, so each tool and each file view has its own address.
- The browser stores only the panel sizes and the last workspaces. The
  panel sizes are the widths of the sidebar and the right column, the
  split of the right column, and the size of the Explain popover. The last workspaces are the address of the
  last workspace page of each org, as
  [Opening an org](../protocol/org-rail-order.md#opening-an-org) says. All
  other state comes from the Worker. A tab keeps the chats that it showed in memory, as
  [Chat and events](../protocol/chat-and-events.md#events) says.

## Mac app

- An Electron shell for macOS, as [Mac app](../protocol/desktop-app.md) says.
- Its packages and updates come from the GitHub releases of the public source repository, as
  [Packages and updates](../protocol/desktop-packages-and-updates.md) says.

## Worker

- One Cloudflare Worker serves the web app, the marketing site, the API,
  the proxies to sandboxes, and the GitHub webhook endpoint.
- It holds the GitHub App key, the Boat key, the E2B key, the key that
  signs the session cookies, and the key that encrypts the stored secrets.
  The browser never holds them.
- It runs the model gateway. The gateway takes the model requests of the
  agent programs in a sandbox, with the
  [turn token](../protocol/model-gateway.md#terms) of their turn. It adds the
  agent login of the turn, and forwards each request to Anthropic, to
  OpenAI, or to the endpoint of an own endpoint login, as
  [External services](#external-services) says.
  [Model gateway](../protocol/model-gateway.md) states its rules.
  It sends the requests of a ChatGPT sign-in through the
  [ChatGPT egress Worker](#chatgpt-egress-worker).
- It runs the image call of the agent tools. It asks OpenAI for each image
  with the [image login](../protocol/image-calls.md#terms) of the sender,
  and gives the sandbox only the image.
- It reaches each provider through its own provider client, for Boat and
  for E2B. It calls only a fixed list of routes of each provider.
- It calls each sandbox and each saved snapshot through the client of its
  provider account. It takes that account from its own records, as it
  takes the sandbox or the saved snapshot.
- It sets the first provider account of each new org, from the choice of
  an operator or from a draw by the weights. After a switch by an
  operator, it changes the account of the org when the switch build
  succeeds, as [Switch account](../protocol/switch-account.md) says.
- It runs one gate for each hostname before every route and every
  WebSocket upgrade. [Access and security](../protocol/access-and-security.md)
  states the gates.
- It writes to GitHub only as a member. A merge and Ready for review from
  the pull request bar use the GitHub token of the member who clicks, as
  [Merge as the member](../protocol/github-tokens.md#merge-as-the-member)
  says.
- It keeps the secrets of each org and their grants. It returns the value
  of a secret only to a run of the agent tools that a grant allows, and to
  an admin who reveals it, as [Secrets](../protocol/secrets.md) says.
- It gives the app the services of each workspace, their controls, and
  their logs through app routes, with no new socket message. The workspace
  Durable Object keeps only the filtered report and the output-free control
  records of the running sandbox, apart from its chat. It joins a raw log
  in memory, filters it, and stores none of it. It names the session that
  started a service from its own records, and that source grants no right,
  as [Service reports](../protocol/service-reports.md) says.

- Two Cron Triggers run the timed work. One runs every 15 minutes for
  deleted orgs, lifecycle repairs, and pending approval emails. One runs
  every minute for due automation runs and runs that stayed queued.

## ChatGPT egress Worker

- A second Cloudflare Worker owns the egress container. It has no route
  and no public address. Only the Worker reaches it, through a service
  binding.
- The egress container sends the ChatGPT requests of the model gateway and
  of the image call to OpenAI, because OpenAI refuses them from a Worker.
  [Requests and answers](../protocol/model-gateway.md#requests-and-answers)
  states its rules.
- It sees a ChatGPT login only in transit and keeps no copy.
- Each push to `main` that changes its code deploys it, before the
  Worker, as [Automatic deploys](../automatic-deploys.md) says.

## D1

- D1 holds the records of the app: users, orgs, members, sections,
  repositories, workspaces, automations and their runs, settings, the active preview hostnames, the
  records of attached files, and the records of the secrets, their grants,
  and their reveals. D1 also holds app access, codes and their uses,
  the sign-up pause, the waitlist switch, and the state of approval emails.
- D1 also holds the provider account of each org with the record of each
  switch. It also holds the weights of new orgs with the record of each
  change.
- The record of each workspace holds a copy of its
  [GitHub state](../protocol/github-banner.md#the-github-state).
  A list read takes this copy from D1. The GitHub summary adds no Durable
  Object read or GitHub call.
- Boat labels alone cannot hold these records, because a label is fixed
  after a create or a fork.

## Workspace Durable Object

- One Durable Object for each workspace. It runs in Western Europe, near
  Boat's machines. Each runner message passes between the object and the
  sandbox. Every workspace object gets the Western Europe hint, whatever
  its account. The `e2b` account runs in the United States, so each runner
  message of a workspace on `e2b` crosses the Atlantic.
  [Regions](../protocol/provider-accounts.md#regions) says that an account
  can run in another region.
- It holds the open tabs, the connection of the agent runner, and the
  messages that wait for the sandbox.
- It holds the secret requests of its workspace until their end, and each
  temporary value, encrypted, for its time. It hides each exact copy of
  each value that a run used, as
  [Secret requests](../protocol/secret-requests.md) says.
- It gives each turn its turn token. For each model request, it tells the
  model gateway whether the token still works and which login the turn
  uses.
- It also holds the start steps, the stop timer, the delete timer of an
  archived workspace, and the banner state.
- After each GitHub refresh, it copies the GitHub state from its banner
  state into the workspace record in D1. It copies in the order of its
  refreshes, from the banner state that it holds at that moment. So a
  replay of an older GitHub delivery cannot write an older state.
- A failed copy fails the refresh, so that a retry copies it again.
- It runs the trusted jobs of its sandbox: the fetch of a create, the
  branch change of Continue, and the repository change.
- For each start, it keeps the provider account with the org image and the
  sandbox. So the start continues after a restart.
- Its storage keeps the chat history, so a stopped or archived workspace
  still shows its chat, also after it leaves the list.
- It revokes the preview hostnames of its workspace.

## Attachment storage

- One R2 bucket holds the bytes of the files that users attach to chat
  messages, and D1 holds their records (decision 132). The bucket holds the
  files of every org, so the Worker's own records keep the orgs apart, as
  [Access and security](../protocol/isolation.md#orgs-and-workspaces)
  says.
- Only the Worker reads and writes the bucket. The browser sends each file
  in raw parts, and the Worker streams each part into the bucket
  (large-upload decision 1).
- Before the agent runner gets a message, the sandbox downloads each new
  file of the message from a route of the Worker, with a one-use token
  (large-upload decisions 2 and 5). The Worker starts that download
  through the provider of the sandbox.
- Once the sandbox has a file, the Worker deletes its bytes from the
  bucket, and D1 keeps its record (large-upload decision 3).
- [Attachment transfers](../protocol/attachment-transfers.md#the-stored-copy)
  states how long the bucket keeps a file.

## Sandbox providers

- Boat and E2B run the sandboxes and keep the saved snapshots
  (decision 2, and e2b decision 222). The app has one account with each.
- Boat was the first choice (decision 2). Sprites on Fly.io was the other
  option. Boat costs less, and it already has forks, saved snapshots, port
  URLs, desktop streams, and environments.
- E2B is the second provider, so that a Boat outage does not stop every
  org (e2b decision 222).
- Each org runs in one provider account at a time (decision 80, and e2b
  decision 222). That account holds the org image and the sandboxes of the
  new workspaces of the org.
  Its plan limits apply to its orgs together.
- A new org gets its account from the choice of an operator or from the
  weights. An operator can later switch the org to another account. The
  switch builds the org image on that account, and new workspaces start
  there when that build succeeds.
- Each workspace keeps its sandbox on the account that it started on. So
  after a switch, one org can have sandboxes on two accounts, and an older
  org image on the old account.
- The records name the account of each org, each sandbox, and each saved
  snapshot.
- The app does not depend on provider webhooks. The agent runner reports
  when a sandbox is ready. The Worker reads the state of a sandbox from the
  API of its provider when it needs it.
- A stop ends every process. Each provider keeps the disk and the enabled
  system services, and starts those services again after each resume. The
  [services](../protocol/services.md) of a workspace run in transient
  units, not enabled ones, so no resume starts them.
- E2B runs in its default cluster, in the United States, in an E2B project
  that holds only the app's work. Each E2B sandbox has private traffic.
- On E2B, the template gives the agents the same computer tools as on
  Boat (e2b decision 216). An E2B sandbox has no desktop stream.

## Sandbox software

The [sandbox software page](sandbox-software.md) describes the app's own
software in each sandbox: its programs, its releases and updates, the
services that it runs, and the software image.

## External services

- **GitHub App:** one app gives the sign-in, the repository access, and the
  webhooks of every org.
- **Anthropic and OpenAI:** the model use of each turn on a subscription
  token or an API key bills to the Claude or OpenAI account of the login
  of its session. That is the account of its starter, or the account of
  the org for an org login. The model requests of a turn reach them
  through the model gateway of the Worker. A settings file in the
  repository can send the requests of Claude to another address instead.
  The gateway keeps no copy of a request or an answer. The images of a
  turn spend the image login of its sender instead, through the image call.
- **Own endpoints:** an own endpoint is a gateway or a proxy that a user
  chose, such as a proxy that pools subscriptions. A member can connect
  one as a personal login of Claude or of Codex. An admin can connect one
  as the org login of an agent. For each turn on such a login, the model
  gateway forwards the model requests of the turn to the endpoint, with
  the saved key. So the endpoint gets the messages, the files, and the
  command results of those turns. No sandbox gets the address or the key.
  [Own endpoint logins](../protocol/own-endpoint-logins.md),
  [Org logins](../protocol/org-logins.md), and
  [Own endpoints](../protocol/model-gateway-requests.md#own-endpoints)
  state the rules.
- **Workers AI:** the Cloudflare model service writes a title for a
  workspace that has no name, from its first message, or from a later
  message when the first message has no text beside its files. Its use bills to the
  Cloudflare account of the app (decision 184).
- **Boat and E2B:** the app's accounts with them pay for every sandbox and
  every saved snapshot. Use of the app is free until billing starts, as
  [Pricing](../protocol/pricing.md) says.
- **Resend:** the email service sends every email of the app, from
  `mail.conductive.build`. These are the org invitations, the approval
  emails, and the feedback emails. The Worker sends each feedback email,
  with its screenshots, to the team inbox. The email provider of the
  operator hosts that inbox. The app keeps no copy of feedback, as
  [Feedback](../protocol/feedback.md) says.
