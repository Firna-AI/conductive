# Preset MCP servers for cloud agents

Status: Active. On branch `calummoore/perth-75ko`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

Conductive gives the agents of each cloud computer two built-in MCP
servers, `conductive` and `computer`. An MCP server gives an agent the
tools of a service, through the Model Context Protocol. A repository can
already add servers in its own `.mcp.json` and `.codex/config.toml`, with
keys in org env vars. This works only as a side effect of other runner
settings, and no doc says so. No server that needs an OAuth sign-in works.

On 13 November 2026 the user asked for preset MCP servers "like here".
The screenshot showed the MCP settings grid of Conductor, a competing
product. It had an Import from local tile and 24 tiles of services, from
Granola to Exa. The Stripe tile had an Installed mark. The design calls
list the 24 services.

This change adds an MCP servers tab to Settings, with a catalogue of
preset servers. A person picks a tile, signs in at the vendor or pastes a
key, and the connection gets a scope: personal or org. The change also
adds custom servers, the presets that need a registered client, and Import
from local in the Mac app (MCP decision 8 C). Each turn then gives both
agents the servers whose connections act in that turn. The agents call a
Worker address with the turn token. The Worker checks the turn, adds the
credential, and streams each request to the vendor.

The user chose this approach as MCP decision 1, and the scopes as MCP
decision 2, on 13 November 2026. The user answered MCP decisions 4 to 14
on 1 December 2026. MCP decisions 3 and 16 are open. The design calls
below are mine, with their dates and reasons. The change does not cover
these parts:

- MCP servers that run as programs in the cloud computer.
- MCP servers on the Mac of a member.
- The hosted MCP server for outside apps. On 1 December 2026 the user
  chose a remote MCP address with an OAuth sign-in on the Worker for it,
  as a change of its own. The follow-up item
  [Hosted MCP server for outside apps](follow-ups/hosted-mcp-server-for-outside-apps.md)
  holds that work.
- A choice of servers for each session or workspace. A later change adds
  it as a part of the Capabilities control, as
  [The control](../docs/protocol/capabilities.md#the-control) expects.
- A guide for the repository files that already work.

Contract owners:

- `docs/protocol/mcp-servers.md` and `docs/protocol/mcp-gateway.md`, which
  Milestone 2 adds.
- [Model gateway](../docs/protocol/model-gateway.md),
  [Model gateway: requests and answers](../docs/protocol/model-gateway-requests.md),
  and [Version pins](../docs/protocol/version-pins.md), for the turn token
  and its risks.
- [Access and security](../docs/protocol/access-and-security.md),
  [Isolation of orgs and sandboxes](../docs/protocol/isolation.md),
  [Tokens and secrets](../docs/protocol/tokens-and-secrets.md), and
  [Secrets](../docs/protocol/secrets.md).
- [Own endpoint logins](../docs/protocol/own-endpoint-logins.md), for the
  address rule of custom servers.
- [Agent tools](../docs/protocol/agent-tools.md) and
  [Agent runner](../docs/protocol/agent-runner.md).
- [Orgs and members](../docs/protocol/orgs-and-members.md),
  [Settings](../docs/protocol/settings.md),
  [Automations](../docs/protocol/automations.md),
  [Automation runs](../docs/protocol/automation-runs.md), and
  [Automation risks](../docs/protocol/automation-risks.md).
- [Command palette: actions and settings](../docs/protocol/command-palette-actions.md).
- [Permissions and Mac commands](../docs/protocol/desktop-commands.md), for
  Import from local.
- The [architecture doc](../docs/architecture.md), with
  [Components](../docs/architecture/components.md),
  [Flows](../docs/architecture/flows.md),
  [Data and trust boundaries](../docs/architecture/data-and-trust.md), and
  [Protocol docs](../docs/architecture/protocol-docs.md).
- The [Worker README](../worker/README.md), the
  [model gateway README](../worker/model-gateway/README.md), the
  [runner README](../runner/README.md),
  [Runner agent tools](../runner/agent-tools.md), the
  [runner interface README](../crates/cnd-runner-interface/README.md), the
  [SDK helper README](../runner/sdk-helper/README.md), and the
  [Mac app README](../desktop/README.md).
- The [mockups README](../docs/mockups/README.md) and the
  [mockup catalogue](../docs/mockups/catalogue.md).
- The [marketing README](../src/marketing/README.md), for the legal pages
  and the public guides.

## Terms

- **MCP server:** a program or a web address that gives an agent the tools
  of a service, through the Model Context Protocol.
- **Vendor:** the company that runs an outside service, such as Linear, and
  its MCP server.
- **Preset:** an entry of the catalogue for one outside service. It gives
  the name, the logo, the MCP address, the regions, the sign-in kinds, and
  the key header.
- **Tile:** the card of one preset on the MCP servers tab.
- **Connection:** the stored sign-in or pasted key of one preset. The
  Worker keeps it encrypted.
- **Scope:** the reach of a connection, chosen when a person makes it:
  personal or org.
- **Personal connection:** a connection with the outside account of the
  member who made it.
- **Org connection:** a connection that one org shares. It can act in the
  turns of each member of that org.
- **Sender:** the member whose message started the running turn. The
  GitHub token and the Mac requests of a turn follow its sender.
- **Starter:** the member who started a session. A session runs on the
  personal login of its starter or on the org login (decision 105, org
  login decision 1 B).
- **Turn token:** a secret of one turn. The agent programs send it to the
  Worker in place of a login. It works only while its turn runs.
- **MCP route:** the new Worker route on `api.conductive.build` that takes
  the MCP requests of the agents with the turn token.
- **Custom server:** an MCP server that is not in the catalogue. A person
  types its address.
- **Settings:** the dialog with Account settings, whose tabs hold what
  every org of a person shares, and the org settings of one org
  (`docs/protocol/settings.md:11-21`).
- **Automation:** an agent run without a person, on a schedule or on a
  pull request event. The product called it a routine until 16 November
  2026, so the decision records of 13 November 2026 say "routine".
- **CIMD:** a client ID metadata document. It is a JSON file at an HTTPS
  address of the app, and that address is the OAuth client ID at a vendor.
- **DCR:** dynamic client registration. The app registers itself as an
  OAuth client at a vendor with one request.
- **Pre-registered client:** an OAuth client that a person registers in
  advance in the console of a vendor.
- **Runner with MCP support:** a runner whose hello declares support for
  MCP servers. The field needs no new protocol version, as for the other
  fields of the hello (`docs/protocol/agent-runner.md:37-56`).

## Decisions

An MCP decision number, such as MCP decision 4, names a decision of this
change. The protocol docs cite it so, as
[Decision numbers](../docs/architecture.md#decision-numbers) says. A
conversation item number names the question in the conversation with the
user on 13 November 2026. The brainstorm notes of that conversation are in
`.context/mcp-feature/widen-narrow.md` and
`.context/mcp-feature/round-2-presets.md`. No milestone applies an option
of an open decision.

The options check of 13 November 2026 changed the root questions of MCP
decisions 3, 6, 10, 11, and 12. It added options to each open decision,
and it changed the recommendation of MCP decision 11 from A to F. Its new
problems added MCP decisions 13 and 14, and they changed some design calls
and TODOs. Its report is in
`.context/preset-mcp-servers/options-check-report.md`.

In the conversation of 18 November 2026, option G joined MCP decision 11,
and G replaced F as its recommendation.

On 1 December 2026 the user answered with this list: "1 = B, 4 = A, 5 =
A, 6 = C, 13 = B, 7 = B, 8 = C, 9 = A, 10 = A, 11 = G, 12 = B, 14 = A, 15 =
C". Each answered decision records its answer. MCP decision 1 has no
option B and has had the answer N since 13 November 2026. So "1 = B"
answers no decision, and MCP decision 3 stays open. Number 15 named the
hosted MCP server for outside apps, which is a change of its own. So this
plan has no MCP decision 15. The follow-up item
[Hosted MCP server for outside apps](follow-ups/hosted-mcp-server-for-outside-apps.md)
holds it. MCP decision 16 is new on 1 December 2026.

The options check of 1 December 2026 ran over MCP decision 16. It added
options D and E, and it kept the recommendation B. Its new problems
changed option A, option B, and the TODOs that wait for MCP decision 16.
Its report is in `.context/preset-mcp-servers/options-check-16.md`.

| MCP decision | Conversation item | Title | Severity | Effort | State |
| --- | --- | --- | --- | --- | --- |
| 1 | 1 | No path from agents to outside services | High | Large | Answered: N, 13 November 2026 |
| 2 | 3 | No rule for whose account acts | High | Large | Answered: the user's own option D, 13 November 2026 |
| 3 | 6 | Agents can change data at outside services | High | Medium | Open. Recommended: A |
| 4 | 8 | No rule for who makes org connections | High | Small | Answered: A, 1 December 2026 |
| 5 | 9 | No rule for where personal connections act | High | Small | Answered: A, 1 December 2026 |
| 6 | New | Vendors can refuse requests from the Worker | High | Small | Answered: C, 1 December 2026 |
| 7 | 4 | No rule for the orgs of personal connections | Medium | Small | Answered: B, 1 December 2026 |
| 8 | 5 | The whole feature is large for one release | Medium | Large | Answered: C, 1 December 2026 |
| 9 | 7 | No rule for who sees personal connections | Medium | Small | Answered: A, 1 December 2026 |
| 10 | 10 | Two connections can serve one preset | Medium | Small | Answered: A, 1 December 2026 |
| 11 | New | Custom server addresses have no rule | Medium | Small | Answered: G, 1 December 2026 |
| 12 | New | An org connection outlives its maker's access | Medium | Small | Answered: B, 1 December 2026 |
| 13 | New | Another person can finish a member's sign-in | High | Medium | Answered: B, 1 December 2026 |
| 14 | New | No admin control over the presets | Medium | Small | Answered: A, 1 December 2026 |
| 16 | New | Personal connections sit in one org's settings | Medium | Medium | Open. Recommended: B |

### 1. No path from agents to outside services

- **Answer:** N, on 13 November 2026.
- **Severity:** High. **Effort:** Large.
- **Source:** Design. Conversation item 1.
- **Category:** Docs or spec.
- **Location:** `runner/sdk-helper/src/providers/claude.ts:186-192`,
  `runner/sdk-helper/src/providers/codex.ts:101-104`,
  `docs/protocol/model-gateway.md:190`.
- **Background:**
  - Each cloud computer gives both agents two built-in MCP servers,
    `conductive` and `computer`.
  - Repository files can add servers, with keys from org env vars. A call
    then acts as the owner of the key, never as the member.
  - The model gateway keeps agent logins out of the sandbox (decision 120).
    The agents send a turn token, and the Worker adds the login.
  - Conductor has a cloud settings page with preset tiles. Its changelog
    says that a person adds a server there for cloud workspaces.
  - All options except P assume that Conductive is the OAuth client of each
    vendor. The source is the request for presets like Conductor's. P drops
    the assumption.
- **Problem:** Conductive has no catalogue of outside services, no sign-in
  to them, and no place to keep their credentials.
- **Impact if no action:** Members cannot give the agents Granola, Hex,
  Vercel, or another service that takes only a sign-in. The comparison row
  "MCP servers for cloud" stays Under consideration.
- **Root question:** How do the agents of a cloud computer use an outside
  service that a person connected once?
- **Options:**
  - **E.** The cloud computer gets the sender's credential for each turn. A
    helper asks the Worker for the access token or key, and the agents call
    each vendor directly. Every process in the sandbox can read the
    credential while the turn runs. A copied key works until someone
    replaces it. Effort: Large.
  - **N.** The agents call a Worker address with the turn token. The Worker
    checks the running turn, picks the connection, adds its credential, and
    streams each MCP request to the vendor. No outside credential reaches
    the cloud computer. It depends on vendors that accept requests from
    Cloudflare Workers. Effort: Large.
  - **F.** The Worker is the MCP client of each vendor, with a proxy for
    tool calls in the sandbox. It keeps the credentials out, as N does. It
    passes tools only, and it needs more Worker code. Effort: Large, the
    largest.
  - **P.** A broker company, such as Composio or Pipedream Connect, holds
    the sign-ins and hosts an address for each person. A new processor sees
    each token and each call, with fees and lock-in. Effort: Large, with a
    contract.
- **Left out:**
  - Repository files only, the earlier approaches A and B: they fail the
    services that take only a sign-in, and each repository needs a commit.
  - Org keys only, C, and personal keys only, D: they fail the same
    services. D also puts the keys in the sandbox.
  - Servers on the Mac, G: the tools stop when the Mac sleeps, and routines
    cannot use them.
  - A sign-in inside the cloud computer: it needs a sign-in in each
    workspace for each agent, and it leaves tokens on the disk.
  - Reads of the official MCP registry while the app runs: the registry
    asks host apps not to read it directly. Five presets are also missing
    from it.
- **Wider fix:** N. It removes the class "an outside credential that
  sandbox code can read" for each service that a person connects.
- **Previous examples:** Decision 120 put agent logins behind the model
  gateway. Commit `dfd2ebf15` sends the chatgpt.com requests of the gateway
  through an egress proxy.
- **Related:** N changes the rule "A turn token works only on the gateway
  routes" at `docs/protocol/model-gateway.md:190`. The answer covers that
  change. MCP decision 6 C answers the main risk of N: a vendor can refuse
  requests from Cloudflare Workers, as OpenAI does on chatgpt.com. No
  probe runs before the release. The live checks after the merge find each
  block.
- **Recommendation:** N. It keeps every outside credential out of the
  sandbox, reuses the turn token and the checks of the model gateway, and
  keeps full MCP.
- **Action:** apply N, as the user answered on 13 November 2026.

### 2. No rule for whose account acts

- **Answer:** the user's own option, recorded as D, on 13 November 2026.
  The user wrote: "when a mcp is made it can be set to personal or org,
  then that determines where it can be used".
- **Severity:** High. **Effort:** Large.
- **Source:** Design. Conversation item 3.
- **Category:** Security.
- **Location:** `docs/protocol/isolation.md:178-188`,
  `docs/protocol/orgs-and-members.md:160-173`.
- **Background:**
  - The GitHub token of a turn and its Mac requests follow its sender
    (`docs/protocol/isolation.md:182-184`).
  - Each session runs on the agent login of its starter (decision 105).
  - Only an admin changes the scripts and the env vars (decision 57). A
    change reaches every sandbox and runs in the turns of other members.
  - The changelog of Conductor says that its settings recommend the
    servers that teammates connected, and show who uses them.
- **Problem:** No rule says whose account at an outside service acts in a
  turn, or who chooses it.
- **Impact if no action:** The Worker cannot pick the credential of a turn.
- **Root question:** Whose account at an outside service acts in a turn,
  and who decides?
- **Options:**
  - **A.** Each member connects their own account. The connections of the
    sender serve each turn that the sender sends. Effort: Large.
  - **B.** Admins add shared org connections, which serve the turns of
    every member. Effort: Large.
  - **C.** Both A and B. Effort: Large.
  - **D.** The user's own option. Each connection gets a scope when a
    person makes it: personal or org. The scope decides where the
    connection acts. Effort: Large.
- **Left out:** The connections of the starter in each turn, as for agent
  logins. MCP decision 5 asks this again as its option B, for personal
  connections.
- **Wider fix:** None, because the answer sets one rule of identity.
- **Previous examples:** Decisions 21, 57, and 105.
- **Related:** D left these questions open. The user answered them on 1
  December 2026, except MCP decision 16, which is new:
  - MCP decision 4 A: only an admin makes an org connection.
  - MCP decision 5 A: a personal connection acts in each turn that its
    owner sends.
  - MCP decision 7 B: a personal connection acts in every org of its owner.
  - MCP decision 10 A: the personal connection of the sender acts before
    the org connection.
  - MCP decision 12 B: an org connection stops when its maker leaves, is
    removed, or is suspended.
  - MCP decision 14 A: no admin limits the presets in this change.
  - MCP decision 16 asks where a member makes the personal connections.
- **Recommendation:** Not recorded in this plan. The brainstorm notes
  proposed A in the first release and org connections in a later one.
- **Action:** apply D, as the user answered on 13 November 2026.

### 3. Agents can change data at outside services

- **Answer:** Open. The user's "1 = B" of 1 December 2026 matches no
  option of MCP decision 1, so the agent asks whether it means B here.
- **Severity:** High. **Effort:** Medium.
- **Source:** Design. Conversation item 6.
- **Category:** Security.
- **Location:** `runner/behavior.md:35-36`.
- **Background:**
  - Both agents run each tool call with no approval by a person
    (`runner/behavior.md:35-36`).
  - The brainstorm notes report a read-only form for some vendors, from
    their docs. Linear has the address `/mcp/readonly`. Supabase takes
    `read_only=true`, and Neon takes `readonly`. PostHog takes the header
    `x-posthog-read-only`, and PlanetScale has an address for insights
    only.
  - The notes found no read-only form for the other presets. Honeycomb and
    Datadog limit access through the scopes or roles of the account.
  - Text from other GitHub accounts can steer the agent of an automation
    run (`docs/protocol/automation-risks.md:17-23`).
  - All options except F assume that no person approves a tool call. The
    source is `runner/behavior.md:35-36`, not a protocol doc. F drops it.
  - Most options assume one limit for every kind of turn. No requirement
    says so, and no person watches an automation run. J drops it.
  - The options limit writes. A steered agent can also read private data
    and post it elsewhere. The design calls accept that risk, so it stays
    a separate question.
- **Problem:** A connection with full access lets an agent change or delete
  data at an outside service, with no person in the loop.
- **Impact if no action:** An agent error, or text that steers the agent,
  can delete the rows of a production database or close issues.
- **Root question:** What may an agent change at an outside service, and
  who sets that limit? The options check widened the first question, "How
  much may an agent change at an outside service by default?"
- **Options:**
  - **C.** Always read-only where the vendor offers it, with no switch.
    Cost: agents cannot write to these services, for example create a
    Linear issue. Effort: Small.
  - **D.** No read-only handling. Each connection uses the full-access
    address of its vendor. Effort: Small.
  - **A.** Read-only by default where the vendor offers it, with a switch on
    the connection. The tile says when a preset has no read-only form.
    Cost: a member turns the switch off for each service whose writes they
    want. Effort: Medium.
  - **B.** Full access by default, with a read-only switch where the vendor
    offers it. Cost: a member who does not look at the switch gives full
    access. Effort: Medium.
  - **H.** Added by the options check. The catalogue sets the default of
    each preset by the harm that its writes can do. Supabase, Neon, and
    PlanetScale start read-only, and Linear starts with full access. Each
    tile keeps the switch of A. Cost: one more field of the catalogue, and
    a member must read the tile to learn its default. Effort: Medium.
  - **I.** Added by the options check. As A, and an admin can lock the
    switch of a preset for every member of the org. Cost: a new org
    setting with its control, mockup, and protocol section. The repository
    rejected a similar admin setting for that cost
    (`docs/protocol/agent-tool-access.md:50-52`). Effort: Medium.
  - **J.** Added by the options check. As A, but automation runs and the
    turns that the workspace tools start always use the read-only form
    where it exists. The switch applies only to turns that a person sends.
    Cost: an automation cannot write to such a service, and the Worker must
    know the kind of each turn. Effort: Medium.
  - **E.** For every preset, the Worker refuses each call of a tool that
    the vendor does not mark as read-only in its tool list. Cost: the
    Worker must read the tool list in each stream and keep its marks
    between requests, so the design call "no copies" must change. Many
    servers do not mark their tools. Effort: Large.
  - **F.** A person approves each write call in the chat, as a Mac command
    asks first. Cost: a hold in the MCP route, a new chat part, and turns
    that wait. Effort: Large.
  - **G.** Added by the options check. The page of a connection lists the
    tools of the server, and a person turns off single tools. The Worker
    refuses their calls and removes them from the tool list. Cost: the
    Worker must get the tool list of each server and read each request
    body. Effort: Large.
- **Left out:** A tool policy inside the agent programs, such as the policy
  for each tool of the pinned Claude SDK. It fails the goal, because a
  steered agent can read the turn token from the process list and call the
  MCP route itself (`docs/protocol/version-pins.md:85-92`).
- **Wider fix:** E. It applies one rule to every preset, also to presets
  with no read-only form.
- **Previous examples:** Mac commands ask the person at the Mac before they
  run (decision 62). Since 13 November 2026, a secret request of an agent
  also waits for a member, in a card above the composer, with a time limit
  (`docs/protocol/secret-requests.md:95-132` and `:169-181`).
- **Related:** Milestones 1, 2, 3, 4, 7, and 10 have TODOs that wait for
  this answer.
- **Recommendation:** A. It protects data by default at each vendor that
  offers a read-only form, and a member allows writes with one switch.
- **Action:** ask the user, because the options trade safety against the
  work that agents can do, and no option is clearly best.

### 4. No rule for who makes org connections

- **Answer:** A, on 1 December 2026.
- **Severity:** High. **Effort:** Small.
- **Source:** Design. Conversation item 8.
- **Category:** Security.
- **Location:** `docs/protocol/orgs-and-members.md:158-173`.
- **Background:**
  - By MCP decision 2, a person chooses the scope of each connection.
  - An org connection acts with one person's outside account in the turns
    of every member, in every cloud computer of the org.
  - Only an admin changes the repositories, the scripts, and the env vars
    (decision 57). Reason: a change reaches every new sandbox and runs
    during the turns of other members.
  - Every member can make a personal connection.
  - Options A to D assume that an org connection acts in the turn of each
    member with no step by that member. The source is the Terms of this
    plan, not MCP decision 2. E drops it.
- **Problem:** No rule says who may make an org connection.
- **Impact if no action:** The connect dialog has no safe default. Either
  any member adds an account that acts in every turn, or nobody can add an
  org connection.
- **Root question:** Who may give the turns of every member an outside
  account?
- **Options:**
  - **A.** Admins only, as for scripts and env vars. Members see the org
    connections read-only. Effort: Small.
  - **B.** Any member. Cost: the account of one member then acts in the
    turns of every other member, with no check by an admin. Effort: Small.
  - **C.** Any member asks, and an admin approves the connection before it
    acts. Cost: a request, an approval, and a new screen. Effort: Medium.
  - **D.** Admins choose, for each preset, whether members may make its org
    connection. Cost: a new setting on each tile. Effort: Medium.
  - **E.** Added by the options check. Any member may make an org
    connection. It acts in the turns of a member only after that member
    turns it on, on its tile. Cost: each member must find and turn on each
    org connection. The routines of a member who did not turn it on do not
    get it. Effort: Medium.
- **Left out:** None.
- **Wider fix:** A. It reuses the rule of decision 57 for each change that
  reaches every member's turns.
- **Previous examples:** Decision 57.
- **Related:** MCP decision 12 B stops an org connection when its maker
  leaves. MCP decision 14 A adds no admin control of the presets.
  Milestones 1, 2, 6, 9, and 10 apply this answer.
- **Recommendation:** A. An org connection has the reach that made
  decision 57 keep scripts and env vars with the admins.
- **Action:** apply A, as the user answered on 1 December 2026.

### 5. No rule for where personal connections act

- **Answer:** A, on 1 December 2026. Since 13 November 2026, a message of
  another member also joins a running turn on the org login
  (`docs/protocol/messages-and-attachments.md:135-137`), so the cost of A
  also holds there.
- **Severity:** High. **Effort:** Small.
- **Source:** Design. Conversation item 9.
- **Category:** Security.
- **Location:** `docs/protocol/isolation.md:182-188`,
  `docs/protocol/session-calls.md:84-97`.
- **Background:**
  - The GitHub token of a turn and its Mac requests follow its sender
    (`docs/protocol/isolation.md:182-184`). Pushes show as the sender
    (decision 50).
  - A routine run uses its owner's agent login and GitHub token
    (`docs/protocol/isolation.md:185-188`). The owner sends the first turn
    of each run (`docs/protocol/automation-runs.md:40-50`).
  - Each session runs on the agent login of its starter (decision 105). Its
    share setting decides whether other members' messages may use it
    (decision 116).
  - A message that another member sends during a turn changes neither the
    GitHub token nor the Mac of the turn
    (`docs/protocol/message-lines.md:77-84`). Such a message joins
    the turn only while the starter shares the login
    (`docs/protocol/messages-and-attachments.md:135-137`).
  - All options assume that the Worker reads the sender and the starter
    from its own records, never from the sandbox
    (`docs/protocol/tokens-and-secrets.md:53-59`). This is a requirement.
  - Most options assume that a turn keeps its connections after a message
    of another member joins it. That rule covers the GitHub token and the
    Mac, not connections. E drops it.
  - Most options assume that turns that no person typed act as their
    sender. Examples are routine runs and the turns that the workspace
    tools start. G drops it.
- **Problem:** By MCP decision 2, the scope of a personal connection decides
  where it acts. No rule says which turns those are.
- **Impact if no action:** The Worker cannot choose the account of a turn.
  A wrong choice lets one member act as another member at an outside
  service.
- **Root question:** In which turns may the personal account of a member at
  an outside service act?
- **Options:**
  - **A.** In each turn that its owner sends. This follows the GitHub
    token. The owner of a routine sends the first turn of each run, so a
    run uses the owner's connections. Cost: a message of a teammate can
    join a running turn. It can then steer the agent while the agent uses
    the sender's connections, as for the GitHub token today. This happens
    only in a session whose starter shares the login. Effort: Small.
  - **B.** In each turn of a session that its owner started, whoever sends
    the message. Cost: the message of a teammate then acts as the owner at
    the outside service. It can read the owner's private notes or post as
    the owner. The share setting of agent logins does not cover
    connections. Effort: Small.
  - **C.** In each turn in a workspace that its owner owns. Cost: the
    message of every member there acts as the owner. The owner changes when
    an admin reassigns the workspace or a member leaves. So the account
    that acts can change with no notice. Effort: Small.
  - **D.** Only in turns that its owner sends in sessions that its owner
    started. Cost: the owner's connections do not reach the session of a
    teammate, also when the owner sends the message. Effort: Small.
  - **G.** Added by the options check. As A, but routine runs and the
    turns that the workspace tools start get no personal connections, only
    org connections. Cost: a routine that must act as its owner needs an
    org connection, which then serves every member. Effort: Small.
  - **E.** Added by the options check. As A, but the personal connections
    of the sender stop when a message of another member joins the turn.
    They stay off for the rest of that turn, and the MCP error names the
    cause. Cost: the agent loses tools in the middle of its work, and the
    Worker must record the join. Effort: Medium.
  - **F.** Added by the options check. As B, with a share setting on each
    personal connection, off by default, as for agent logins
    (decision 116). A message of a teammate uses the connections of the
    starter only while the starter shares them. Cost: a new setting with
    its mockup. Effort: Medium.
- **Left out:** None.
- **Wider fix:** A. One rule then covers Git, the Mac, and the outside
  services: the accounts of the sender act.
- **Previous examples:** Decisions 50, 62, and 105.
- **Related:** MCP decision 10 A builds on this answer. MCP decision 7 B
  lets a personal connection act in every org of its owner. Milestones 2,
  7, and 8 apply this answer.
- **Recommendation:** A. The member whose words start the turn is the
  member whose accounts act, as for Git and Mac commands today. Its one
  cost occurs only while the starter shares the login.
- **Action:** apply A, as the user answered on 1 December 2026.

### 6. Vendors can refuse requests from the Worker

- **Answer:** C, on 1 December 2026.
- **Severity:** High. **Effort:** Small.
- **Source:** Design. New in this plan.
- **Category:** Process.
- **Location:** `worker/model-gateway/egress.ts:16-102`,
  `tools/chatgpt-egress/egress-server.ts:98-105`.
- **Background:**
  - With MCP decision 1 N, the Worker calls each vendor from the addresses
    of Cloudflare.
  - OpenAI refuses Cloudflare Worker traffic on chatgpt.com with HTTP 403.
    The gateway sends those requests through an egress proxy outside
    Cloudflare (commit `dfd2ebf15`). Since then, the gateway sends them
    through an egress container on the Cloudflare account of the app,
    which OpenAI accepts (egress decision 1,
    `docs/protocol/model-gateway-requests.md:42-55`).
  - The probes of the brainstorm ran from a computer of the team, not from
    a Worker.
  - The brainstorm notes report that a customer of Datadog, Atlassian,
    Neon, PlanetScale, or Snowflake can allow only listed IP addresses.
    Such a list refuses the Worker, and a probe with no credential cannot
    find it.
  - The egress proxy of today calls only chatgpt.com origins
    (`tools/chatgpt-egress/egress-server.ts:98-105`). So each new proxied
    host also changes the proxy.
  - All options assume MCP decision 1 N, a user decision.
  - The probe options assume that a request with no credential meets the
    same block as a signed-in call. A block of signed-in calls only, or of
    high rates only, does not show in a probe. D and F avoid that case.
- **Problem:** Nobody knows which presets refuse requests from a Worker. A
  customer IP allow list can also refuse the Worker for one customer.
- **Impact if no action:** A blocked preset fails at each call after the
  release. The team finds it only in the live checks after the merge.
- **Root question:** How does a preset keep working when its vendor
  refuses requests from Cloudflare Workers? The options check widened the
  first question, "How does the team learn, before the release, which
  presets accept requests from the Worker?"
- **Options:**
  - **C.** No probe. The live checks after the merge find each block, and
    a blocked preset waits for a fix. Effort: Small.
  - **A.** Before the MCP route milestone, run a temporary Worker in the
    operator's Cloudflare account. It sends requests with no credential to
    the MCP address, the metadata, and the token endpoint of each preset.
    It records the status of each answer. Cost: a deployment, which needs
    the user's approval. Effort: Small.
  - **B.** Add a probe route for operators to the test deployment at
    `conductive.build`, in a small pull request of its own. Cost: probe
    code in the product and a merge to `main`. The route then becomes
    functionality, so its removal needs the user's approval. Effort: Small.
  - **E.** Added by the options check. Run the probe in the public Workers
    Playground of Cloudflare. Cost: nobody checked that the Playground
    needs no account, or that it uses the outbound addresses of a deployed
    Worker. So a pass there is weak evidence. Effort: Small.
  - **D.** Send all preset traffic through an egress proxy outside
    Cloudflare from the start, as for chatgpt.com. Cost: the proxy sees
    each vendor credential in transit, so it runs on a host of the
    operator. The proxy of chatgpt.com calls only chatgpt.com today, so it
    needs a change, and the protocol docs must name it as a trust
    boundary. A proxy with a fixed address also lets a customer add that
    address to its allow list. Effort: Medium.
  - **F.** Added by the options check. As C, and the MCP route sends each
    request through one egress switch. A deployment setting lists the
    hosts that go through the proxy, and the proxy uses the same list. A
    block that the team finds later then needs a setting change, not a
    release. Cost: the proxy sees the credentials of each listed host, and
    each change needs the operator. Effort: Medium.
- **Left out:** None.
- **Wider fix:** D. It removes the dependency on the addresses of
  Cloudflare for every vendor, also for IP allow lists.
- **Previous examples:** Commit `dfd2ebf15` added the egress proxy for
  chatgpt.com.
- **Related:** MCP decision 1. No milestone runs a probe. A task of the
  post-merge follow-up checks each preset from production, and it records
  a follow-up item for each blocked vendor.
- **Recommendation:** A. A probe of about an hour shows which presets need
  a proxy, and it leaves no probe code on `main`. For a blocked preset,
  the team then sends its hosts through an egress proxy, as for
  chatgpt.com, or leaves it out of release 1.
- **Action:** apply C, as the user answered on 1 December 2026.

### 7. No rule for the orgs of personal connections

- **Answer:** B, on 1 December 2026.
- **Severity:** Medium. **Effort:** Small.
- **Source:** Design. Conversation item 4. In the conversation, the item
  covered every connection. With MCP decision 2, it covers personal
  connections only, because an org connection belongs to one org.
- **Category:** Security.
- **Location:** `docs/protocol/tokens-and-secrets.md:237`.
- **Background:**
  - The agent logins of a user serve all of that user's orgs
    (decision 21).
  - Every member of an org reads every chat of the org (decision 39). An
    agent answer can repeat data from a connected service.
  - The outside account of a person usually belongs to one company. This
    is a guess, not a requirement. B drops it, and D drops it for personal
    tools.
  - All options assume personal connections, from MCP decision 2.
  - All options assume that a connection acts only in an org where its
    owner is a member (`docs/architecture/data-and-trust.md:43-46`). This
    is a requirement.
- **Problem:** No rule says whether a personal connection acts in one org
  or in every org of its owner.
- **Impact if no action:** An account of one company can act in the chats
  of another org. Or a member must connect again in each org.
- **Root question:** In which orgs may the personal connection of a member
  act?
- **Options:**
  - **A.** One connection for each org membership. A member who leaves the
    org loses it, and the Worker revokes the grant where the vendor allows.
    Cost: a member of several orgs connects in each org. A vendor can keep
    one grant for each pair of client and person. Then the revocation for
    one org can also end the connection in another org. Effort: Small.
  - **B.** One connection for all orgs of the member, as for agent logins.
    Cost: an account of one company can act in the chats of another org. A
    member who leaves an org keeps it for the other orgs. Effort: Small.
  - **C.** The member chooses the orgs of each personal connection. Cost: a
    list of orgs in the connect dialog and on each connection. Effort:
    Medium.
  - **D.** Added by the options check. The catalogue marks each preset as a
    company service or a personal tool. A personal tool, such as Context7,
    acts in every org of its owner, as in B. A company service acts in one
    org, as in A. Cost: one more field of the catalogue, and a member may
    not expect two rules. Effort: Medium.
- **Left out:** None.
- **Wider fix:** None, because the answer sets one rule of reach.
- **Previous examples:** Decision 21.
- **Related:** MCP decisions 5, 12, and 16. MCP decision 16 asks where a
  member makes the personal connections, which now serve every org.
  Milestones 2, 4, and 6, and the post-merge follow-up, apply this answer.
- **Recommendation:** A. An outside account usually belongs to one company,
  and the end of a membership then also ends its connections.
- **Action:** apply B, as the user answered on 1 December 2026.

### 8. The whole feature is large for one release

- **Answer:** C, on 1 December 2026. Every part ships in this change.
- **Severity:** Medium. **Effort:** Large.
- **Source:** Design. Conversation item 5. In the conversation, option A
  put org connections in release 2. With MCP decision 2, they are part of
  release 1 in each option except F.
- **Category:** Process.
- **Location:** None.
- **Background:**
  - The probes of the brainstorm found 21 presets that let a hosted app
    register itself as an OAuth client: 15 through a CIMD, and 6 through
    DCR only.
  - The notes report from the vendor docs that Asana needs a client that
    the operator registers once. Slack needs a listing in its Marketplace,
    or an internal app of each customer. Snowflake needs a security
    integration in each customer account.
  - Import from local reads the MCP settings of the member's Mac. Only the
    Mac app can read them, because the page has no bridge to the Mac
    (decision 62).
  - All options assume that release 1 holds the MCP route, because every
    later part needs it.
  - Most options put org connections in release 1. MCP decision 2 chose
    the scopes, not the release of each scope. F drops it.
- **Problem:** The full feature is large. One pull request for all of it is
  slow to review and to merge.
- **Impact if no action:** The 21 presets that are ready to build wait for
  the parts that need more work.
- **Root question:** Which parts of the feature ship first?
- **Options:**
  - **A.** Three releases. Release 1 holds the MCP route, the connections
    of both scopes, the 21 presets that register themselves, and pasted
    keys. It also holds the Installed and Recommended views. Release 2
    holds custom servers, Asana, Slack, and Snowflake. Release 3 holds
    Import from local through the Mac app, with names and addresses only,
    and no secrets. Effort: Large.
  - **B.** As A, with Import from local in release 1. Effort: Large.
  - **C.** Everything in one release. Effort: Large.
  - **D.** Release 1 with pasted keys only, and sign-ins in release 2.
    Cost: Granola, Hex, and Vercel take only a sign-in, and keys live long.
    Effort: Large.
  - **E.** Added by the options check. Release 1 signs in only through a
    CIMD and takes a pasted key for each preset that accepts one. DCR
    comes in release 2, so release 1 needs no registered clients. Cost:
    Hex waits, because it takes only a DCR sign-in. Datadog, Composio,
    Stripe, Supabase, and PlanetScale work with keys only at first.
    Effort: Large.
  - **F.** Added by the options check. As A, but release 1 holds personal
    connections only, and org connections come in release 2. Release 1
    then does not wait for MCP decisions 4, 10, and 12. Cost: the org scope
    that the user chose waits, and so does each shared service account.
    Effort: Large.
- **Left out:** None.
- **Wider fix:** None, because the answer sets the scope of this change.
- **Previous examples:** None found.
- **Related:** MCP decision 11 G applies to custom servers. Milestones 11
  to 14 build custom servers, the presets with registered clients, and
  Import from local in this change. Milestone 1 holds their mockups, and
  Milestone 2 holds their docs.
- **Recommendation:** A. It ships both scopes that the user chose, with 21
  of the 24 tiles. D, E, and F are smaller, but each one delays a part
  that the user asked for. Custom servers and the import then build on a
  tested base.
- **Action:** apply C, as the user answered on 1 December 2026.

### 9. No rule for who sees personal connections

- **Answer:** A, on 1 December 2026.
- **Severity:** Medium. **Effort:** Small.
- **Source:** Design. Conversation item 7. MCP decision 2 changed it: every
  member sees the org connections, so the item now covers personal
  connections and the Recommended view.
- **Category:** Security.
- **Location:** `docs/protocol/orgs-and-members.md:186`.
- **Background:**
  - Every member sees the org connections of the org, because they act in
    the turns of every member. This is a design call below.
  - The Recommended view of Conductor shows the servers that teammates
    connected, and who uses them.
  - A personal connection can show a private tool of a member, such as a
    personal Granola account.
  - All options assume that a personal connection never shows its token,
    key, or outside account to another member. The source is privacy. The
    nearest rule is the write-only rule of env vars at
    `docs/protocol/tokens-and-secrets.md:76-77`, which covers only their
    stored values.
  - The chat shows each tool call and its subject to every member
    (`docs/protocol/chat-and-events.md:186-189`, decision 39). So no option
    hides every use of a personal connection.
- **Problem:** No rule says what other members learn about the personal
  connections of a member.
- **Impact if no action:** The tab can show the private services of a
  member to the whole org, or hide what the team uses.
- **Root question:** What may other members learn about the personal
  connections of a member?
- **Options:**
  - **A.** Each member sees only their own personal connections. Admins
    also see the preset names of the personal connections of each member,
    with no account details. Effort: Small.
  - **B.** As A, and the Recommended view shows which presets members of
    the org use, with their names, as Conductor does. Effort: Small.
  - **C.** Nobody sees the personal connections of another member, also not
    an admin. Cost: the calls in the chat still show the services that a
    member uses. Effort: Small.
  - **D.** As A, and the Recommended view shows how many members use each
    preset, with no names. Effort: Small.
  - **E.** Added by the options check. As A, and the owner chooses for each
    personal connection whether the Recommended view shows it with the
    owner's name. Cost: a switch in the connect dialog and on the
    connection, and a default to choose. Effort: Medium.
- **Left out:** None.
- **Wider fix:** None, because the answer sets one rule of privacy.
- **Previous examples:** Decision 39 lets every member see every workspace.
- **Related:** Milestones 1, 2, 6, and 9 apply this answer. A design call
  of 1 December 2026 says what the Recommended view shows.
- **Recommendation:** B. Members learn which services their teammates use
  and whom to ask, and the outside accounts stay private.
- **Action:** apply A, as the user answered on 1 December 2026.

### 10. Two connections can serve one preset

- **Answer:** A, on 1 December 2026.
- **Severity:** Medium. **Effort:** Small.
- **Source:** Design. Conversation item 10.
- **Category:** Security.
- **Location:** None.
- **Background:**
  - By MCP decision 2, an org can have an org connection for Linear while
    a member also has a personal Linear connection.
  - Each server that an agent gets has a unique name. Two servers with the
    same tools can make the agent act with the wrong account.
  - All options assume one answer of MCP decision 5. They hold for each of
    its options.
  - Options A to E assume at most one personal connection of a member and
    one org connection for each preset. The source is the design call that
    names each server after its preset. It is not a requirement. F drops
    it.
- **Problem:** No rule says which account acts in a turn that has a
  personal and an org connection for one preset. Two connections with the
  same scope, such as two Linear workspaces, raise the same question.
- **Impact if no action:** The agent can act with an account that the
  member did not expect.
- **Root question:** When more than one connection for one preset can act
  in a turn, which accounts does the agent get? The options check widened
  the first question, "When a turn has a personal and an org connection
  for one service, which account acts?"
- **Options:**
  - **A.** The personal connection of the sender acts in the sender's
    turns. Members with no personal connection use the org connection.
    Effort: Small.
  - **B.** The org connection acts. A personal connection for the same
    preset acts in no turn while the org connection exists, and its tile
    says so. Effort: Small.
  - **D.** One connection for each preset in an org. The connect dialog
    offers no personal connection where an org connection exists, and no
    org connection where a personal one exists. Cost: a new rejection, and
    a member cannot act as themselves where an admin added a shared
    account. Effort: Small.
  - **C.** The agent gets both, as two servers with distinct names, such as
    `linear` and `linear_org`. Cost: twice the tools, and the agent can act
    with the wrong account. Effort: Medium.
  - **E.** Added by the options check. The maker of an org connection marks
    it Default or Required. A personal connection replaces a Default org
    connection, as in A. A Required org connection acts for every member,
    as in B. Cost: one more setting on the org connection and on its tile.
    Effort: Medium.
  - **F.** Added by the options check. Each connection gets its own server
    name, made from its preset and a short label, such as `linear_acme`. A
    person or an org can then have more than one connection for one
    preset. Cost: longer tool lists, and the agent can pick the wrong
    account. The chat shows a tool without its server, so members cannot
    see which account acted. Effort: Medium.
- **Left out:** None.
- **Wider fix:** None, because the answer sets one rule of choice.
- **Previous examples:** None found.
- **Related:** MCP decisions 4 and 5. Milestones 1, 2, 4, 7, 8, 10, and
  11 apply this answer.
- **Recommendation:** A. The member who connects their own account chose
  to act as themselves, and each turn keeps one account for each service.
- **Action:** apply A, as the user answered on 1 December 2026.

### 11. Custom server addresses have no rule

- **Answer:** G, on 1 December 2026.
- **Severity:** Medium. **Effort:** Small.
- **Source:** Design. New in this plan. It applies only to the custom
  server milestones.
- **Category:** Security.
- **Location:** None.
- **Background:**
  - A custom server is an MCP server that is not in the catalogue. A
    person types its address.
  - With MCP decision 1 N, the Worker sends each request and the credential
    of the connection to that address.
  - The app is on `app.conductive.build`, the machine routes are on
    `api.conductive.build`, and the port previews are on
    `*.conductive.page`.
  - The model gateway accepts a routed backend only as an HTTPS origin with
    no user credentials, path, query, or fragment
    (`docs/protocol/model-gateway-requests.md:40-41`).
  - The deployment names the hosts of the app in its settings `APP_ORIGIN`,
    `MARKETING_ORIGIN`, `MACHINE_ORIGIN`, and `PREVIEW_DOMAIN`
    (`worker/env.ts:8-11`). The Worker serves `conductive.build` itself
    too (`wrangler.jsonc:28`).
  - The own endpoint logins have one address rule (own endpoint decision
    9, `docs/protocol/own-endpoint-logins.md:118-129`). Their connect
    form, their save, the dispatch of a turn, and the gateway use it.
  - The sign-in of a custom server gives the Worker more addresses than
    the typed one. Examples are the metadata, the token endpoint, and the
    registration endpoint.
  - All options assume `https` and refuse the hosts of the app. The source
    is the safety of the credential. This holds.
  - Options A to C read only the text of the address. A DNS name can
    resolve to a private address, and nobody checked whether a Worker can
    reach one. D drops it.
- **Problem:** An address of the app itself, of a preview, or with an odd
  port can turn the MCP route into a relay.
- **Impact if no action:** A custom server can point the MCP route at a
  route of the app, with the credential of a member.
- **Root question:** To which addresses may the Worker send the requests
  and the credential of a custom server? The options check widened the
  first question, "Which addresses may a custom server use?"
- **Options:**
  - **A.** `https` only, a DNS name with no IP address, port 443 only, and
    no host of the app. The hosts of the app are each host that the
    deployment settings name, and each host under them. Effort: Small.
  - **B.** As A, with any port. Effort: Small.
  - **C.** Any `https` address, except a host of the app. Effort: Small.
  - **E.** Added by the options check. As A, and the address of a custom
    server stays as it was when the person connected. A new address needs
    a new connection. Effort: Small.
  - **F.** Added by the options check. As A, and the same rule applies to
    each address that the sign-in discovery returns. These are the
    metadata, the authorization server, and the token, registration, and
    revocation endpoints. Cost: a custom server whose sign-in uses another
    port or an IP address fails. Effort: Small.
  - **G.** Added in the conversation of 18 November 2026. Use the address
    rule of own endpoint logins (own endpoint decision 9,
    `docs/protocol/own-endpoint-logins.md:118-129`) for the typed address.
    Use it also for each address of the sign-in discovery: the metadata,
    the authorization server, and the token, registration, and revocation
    endpoints. The rule accepts only `https` with a public host name. It
    refuses `localhost`, each IP address, single-label and internal names,
    and names in the domains of the app and the previews. It also refuses
    a user name or a password in the address. Cost: a custom server whose
    address or sign-in uses an IP address fails. The rule refuses no port,
    as for own endpoints (gateway decision 8). Effort: Small.
  - **D.** Added by the options check. As A, and each egress proxy that
    carries the requests of custom servers resolves the name and connects
    only to a public address. It matters only if MCP decision 6 sends such
    requests through a proxy. Effort: Medium.
- **Left out:**
  - `http` addresses: the Worker would send credentials in plain text.
  - Hosts of the app: a connection could then send requests to the routes
    of the app and to previews.
- **Wider fix:** G, in place of F since 18 November 2026. One address
  rule, the rule of own endpoints, then serves each request to an address
  that a person chose, also each sign-in request.
- **Previous examples:** The rule for the routed backend of the model
  gateway at `docs/protocol/model-gateway-requests.md:40-41`. The address
  rule of own endpoint logins at
  `docs/protocol/own-endpoint-logins.md:118-162`.
- **Related:** MCP decision 8 C ships custom servers in this change. MCP
  decision 13 B covers the sign-in callback of every server. Milestones 1,
  2, and 11 apply this answer.
- **Recommendation:** G, changed from F in the conversation of 18 November
  2026. The options check of 13 November 2026 had changed it from A to F,
  because the metadata of a custom server can name a token or
  registration endpoint on a host of the app, and A does not check those
  addresses. G checks those addresses too, with the one rule that the app
  already applies to own endpoints.
- **Action:** apply G, as the user answered on 1 December 2026.

### 12. An org connection outlives its maker's access

- **Answer:** B, on 1 December 2026.
- **Severity:** Medium. **Effort:** Small.
- **Source:** Design. New in this plan.
- **Category:** Security.
- **Location:** `docs/protocol/orgs-and-members.md:239-253`,
  `docs/protocol/automations.md:208-228`.
- **Background:**
  - An org connection holds the sign-in or key of one person at the
    vendor, and it can act in the turns of every member.
  - When a member leaves or an admin removes them, their routines move to
    another member and turn off (decision 508 E). Runs on the logins of a
    member who left were rejected.
  - The routines of a suspended owner start no runs
    (`docs/protocol/automations.md:232-233`).
  - The brainstorm notes report that other products advise a service
    account for a shared connection. A service account belongs to the
    company, not to the person. The Worker cannot tell a service account
    from a personal account. D drops the assumption that the account is
    personal.
  - Options A to D assume that only a leave, a removal, or a suspension
    ends the link of the maker. Under MCP decision 4 A, an admin who
    becomes a member keeps access but loses the right to make org
    connections. E drops it.
- **Problem:** No rule says what happens to an org connection when its
  maker leaves the org, is removed, or is suspended.
- **Impact if no action:** The outside account of a former member can keep
  acting in the turns of the org.
- **Root question:** What happens to an org connection when its maker loses
  access to the org, or loses the right to make org connections? The
  options check widened the first question, "Whose outside account serves
  the turns of the org after the member who connected it loses access to
  the org?"
- **Options:**
  - **A.** The connection keeps acting. Its tile names the member who left.
    Cost: the personal account of a former member can keep acting.
    Effort: Small.
  - **B.** The connection stops acting. After a leave or a removal, the
    Worker deletes its token or key and revokes the grant where the vendor
    allows. Its tile keeps its settings and asks an admin to connect again.
    While the maker is suspended, it acts in no turn. Effort: Small.
  - **C.** The Worker deletes the connection with its settings. Effort:
    Small.
  - **E.** Added by the options check. As B, and the connection also stops
    when its maker loses the right to make org connections, such as an
    admin who becomes a member. Cost: a change of role stops a service for
    every member until an admin connects again. Effort: Small.
  - **D.** Added by the options check. The connection stops acting, and the
    Worker keeps its credential. An admin then chooses Keep, which lets it
    act again, or Remove. Cost: the account of a former member can act
    again with no consent of that person, and the credential stays stored
    until the admin chooses. Effort: Medium.
- **Left out:** None.
- **Wider fix:** None, because the answer sets one rule of offboarding.
- **Previous examples:** Decision 508 E for the routines of a member who
  leaves.
- **Related:** MCP decisions 4 and 7. Milestones 1, 2, 6, 7, 8, and 10
  apply this answer.
- **Recommendation:** B. It follows the rule for the routines of a member
  who left, and an admin restores the service with one sign-in.
- **Action:** apply B, as the user answered on 1 December 2026.

### 13. Another person can finish a member's sign-in

- **Answer:** B, on 1 December 2026.
- **Severity:** High. **Effort:** Medium.
- **Source:** Design. Added by the options check of this plan.
- **Category:** Security.
- **Location:** `docs/protocol/access-and-security.md:95-98`,
  `docs/protocol/desktop-sign-in.md:38-53`.
- **Background:**
  - After a sign-in, the vendor sends the browser back to the callback of
    the app. The address carries a code and the state of the sign-in. The
    address of the vendor page holds that state too.
  - The GitHub sign-in callback needs no sign-in. It checks its state
    value, which a signed cookie of the same browser carries
    (`docs/protocol/access-and-security.md:95-96`,
    `worker/security/README.md:110`).
  - A connect from the Mac app finishes in the default browser, as the
    GitHub App install does. Only the cookie store of the Mac app holds
    its sign-in, so that browser can lack it
    (`docs/protocol/desktop-sign-in.md:38-53`).
  - All options check a one-use state that expires after 10 minutes. The
    source is the practice of the GitHub sign-in. This holds.
- **Problem:** When the callback checks only the state, a person who gets
  the sign-in address of a member can finish it with their own vendor
  account. The connection of the member then acts with the account of
  that person.
- **Impact if no action:** The agents of the member can write code and
  chat text into an account that another person controls.
- **Root question:** How does the callback know that the person who
  finishes a sign-in is the person who started it?
- **Options:**
  - **A.** The callback checks only the one-use state. Cost: the risk of
    the problem stays, although only the member who started the sign-in
    sees its address. Effort: Small.
  - **B.** The Worker also sets a signed cookie in the browser that starts
    the sign-in, and the callback checks it, as the GitHub sign-in does. A
    sign-in from the Mac app first opens a one-use start address of the
    Worker in the default browser, which sets the cookie. Cost: a stolen
    start address still works once, before the member uses it. Effort:
    Medium.
  - **C.** The callback needs the sign-in of the member who started the
    sign-in. A browser without it asks for a sign-in first. Cost: a member
    who uses the Mac app must also sign in in the default browser. Effort:
    Medium.
  - **D.** After the callback, the connection waits until the member
    confirms it in the app, which shows the account name that the vendor
    reports. Cost: many vendors report no account name, so the confirm
    shows little. Effort: Medium.
- **Left out:** None.
- **Wider fix:** B. One check binds each sign-in to the browser that
  started it, also for later custom servers.
- **Previous examples:** The signed state cookie of the GitHub sign-in
  (`worker/security/README.md:110`).
- **Related:** MCP decision 11. Milestones 1, 2, 5, and 10 apply this
  answer.
- **Recommendation:** B. It binds each sign-in to the browser that started
  it, as the GitHub sign-in does, and it keeps the flow of the Mac app.
- **Action:** apply B, as the user answered on 1 December 2026.

### 14. No admin control over the presets

- **Answer:** A, on 1 December 2026.
- **Severity:** Medium. **Effort:** Small.
- **Source:** Design. Added by the options check of this plan. Both
  brainstorm rounds proposed an admin list of presets.
- **Category:** Security.
- **Location:** `docs/protocol/orgs-and-members.md:158-173`.
- **Background:**
  - By MCP decision 2, each member can make a personal connection.
  - An agent can send code and chat text of the org to each service that
    a connection of its turn reaches.
  - Only an admin changes the setup of the whole org, such as the scripts
    and the env vars (decision 57).
  - The brainstorm notes report that Claude, Cursor, and OpenAI let admins
    limit the connectors of members.
  - All options assume the fixed catalogue of the design calls. This
    holds.
- **Problem:** No rule says whether an admin can limit the presets that
  members connect in the org.
- **Impact if no action:** Each member can connect each preset. An org
  that must keep its code away from some services has no control.
- **Root question:** Who decides which outside services the agents of an
  org may reach?
- **Options:**
  - **A.** No admin control in this change. Each member can connect each
    preset of the catalogue. Effort: Small.
  - **B.** An admin can turn off a preset for the org. Members cannot
    connect it, and its connections stop acting. Every preset starts on.
    Cost: a setting on each tile, its mockup, and a protocol section.
    Effort: Medium.
  - **C.** As B, but every preset starts off until an admin turns it on.
    Cost: an admin must act before any member can connect. Effort: Medium.
- **Left out:** None.
- **Wider fix:** None, because the answer sets one rule of governance.
- **Previous examples:** Decision 57. The rejected admin setting for the
  reach of the session calls (`docs/protocol/agent-tool-access.md:50-52`).
- **Related:** MCP decision 4. Milestone 2 states this answer. No
  milestone builds an admin control of the presets.
- **Recommendation:** A in this change. A personal connection acts with the
  own account of the member, and B can follow with no change to the stored
  connections. B best protects an org that must limit where its code goes.
- **Action:** apply A, as the user answered on 1 December 2026.

### 16. Personal connections sit in one org's settings

- **Answer:** Open.
- **Severity:** Medium. **Effort:** Medium.
- **Source:** Design. New on 1 December 2026, from the answer to MCP
  decision 7 and the Settings dialog on `main`.
- **Category:** Docs or spec.
- **Location:** `docs/protocol/settings.md:11-35`,
  `docs/protocol/tokens-and-secrets.md:168-170`.
- **Terms:**
  - **Account settings:** the Account group of Settings. Its tabs hold
    what every org of the person shares.
  - **Org settings:** the group of Settings with the name of one org. Its
    tabs hold the settings of that org.
- **Background:**
  - Settings is one dialog with two groups: Account settings and the org
    settings (Settings decision 1 D, `docs/protocol/settings.md:11-35`).
  - A member connects personal agent logins in Account settings. An admin
    connects the org logins on the Agents tab of the org settings
    (`docs/protocol/tokens-and-secrets.md:168-170`).
  - The design of 13 November 2026 put one MCP servers tab in the org
    settings. Each member made personal connections there, with a scope
    choice in the connect dialog. A personal connection then served one
    org.
  - By MCP decision 7 B of 1 December 2026, a personal connection serves
    every org of its owner, as an agent login does.
  - The user described MCP decision 2 so: "when a mcp is made it can be
    set to personal or org". The words choose two scopes and a choice at
    the connect. They do not choose one dialog.
  - Options A, B, C, and E assume that the org connections live in the
    org settings. The source is `docs/protocol/settings.md:17-18`: an org
    connection is a setting of one org. The reason holds for where members
    see an org connection and where an admin manages it. MCP decision 4 A
    says who makes an org connection, not where. D drops the assumption.
  - All options assume that the org tab shows the personal connections
    that act in the turns of the viewer, because a member needs one view
    of the account that acts for each preset (MCP decision 10 A). This
    holds.
  - All options assume that the MCP servers live in Settings, from the
    request of 13 November 2026, and that one personal connection acts in
    every org of its owner (MCP decision 7 B). Both hold.
- **Problem:** A personal connection now serves every org of its owner. The
  design still makes and shows it on a tab of the org settings, which hold
  the settings of one org.
- **Impact if no action:** A member makes or removes a personal connection
  under the name of one org, and the change also acts in each other org.
  The MCP servers tab then breaks the split of Settings into account and
  org.
- **Root question:** Where does a member make and manage the personal
  connections that serve all of their orgs?
- **Options:**
  - **A.** Keep one MCP servers tab in the org settings for both scopes,
    with the scope choice in the connect dialog, as the design of 13
    November 2026. The tab of each org of a member shows the same personal
    connections. The scope choice, the tile, and the Remove confirm say
    that a personal connection acts in every org. Cost: a change in the
    tab of one org also changes the other orgs. `docs/protocol/settings.md`
    must then say that the org settings also hold the personal connections
    of the viewer. If open Settings decision 2 lets Settings offer other
    orgs (`docs/protocol/settings.md:44-45`), the same personal connections
    show under each org. Effort: Small.
  - **B.** Two tabs, as for agent logins. Account settings get an MCP
    servers tab for the personal connections. The org settings get an MCP
    servers tab for the org connections, which members see read-only. The
    tab sets the scope, so the connect dialog has no scope choice. The
    Installed view of the org tab still lists the personal connections of
    the viewer, read-only, with a link to the Account tab. Cost: two tabs
    with the catalogue, and their mockups. Effort: Medium.
  - **C.** One catalogue in the org settings with the scope choice, as in
    A. Account settings also get an MCP servers tab that lists and manages
    the personal connections. The org tab shows them read-only, with a link
    to that tab. Cost: two places for one personal connection, and the
    most mockups. Effort: Medium.
  - **D.** Added by the options check. All connections in Account
    settings. One MCP servers tab there holds the catalogue and both
    scopes. An admin also sees each org where they are an admin, and the
    tab lists the org connections of each org of the person, read-only for
    a member who is not an admin. The org settings get no MCP servers tab.
    Cost: the shared services of an org leave its org settings. The
    suspension notice, the maker-left state, and the admin view of MCP
    decision 9 A move into Account settings, grouped by org, and
    `docs/protocol/settings.md` changes for both groups. Effort: Medium.
  - **E.** Added by the options check. One catalogue on the org tab, with
    the scope chosen on the tile. Each tile offers "Connect for yourself"
    to every member, and "Connect for" the org to an admin. "Connect for
    yourself" opens the connect dialog of that preset on a new MCP servers
    tab of Account settings, as `/account/agents?connect=<agent>` opens the
    Connect form of an agent today (`src/app/router.ts:108-110`). That tab
    lists and manages the personal connections, with no catalogue. Cost:
    Settings moves from the org group to the Account group in the middle of
    a connect, and a member still finds the presets of a personal
    connection under the name of one org. Effort: Medium.
- **Left out:** A personal connection for each org: the user chose MCP
  decision 7 B. The options check brought back "All connections in
  Account settings" as D.
- **Wider fix:** None, because the wider fix is already in force: the
  split of Settings by owner (`docs/protocol/settings.md:15-18`) prevents
  this class of problem, and B keeps it. A, C, and D each make an
  exception to it, and E makes a partial exception.
- **Previous examples:** The personal and the org agent logins
  (`docs/protocol/tokens-and-secrets.md:168-170`, org login decision 1 B).
  The org Agents tab reuses the connect form of Account settings
  (`src/shell/settings/OrgLoginList.tsx:12-15`).
- **Related:** MCP decisions 2, 4, and 7. Milestones 1, 2, 5, 6, 7, 9, 10,
  12, and 14 have TODOs that wait for this answer.
- **Recommendation:** B. It is the only option that keeps each scope in
  the group of Settings that owns it, as the personal and the org agent
  logins do, and its two catalogues can share one part.
- **Action:** ask the user, because A changes a requirement of Settings,
  and B and C trade that one connect flow against the split of Settings,
  so no option is clearly best.

## Design calls

These calls are mine, made on 13 November 2026 under the decision test.
Each one stays within MCP decisions 1 and 2 or a requirement in force. On
1 December 2026 I applied the answers of that day to these calls, and I
checked them against `main`. Each call that I added on that day, or whose
choice I changed, starts with "(1 December 2026)". New paths, line
numbers, and names carry no mark.

### The catalogue and the tab

- The catalogue is a fixed list in the code, which the Worker, the app, and
  the mockups share. Reason: the docs of the official MCP registry ask
  host apps not to read it directly, and the registry is in preview. A
  probe of the brainstorm found no vendor entry there for five presets:
  Granola, Asana, Hex, Datadog, and Slack.
- Each tile shows the logo of its vendor, as the screenshot of the user
  does. The logos ship with the app, because the content security policy
  allows images only from the app, data addresses, and GitHub avatars
  (`worker/security/content-security.ts:11`). The rule against brand logos
  covers only the agents (`docs/protocol/agents-and-sessions.md:120-121`).
- (1 December 2026) The MCP servers tab of the org settings follows the
  Secrets tab, before Members. Its address is
  `/orgs/<org>/settings/mcp-servers`, because each tab keeps its own
  address (`docs/protocol/settings.md:80-91`). Reason: the org settings
  now have six tabs, and the Agents and Secrets tabs, which also set what
  agents use, come before Members. The call of 13 November 2026 put the
  tab fifth, after Members, when the org settings had four tabs.
- (1 December 2026) Every member opens the tab, also a member who is not
  an admin. MCP decision 16 decides whether each member makes personal
  connections there, or on a tab of Account settings.
- The command palette lists the new tab in its group of org settings, as
  it lists the other six tabs
  (`docs/protocol/command-palette-actions.md:168-171`).
- The tab has three views: All, Installed, and Recommended. All shows every
  preset. Installed shows each connection that acts in the turns of the
  viewer in this org.
- (1 December 2026) Recommended shows only the presets that the catalogue
  marks, the same for each member, with the Installed mark on each preset
  that the viewer connected. Reason: by MCP decision 9 A, a member sees no
  personal connection of another member, so the view cannot show the
  presets of teammates. The view stays, because the brainstorm notes infer
  that the screenshot of the request shows this view of Conductor, whose
  recommended presets its vendor chose. A drop of the view was not taken,
  because it departs from the screen that the user asked for, and only
  the user can change that request.
- (1 December 2026) An admin also sees the preset names of the personal
  connections of each member of the org, with no account detail (MCP
  decision 9 A). A member who is not an admin sees no personal connection
  of another member. The mockup milestone draws where the admin sees
  them.
- A suspended org shows the tab read-only, as it shows its other tabs.
- A region is a fixed choice of the catalogue. PostHog, Amplitude,
  Honeycomb, Hex, and Datadog have regions.
- (1 December 2026) A host that a person types, such as a Hex host of one
  company, uses a custom server, which ships in this change (MCP decision
  8 C). Its addresses follow the rule of MCP decision 11 G.
- The connect dialog names the step that the vendor needs from an admin of
  the customer. Examples are the domain list of Atlassian and the redirect
  list of Datadog.
- (1 December 2026) The catalogue holds the 24 presets of the screenshot,
  and all of them ship in this change (MCP decision 8 C). A preset also
  takes a pasted key where its vendor takes one. The brainstorm notes give
  the address and the sign-in kinds of each preset. The 24 services of the
  screenshot fall in three groups:
  - Through a CIMD: Granola, Notion, Airtable, Linear, PostHog,
    Amplitude, Sentry, Vercel, Cloudflare, Neon, Atlassian, Honeycomb,
    Context7, Firecrawl, and Exa.
  - Through DCR only: Hex, Datadog, Composio, Stripe, Supabase, and
    PlanetScale.
  - With a pre-registered client: Asana, Slack, and Snowflake.
- A custom server is a connection with an address that a person types.
  Its scope follows MCP decision 2.
- (1 December 2026) Only an admin makes an org custom server (MCP decision
  4 A). Its addresses follow the address rule of own endpoint logins (MCP
  decision 11 G). A personal and an org custom server for one address
  follow MCP decision 10 A, as two connections for one preset do.
- The scope of a connection stays as it was made. To change it, a person
  removes the connection and connects again. Reason: a change from
  personal to org moves the account of one person into the turns of every
  member, with no new sign-in.
- Every member sees the org connections of the org, with the member who
  made each one and its date. Reason: they can act in the turns of every
  member (MCP decision 2).
- (1 December 2026) Only an admin makes, reconnects, and removes an org
  connection. Other members see it read-only (MCP decision 4 A), as for
  the org logins (`docs/protocol/org-logins.md:63-68`).
- (1 December 2026) Each member can connect each preset. No admin limits
  the presets in this change (MCP decision 14 A).
- The Worker does not test a pasted key when a person saves it. A refused
  key shows at its first use: the call names the settings page, and the
  tile asks for a new key. Reason: a test at save adds a rejection, which
  needs the user.

### Credentials and sign-in

- The Worker stores each access token, refresh token, and key encrypted and
  write-only. No token or key returns to the browser. The runner and the
  Durable Object never get the credential of a vendor.
- (1 December 2026) The Worker encrypts a personal connection for its
  member and an org connection for its org. So a copied record does not
  decrypt as another connection, as for the org logins
  (`docs/protocol/org-logins.md:50-52`).
- The Worker is the OAuth client. It uses a CIMD first, then DCR. The
  brainstorm notes report this order from the MCP authorization spec of
  28 July 2026. Each sign-in uses PKCE.
- (1 December 2026) Asana uses a client that the operator registers once.
  Slack, Snowflake, and a custom server can use a client that the person
  registers, with its client ID and secret (MCP decision 8 C).
- The app serves one CIMD at a fixed address on `app.conductive.build`,
  with no sign-in. The Worker builds it from the app origin of the
  deployment.
- Each DCR registration serves the whole app, one for each preset and
  deployment. The Worker stores it encrypted.
- The sign-in callback is on `app.conductive.build`. It checks a one-use
  state that expires after 10 minutes.
- (1 December 2026) The callback also checks a signed cookie that the
  Worker set in the browser that started the sign-in, as the GitHub
  sign-in does (MCP decision 13 B). The callback needs no sign-in of the
  app.
- A connect from the Mac app finishes in the default browser, as the GitHub
  App install does (`docs/protocol/desktop-sign-in.md:38-48`).
- (1 December 2026) Such a connect first opens a one-use start address of
  the Worker in the default browser. That address sets the signed cookie
  and goes on to the vendor (MCP decision 13 B). It works once, and it
  expires with its sign-in.
- After the callback, a browser returns to the MCP servers tab. A sign-in
  from the Mac app ends on a page that says to go back to the Mac app. The
  Mac app reads the tab again when its window gets the focus.
- The Worker renews one access token at a time for each connection. It
  saves each new refresh token before it uses the new access token, as for
  ChatGPT sign-ins (`docs/protocol/tokens-and-secrets.md:199-202`).
  Reason: the docs of Notion say that it revokes a grant when a client
  sends an old refresh token again.
- A refused renewal marks the connection as needing a new sign-in, and its
  tile offers Reconnect.
- A removal deletes the stored credential. The Worker also revokes the
  grant where the vendor offers revocation.
- (1 December 2026) A personal connection serves every org of its owner
  (MCP decision 7 B). A member who leaves one org keeps it for the other
  orgs.
- (1 December 2026) An org connection stops acting when its maker leaves
  the org, is removed, or is suspended (MCP decision 12 B). After a leave
  or a removal, the Worker deletes its token or key, and it revokes the
  grant where the vendor offers revocation. Its tile keeps its settings
  and asks an admin to connect again. While its maker is suspended, it
  acts in no turn. A change of the role of its maker changes nothing,
  because the user did not choose option E.
- (1 December 2026) This differs from an org login, which stays when its
  admin leaves (`docs/protocol/org-logins.md:36-37`). Reason: an org
  connection often holds the sign-in of one person at a vendor, and an
  org login holds a key of the company.
- (1 December 2026) Delete org ends the org connections with the other
  data of the org (`docs/protocol/delete-org.md:14-15`). The Worker then
  revokes each grant where the vendor offers revocation.

### Secrets and Capabilities

`main` added the Secrets tab, its grants, and the Capabilities control
after 13 November 2026. I made these calls on 1 December 2026.

- A pasted key of a connection is neither an env var nor a secret of the
  Secrets tab. The Worker keeps it, as it keeps the agent logins, and no
  cloud computer gets it (MCP decision 1 N). Reason: the value of a secret
  reaches the cloud computer for a run that a grant allows
  (`docs/protocol/secrets.md:53-54`).
- A key from the Secrets tab for a connection was not taken. Reason: it
  would reach the cloud computer in a run, and the member who added the
  secret could replace its value (`docs/protocol/secrets.md:125-130`). That
  member could then send an org connection to an account that the member
  controls, which MCP decision 4 A keeps from members.
- A connection has no Reveal. Its credential stays write-only, as the
  agent logins and the env var values are. Reason: Reveal covers only the
  secrets of the Secrets tab (secrets decision 2 A,
  `docs/protocol/secrets.md:143-169`).
- An org connection acts in the turns of each member with no grant, as an
  org login serves each member. Only an admin makes it (MCP decision 4 A),
  as only an admin marks a secret for all agents
  (`docs/protocol/secrets.md:127`).
- The Capabilities control gets no part for the MCP servers in this
  change. Reason: by MCP decision 2 D, the scope of a connection decides
  where it acts. So no workspace and no session holds a grant of a
  connection that the control could show or change. A later choice of
  servers for each workspace adds its part to that control, as
  `docs/protocol/capabilities.md:24-30` expects.
- The agents learn their servers from their tool lists. The facts of a
  session stay its secrets (`docs/protocol/capabilities-agents.md:25`), so
  no change note names a connection.

### The MCP route

- The route is `/v1/mcp/<server>` on `api.conductive.build`, under `/v1/`
  as decision 102 requires. The gate accepts the turn token there, as on
  the model routes. The route accepts no other credential.
- The path names the server as the turn lists it. At each request, the
  Worker maps the name to a connection from its own records. So a request
  cannot choose an account that its turn cannot use.
- At each request, the Worker checks the turn token as the model gateway
  does. It then checks that the sender is still a member of the org and is
  not suspended. It also checks that the connection still exists and acts
  in the turn.
- (1 December 2026) For an org connection, the Worker also checks that its
  maker is still a member of the org and is not suspended (MCP decision
  12 B).
- The Worker forwards each request only to the address of the preset and
  region of the connection. It supports POST, GET, and DELETE of the
  Streamable HTTP transport of MCP.
- (1 December 2026) For a custom server, the Worker forwards each request
  only to its saved address. Before each request, it checks that address
  again with the rule of MCP decision 11 G, and it follows no redirect, as
  the gateway does for an own endpoint
  (`docs/protocol/model-gateway-requests.md:131-137`).
- The Worker drops the rest of the path after the server name, and the
  query of the request of the agent. Reason: a query that passes on could
  undo a read-only form, such as `read_only=true`.
- It forwards only allowed request headers, such as `Accept`,
  `Content-Type`, `Mcp-Session-Id`, `MCP-Protocol-Version`, and
  `Last-Event-ID`. It never forwards the turn token or a cookie. It follows
  no redirect. It sends back only allowed response headers.
- Each answer streams as it arrives, and the Worker holds back no part, as
  the model gateway does.
- The Worker never passes on a 401 or a sign-in challenge of a vendor. It
  answers with an MCP error that names the service and the settings page.
  Reason: a challenge makes the agent start a sign-in of its own.
- The route answers each refusal of its own with an MCP error with a
  stable code, never with HTTP 401. A refused credential, such as a turn
  token after its turn, gets HTTP 403. A body above its limit keeps HTTP
  413 (decision 93). Reason: a 401 makes an MCP client start a sign-in of
  its own.
- The route keeps the default body limit of 1,000,000 bytes for a request
  (decisions 65 and 93). It adds no byte limit and no time limit on an
  answer, as the model gateway does
  (`docs/protocol/model-gateway-requests.md:219-222`). The time limits of
  the agent programs apply. Reason: a new limit adds a rejection, which
  needs the user.
- (1 December 2026) A request starts only after a check of its turn
  passes. While it runs, the Worker checks the turn every 15 seconds, and
  a refusal stops the request at once. A check that answers late or fails
  does not stop it. This is the rule of the model gateway (gateway
  decision 6 and stream check decision 1,
  `docs/protocol/model-gateway-requests.md:165-188`). The call of 13
  November 2026 followed the earlier rule of the gateway, a stop within 30
  seconds, which stream check decision 1 replaced.
- The Worker keeps no copy of a request or an answer. It writes no body and
  no header value to a log, as the model gateway does.

### The turn and the agents

- (1 December 2026) The turn command carries the servers of its turn: the
  name and the Worker address of each, with no credential. The list holds
  a server only when a usable connection acts in the turn. It holds the
  personal connections of the sender and the org connections of the org
  (MCP decision 5 A). For a preset with both, the personal connection of
  the sender acts, and the org connection serves the members without one
  (MCP decision 10 A).
- A connection that needs a new sign-in or key stays out of the list, and
  its tile offers Reconnect. A request that fails during the turn gets the
  MCP error that names the settings page. Reason: a listed server that
  cannot start gives the agent no tool, and the tile tells the member.
- (1 December 2026) Each server takes the ID of its preset as its name,
  such as `linear`. A turn gets at most one connection for each preset
  (MCP decision 10 A), so each name is unique.
- (1 December 2026) A runner gets the list only when its hello declares
  support, as a runner announces change notes and skill reads today
  (`docs/protocol/agent-runner.md:37-56`). The field needs no new protocol
  version. An older runner sends no such field, so it gets no list, and
  its turns run without the servers, with no error. Reason: a turn can
  work without them, and graceful handling is the rule of the repository.
- (1 December 2026) A workspace gets the servers once its runner supports
  MCP. A cloud computer updates its runner by itself, at a later start or
  while its workspace is idle, as
  [Updates](../docs/protocol/sandbox-software.md#updates) says. A new
  cloud computer from a later org image has such a runner at once. The
  call of 13 November 2026 needed a new org image, because runners did
  not update themselves then.
- Both agents get each server as a remote HTTP server at its Worker
  address. The runner puts the turn token in an `Authorization` header of
  each server entry: `mcpServers` for Claude, and `mcp_servers` for Codex.
- The token never goes into the environment of an agent or of its tools,
  as for the model gateway (`docs/protocol/model-gateway.md:75-77` and
  `:141-142`).
- The pinned Claude SDK 0.3.318 passes `mcpServers` to its program as a
  `--mcp-config` command-line argument. So the header shows in the process
  list of the sandbox. Every process of the sandbox user can already read
  the turn token (`docs/protocol/version-pins.md:85-92`), so no new reader
  gets it.
- (1 December 2026) The runner gives Codex its servers as `-c` settings of
  its App Server (`runner/sdk-helper/src/providers/codex.ts:93-104`). So
  the header of Codex shows in the process list too, with the same result.
- A headers helper that reads a private file was the other way. It adds a
  program and a process for each server, for no new protection.
- (1 December 2026) A message that joins a running turn keeps the servers
  of that turn, because it keeps its sender. A connection that a person
  adds during a turn acts from the next turn.
- Each turn gets every connection that acts in it. No session chooses its
  servers. Claude defers the tools of a remote server behind its tool
  search when tool search is on, as the type of the pinned SDK says.
- MCP decision 3 decides what an agent may change at a service, and
  whether a person approves a write call. Today both agents run each tool
  call with no approval prompt of their own (`runner/behavior.md:35-36`).
  Only a Mac command and a secret request wait for a person. No design
  call adds such a wait.
- The agents stay the MCP clients. So all MCP features pass: tools,
  resources, and prompts.
- The chat shows a call to a connected server under the existing rule: the
  name of the tool without its server, and its subject
  (`docs/protocol/chat-and-events.md:184-189`). The mockups check whether a
  member can tell the service. If a member cannot, the last TODO of the
  mockup milestone raises a decision.

### Risks that the change accepts

- Sandbox code can copy the turn token during a turn. While the turn runs,
  the copy can call the connected servers of that turn, also from outside
  the sandbox. After the turn, the copy does nothing. The model gateway
  has the same risk today (`docs/protocol/version-pins.md:85-102`).
- A process that keeps running in the sandbox can get the turn token of
  each later turn while that turn runs
  (`docs/protocol/version-pins.md:108-113`). So it can act with the
  connections of later turns, also of other senders.
- Every member reads every chat of the org (decision 39). So an agent
  answer can show data from a personal connection to the whole org. The
  guide and the Privacy page say so.
- (1 December 2026) A personal connection acts in every org of its owner
  (MCP decision 7 B). So an account of one company can act in the chats
  of another org.
- (1 December 2026) A message of another member can join a running turn,
  on the org login or while the starter shares a personal login
  (`docs/protocol/messages-and-attachments.md:135-137`). It can then steer
  the agent while the agent uses the personal connections of the sender
  (MCP decision 5 A), as it can with the GitHub token and the Mac of the
  sender today.
- Text from other GitHub accounts can steer the agent of an automation run
  while it uses the connections of that run
  (`docs/protocol/automation-risks.md:17-23`).
- On a ChatGPT turn, the rules of the ChatGPT workspace can limit the MCP
  servers of Codex (`docs/protocol/tokens-and-secrets.md:227-232`). Such a
  turn can lack the servers.
- A vendor sees the addresses of Cloudflare, not of the cloud computer. A
  vendor, or a customer with an IP allow list, can refuse them.
- (1 December 2026) No probe runs before the release (MCP decision 6 C).
  The live checks after the merge find each block, and each blocked vendor
  gets a follow-up item. Until a fix exists, such a customer cannot use
  that preset, and the guide says so.
- (1 December 2026) A stolen one-use start address of a sign-in from the
  Mac app works once, before the member uses it (MCP decision 13 B).

### Names and docs

- The tab is "MCP servers", as in Conductor. No user-facing text names a
  sandbox provider, such as Boat or E2B, and no text uses "Claude Code" as
  a name.
- Two new protocol docs hold the requirements.
  `docs/protocol/mcp-servers.md` covers the catalogue, the tab, the
  connections, and who sees them. `docs/protocol/mcp-gateway.md` covers
  the MCP route. Reason: one doc would pass about 250 lines.
- A new public guide, `src/marketing/docs/mcp-servers.md`, in the group
  Manage, explains the tab, the scopes, and the risks.
- (1 December 2026) The design page of the mockups is
  `docs/mockups/design-mcp-servers.md`, as the newer design pages of the
  mockups are named, such as `design-secrets.md`.

## Components

- `src/shared/mcp-presets.ts`: the catalogue. Each preset gives its ID,
  name, logo key, MCP address for each region, sign-in kinds, client kind,
  key header, read-only form, vendor note, and recommended mark. It
  imports no React and no Worker module.
- The logo of each preset: an SVG file with the shared parts of the
  mockups, which the app also uses.
- D1 tables, in one migration that only adds tables:
  - `mcp_connections`: the scope, the org of an org connection, the member
    who made it, the preset or the address and the name of a custom
    server, the region, the read-only choice, the credential kind, the
    encrypted credential, the encrypted client of the person, the state
    with its cause, and the dates. A personal connection names no org,
    because it serves every org of its member (MCP decision 7 B).
  - `mcp_clients`: the client of each preset or custom server that
    registered through DCR, with its encrypted secret.
  - `mcp_sign_ins`: each sign-in that waits, with the hash of its state,
    the hash of its one-use start address for the Mac app, the encrypted
    PKCE verifier, the draft of its connection, the kind of its origin, and
    its expiry.
- `worker/mcp/`: a new area of the Worker with its own README. It holds the
  OAuth client, the app routes of the tab, and the MCP route.
- The gate of `api.conductive.build`: it accepts the turn token on
  `/v1/mcp/` too.
- One check of the turn token, which the model gateway and the MCP route
  share.
- The runner messages in `crates/cnd-runner-interface/`: a hello field
  that declares support (`runner_handshake.rs`), a field of the turn
  command with the servers (`runner_commands.rs`), and the same list in
  the options of the SDK helper (`sdk_helper_options.rs`). `ts-rs`
  generates their TypeScript into `src/shared/generated/` and
  `runner/sdk-helper/src/generated/`.
- The workspace: it keeps the hello field (`worker/chat/runner-hello.ts`),
  and it adds the list to each turn command
  (`worker/chat/runner-command-preparation.ts`).
- The Rust runner: it passes the list from the turn to the SDK helper
  (`crates/cnd-runner/src/engine/provider.rs`).
- The SDK helper: the server entries of both agents in
  `runner/sdk-helper/src/providers/claude.ts`, and in
  `runner/sdk-helper/src/providers/codex.ts` with `codex-mcp.ts`. The
  helper already gives both agents the `conductive` server, the program
  `conductive mcp` of `crates/cnd-tools/`, and the `computer` server.
- The tab in `src/shell/settings/`, with the mockup parts that it shares,
  as the other tabs do. Its name joins the tabs of `src/app/router.ts`,
  and its row joins the palette rows of `src/app/palette/commands.ts`.
- Import from local: a read action of the settings operation of the
  device connection (`src/shared/device.ts:84-99`), and a reader of the
  local settings files in the Mac app under `desktop/`.

## Milestone 1: Mockups

Tags: mockup

Depends on: none

Draw the MCP servers tab, its connect flow, a connection, and the errors.
Also draw custom servers, the presets with registered clients, Import from
local, the row of the command palette, and the calls in the chat. Draw
each screen on desktop and on a phone. Mark each part that waits for an
open decision. Read the
[mockups README](../docs/mockups/README.md),
[Orgs, members, and logins](../docs/mockups/orgs-and-logins.md), and
[Org logins](../docs/mockups/catalogue-org-logins.md) first. The tabs of
Settings live in `docs/mockups/src/components/settings/settingsGroups.ts`
and `docs/mockups/src/components/settings/OrgSections.tsx`. The body of
each org tab lives in `docs/mockups/src/screens/orgSettingsTabs.tsx`.

- [ ] Add the tab `mcp-servers` to the org settings, after Secrets: to
      `SettingsTab` and the links of `OrgSections.tsx`, to `orgTabs` of
      `settingsGroups.ts`, and to the tab body of `orgSettingsTabs.tsx`.
      Add its paths to `docs/mockups/src/paths.ts`.
  - [ ] A tab of Account settings for the personal connections. Waits for
        MCP decision 16.
- [ ] Add the logo of each of the 24 presets as an SVG with the shared
      settings parts. Record the source page of each logo.
- [ ] Add the page `app/org-settings/mcp-servers`, with the All view as its
      canonical screen: the grid of tiles, and one tile with the Installed
      mark.
- [ ] Add the child page `app/org-settings/mcp-servers/views`:
  - [ ] Installed, with a personal and an org connection.
  - [ ] Recommended, with the presets that the catalogue marks and the
        Installed mark.
  - [ ] The view of a member who is not an admin, with the org
        connections read-only (MCP decision 4 A).
  - [ ] The view of an admin, with the preset names of the personal
        connections of each member and no account detail (MCP decision
        9 A).
  - [ ] A suspended org, read-only.
- [ ] Add the child page `app/org-settings/mcp-servers/connect`:
  - [ ] A preset with a sign-in only, such as Granola.
  - [ ] A preset with a sign-in or a key, such as Linear, with the key
        field open.
  - [ ] A preset with regions, such as PostHog.
  - [ ] A preset whose vendor needs a customer admin, such as Atlassian.
  - [ ] The wait while the sign-in runs in another tab or in the browser.
  - [ ] The scope of the dialog. Only an admin makes an org connection
        (MCP decision 4 A). Whether the dialog has a scope choice waits
        for MCP decision 16.
  - [ ] The control of what an agent may change, such as a read-only
        switch. Waits for MCP decision 3.
- [ ] Add the child page `app/org-settings/mcp-servers/connection`: a
      personal connection, an org connection for an admin and for a
      member, Remove, and Reconnect.
  - [ ] An org connection whose maker left, which asks an admin to connect
        again (MCP decision 12 B).
  - [ ] A personal connection that acts in place of the org connection of
        its preset in the turns of its owner (MCP decision 10 A).
- [ ] Add the child page `app/org-settings/mcp-servers/errors`: a cancelled
      sign-in, a sign-in that the vendor refused, a vendor that does not
      answer, and a refused key.
  - [ ] A callback in a browser that did not start the sign-in (MCP
        decision 13 B).
- [ ] Add the child page `app/org-settings/mcp-servers/mac-app`: the
      browser page after a sign-in from the Mac app, and the tab in the
      Mac app after the return.
- [ ] Add the child page `app/org-settings/mcp-servers/custom`: the custom
      server form with the callback address to copy, the client ID and
      secret of the person, and an address that the rule of MCP decision
      11 G refuses.
- [ ] Draw the tiles of Asana, Slack, and Snowflake, with the steps that
      their clients need (MCP decision 8 C).
- [ ] Draw Import from local in the Mac app: its tile, the found servers
      with their presets, a server that runs a program, and a Mac app that
      does not answer (MCP decision 8 C).
- [ ] Add the page `app/chat/mcp-servers`: a turn with calls to two
      connected servers, and a call that fails with the error that names
      the settings page. Use the existing rule for tool lines.
- [ ] Add the row "MCP servers" to the group of org settings of
      `app/command-palette/settings`, after Secrets.
  - [ ] A row in the Account group. Waits for MCP decision 16.
- [ ] Add the user flow `user-flows/connect-an-mcp-server`: the All view,
      the connect dialog, the wait, the Installed view, and the chat turn
      that calls the server.
- [ ] Add the design page `docs/mockups/design-mcp-servers.md` with what
      the screens show. Link it from the mockups README.
- [ ] Add the new pages and the flow to the catalogue.
      `docs/mockups/catalogue.md` has 313 lines, so put their details in a
      linked page, `docs/mockups/catalogue-mcp-servers.md`. Link it from
      the catalogue with one paragraph, as the other linked pages are.
- [ ] Run `npm run mockups:check`. Smoke-test the changed pages on both
      sizes, in light and dark, with `npm run mockups:serve`.
- [ ] Update the design and the TODOs of this plan for each problem that
      the mockups show. Add an MCP decision when the decision test says so,
      for example for the tool line of a connected server.

## Milestone 2: Documentation and protocol

Depends on: 1

State the requirements and the decisions of the tabs, the connections, the
MCP route, custom servers, the registered clients, and Import from local.
Update each doc that restates the turn token, the secrets, the settings,
or the gates. A TODO that waits for an open decision writes only the rules
that every option shares, until the user answers.

- [ ] Each doc that this milestone touches and that passes about 250 lines
      moves sections to linked pages, as the `documentation` skill says.
      These docs pass 250 lines today: `agent-runner.md` (272),
      `orgs-and-members.md` (266), `isolation.md` (265), `agent-tools.md`
      (263), `secrets.md` (262), `automations.md` (258),
      `tokens-and-secrets.md` (255), `model-gateway.md` (253), and
      `automation-runs.md` (253) in `docs/protocol/`, and
      `docs/architecture/protocol-docs.md` (270).
- [ ] Add `docs/protocol/mcp-servers.md` with the rules of the catalogue,
      the tabs, the connections, the scopes, sign-in, keys, renewal, and
      removal. Define the MCP decision number. Cite MCP decisions 1 and 2.
  - [ ] What an agent may change at a service. Waits for MCP decision 3.
  - [ ] Only an admin makes, reconnects, and removes an org connection,
        and members see it read-only (MCP decision 4 A).
  - [ ] A personal connection acts in each turn that its owner sends, so
        also in the first turn of each automation run of its owner (MCP
        decision 5 A).
  - [ ] A personal connection acts in every org of its owner, and a member
        who leaves one org keeps it for the others (MCP decision 7 B).
  - [ ] A member sees only their own personal connections. An admin also
        sees the preset names of the personal connections of each member,
        with no account detail (MCP decision 9 A). Recommended shows the
        presets that the catalogue marks.
  - [ ] For one preset, the personal connection of the sender acts, and
        the org connection serves the members without one (MCP decision
        10 A).
  - [ ] An org connection stops when its maker leaves, is removed, or is
        suspended. After a leave or a removal, the Worker deletes its
        credential and revokes the grant where the vendor allows. An admin
        connects it again (MCP decision 12 B).
  - [ ] The callback checks the one-use state and the signed cookie of
        the browser that started the sign-in. A sign-in from the Mac app
        starts at a one-use start address (MCP decision 13 B).
  - [ ] Each member can connect each preset. An admin control of the
        presets was left out of this change, with its reason (MCP decision
        14 A).
  - [ ] Where a member makes and manages the personal connections. Waits
        for MCP decision 16.
  - [ ] Custom servers: the address rule of MCP decision 11 G for the
        typed address and each address of the sign-in discovery, the
        callback address to copy, a key header, and the client of the
        person.
  - [ ] Asana with the client of the operator, and Slack and Snowflake
        with the client of the person (MCP decision 8 C).
  - [ ] Import from local in the Mac app: the found servers give their
        names, addresses or commands, and header names, and no value.
  - [ ] The credentials of connections are not secrets of the Secrets
        tab, have no Reveal, and need no grant, as the design calls of
        1 December 2026 say. The Capabilities control has no part for the
        MCP servers.
- [ ] Add `docs/protocol/mcp-gateway.md` with the rules of the MCP route:
      its address, the turn token, the checks, forwarding, streams, errors,
      limits, and risks.
- [ ] `docs/protocol/model-gateway.md`:
  - [ ] Change "A turn token works only on the gateway routes" (line 190).
        The token also works on the MCP route, by MCP decision 1.
  - [ ] Say that on the MCP route the token uses the connections of the
        turn, not the login of its session (line 193).
  - [ ] Say that the MCP server entries of each agent carry the turn token
        in a header (lines 75-77 and 141-142).
  - [ ] Keep the rule that no process that the agent starts gets the token
        from the runner.
- [ ] `docs/protocol/version-pins.md`: the token works on the model routes
      and the MCP route (line 100). Add the connected servers to the risks
      of a copied token and of a process that keeps running (lines
      85-117).
- [ ] `docs/protocol/access-and-security.md`: the gate accepts the turn
      token on the MCP route too (lines 112-115). The CIMD, the sign-in
      callback, and the one-use start address need no sign-in (lines
      95-98). Add the MCP route to the routes of the machine hostname
      (lines 103-108).
  - [ ] The callback checks the signed cookie of the browser that started
        the sign-in (MCP decision 13 B).
- [ ] `docs/protocol/isolation.md`: keep "What a sandbox holds" (lines
      101-129) true, and say that no credential of a connection reaches a
      sandbox. Add the reach of a turn token to the connected servers to
      the risks.
- [ ] `docs/protocol/tokens-and-secrets.md`: add the credentials of
      connections to "Secrets that users enter" (lines 70-164), with the
      write-only rule and the renewal rule. Say that the workspace token
      does not work on the MCP route.
- [ ] `docs/protocol/secrets.md`: say in "Secrets and env vars" (lines
      45-67) that the credentials of connections are neither env vars nor
      secrets. The Worker keeps them, as it keeps the agent logins.
- [ ] `docs/protocol/agent-tools.md`: add a short section on connected MCP
      servers that links to `mcp-servers.md`.
- [ ] `docs/protocol/agent-runner.md`: a turn of a runner with MCP support
      also brings the servers of the turn (lines 150-165). Say how the
      hello declares support (lines 37-56).
- [ ] `docs/protocol/settings.md`: add the MCP servers tab to the org
      settings after Secrets (lines 34-35), with its address
      `/orgs/<org>/settings/mcp-servers` (lines 85-88).
  - [ ] A tab of Account settings, with its address. Waits for MCP
        decision 16.
- [ ] `docs/protocol/orgs-and-members.md`: in "Members and roles" (lines
      158-185), only an admin makes, reconnects, and removes an org
      connection (MCP decision 4 A), and every member makes personal
      connections.
  - [ ] In "When a member leaves" (lines 239-261), the org connections that
        the member made stop (MCP decision 12 B). The personal connections
        of the member stay for their other orgs (MCP decision 7 B).
- [ ] `docs/protocol/automation-runs.md`: the first turn of a run uses the
      personal connections of its owner (lines 40-50, MCP decision 5 A).
      `docs/protocol/automations.md`: a moved automation then uses those
      of its new owner (lines 208-228).
      `docs/protocol/automation-risks.md`: add the connections to the risks
      that stay open (lines 15-89).
- [ ] `docs/protocol/command-palette-actions.md`: the group of org settings
      holds seven tabs (lines 168-171).
  - [ ] A row in the Account group. Waits for MCP decision 16.
- [ ] `docs/protocol/desktop-commands.md`: add the read of the MCP
      settings files of the Mac for Import from local, beside "Settings
      results" (lines 200-241). No value of a header, an env var, or a
      token leaves the Mac.
- [ ] `docs/architecture.md`: the machine hostname also serves the MCP
      route (line 182). The app hostname also serves the sign-in callback,
      the start address, and the CIMD (line 181).
- [ ] `docs/architecture/components.md`: the Worker runs the MCP route and
      the OAuth client of the connections. Add the vendors to the external
      services.
- [ ] `docs/architecture/flows.md`: a chat turn that calls a connected
      server.
- [ ] `docs/architecture/data-and-trust.md`: the connections in the
      encrypted storage of the Worker (lines 24-25). The MCP route is the
      boundary between a sandbox and the vendors (lines 72-80). A custom
      server follows the address rule of an own endpoint (lines 86-90).
- [ ] `docs/architecture/protocol-docs.md`: list the two new docs and each
      new linked page.
- [ ] Read both legal pages in full: the Terms in `src/marketing/terms.ts`
      with `terms-service.ts`, `terms-org.ts`, and `terms-work.ts`, and the
      Privacy page in `src/marketing/privacy.ts` with `privacy-uses.ts`,
      `privacy-operations.ts`, `privacy-recipients.ts`, and
      `privacy-skills.ts`. Update each sentence that restates a changed
      fact. The known places are these:
  - [ ] `terms.ts:46-102`, "Your accounts": the connected services, their
        terms, and the calls through Conductive.
  - [ ] `terms.ts:231-244`, "Ending your use": a person removes
        connections on the MCP servers tab. The Terms give each scope of a
        login its own place (`terms.ts:237-239`), so the place of each
        scope of a connection waits for MCP decision 16.
  - [ ] `terms-org.ts:139-157`: the credential of a turn also reaches the
        connected servers of the turn. An org connection acts with the
        account of one person in the turns of every member.
  - [ ] `terms-org.ts:205-206`: admins also manage the org connections
        (MCP decision 4 A).
  - [ ] `privacy-uses.ts:117-133`, "Keys and logins": the tokens and keys
        of connections, stored encrypted and kept outside the cloud
        computer.
  - [ ] `privacy-uses.ts:201-214`, "Your code": the requests to connected
        services pass through Conductive, with no copy.
  - [ ] `privacy-recipients.ts`: the vendors that a person connects get
        the requests of the agents, and members see the answers (near
        lines 66-70). The credential of a turn reaches the connected
        servers (lines 124-141).
  - [ ] Import from local: the Mac app sends the names, the addresses, and
        the header names of the local servers, and no value.
  - [ ] Set the effective date of each changed page to the date of the
        change (`terms.ts:31`, `privacy.ts:28`). A change to the Terms
        text gives a new Terms revision on its own, because `TERMS_VERSION`
        in `src/shared/terms.ts` is a digest of the text.
- [ ] Read each public guide in `src/marketing/docs/` in full. Update each
      sentence that restates a changed fact, as
      [Website docs](../docs/protocol/website-docs.md) says. The known
      places are these:
  - [ ] "Know whose account an action uses" in `security.md:26-92`: add
        the connections of a turn to its table.
  - [ ] The turn token in `security.md:175-190`.
  - [ ] "Understand secrets" in `security.md:304-337`: the keys of
        connections are not secrets.
  - [ ] The table of roles in `orgs-and-members.md:183-200`: every member
        makes personal connections, and only an admin makes org
        connections.
  - [ ] "Apply setup changes" in `cloud-computer.md:409-473`: a cloud
        computer gets the servers after its software updates.
- [ ] Add the guide `src/marketing/docs/mcp-servers.md` in the group
      Manage. It covers the tabs, the scopes, sign-in, keys, custom
      servers, registered clients, Import from local, customer admins, IP
      allow lists, the shared chat, and the risks. Add it to
      [Source references](../src/marketing/docs-authoring.md#source-references).

## Milestone 3: The preset catalogue

Depends on: 2

Add the catalogue that the Worker, the app, and the mockups share.

- [ ] Add `src/shared/mcp-presets.ts` with the 21 presets that register
      themselves, as the components say. Take the addresses from the
      brainstorm notes, and check each one against the docs of its vendor
      again.
- [ ] Give PostHog, Amplitude, Honeycomb, Hex, and Datadog their regions.
- [ ] Record the read-only form of Linear, Supabase, Neon, PostHog, and
      PlanetScale. Its default waits for MCP decision 3.
- [ ] Mark the presets of the Recommended view, as the mockups draw them.
- [ ] Add `src/shared/mcp-presets.test.ts`: unique IDs, `https` addresses,
      an address for each region, and a sign-in kind or key header for
      each preset.
- [ ] Move the mockups to the shared catalogue, with no change to a screen.
      Run `npm run mockups:check`.
- [ ] Update the [shared README](../src/shared/README.md). It has 366
      lines, so move a part of it to a linked page, as the always-on rules
      say for a file of more than 300 lines.

## Milestone 4: Connection records

Depends on: 2, 3

Store the connections, the registered clients, and the waiting sign-ins,
encrypted.

- [ ] Add one D1 migration with `mcp_connections`, `mcp_clients`, and
      `mcp_sign_ins`, as the components say. Follow the
      [migrations README](../migrations/README.md).
  - [ ] A personal connection names no org, because it serves every org
        of its member (MCP decision 7 B). An org connection names its org.
  - [ ] Keep one personal connection for each member and preset, and one
        org connection for each org and preset (MCP decision 10 A).
  - [ ] The read-only field. Waits for MCP decision 3.
  - [ ] The migration only adds tables. So the previous Worker keeps
        working on the new schema, as
        [Keep the previous Worker working](../migrations/README.md#keep-the-previous-worker-working)
        says. Reserve a range of migration prefixes for this change in the
        migrations README.
- [ ] Encrypt each token, key, client secret, and PKCE verifier with the
      helpers of `worker/security/crypto.ts`, as for agent logins. Bind a
      personal connection to its member and an org connection to its org.
- [ ] Add the data functions: read the personal connections of a member
      and the org connections of an org, save, change the state, claim a
      renewal, and delete.
- [ ] Test with the local D1: encryption at rest, no credential in a read
      for the browser, a copied record that does not decrypt for another
      owner, and the renewal claim.
- [ ] Add `worker/mcp/README.md`, and link it from the
      [Worker README](../worker/README.md). Update the migrations README.

## Milestone 5: The OAuth client

Depends on: 4

Let a person sign in at a vendor, and keep the sign-in working.

- [ ] Serve the CIMD at its fixed address on the app hostname, with no
      sign-in. Build it from the app origin of the deployment.
- [ ] Read the protected resource metadata and the authorization server
      metadata of a preset. Accept only `https` addresses.
- [ ] Register through DCR when the vendor takes no CIMD, once for each
      preset, and keep the client.
- [ ] Start a sign-in: save the waiting sign-in with its state, PKCE
      verifier, and draft, and return the authorization address. Set a
      signed cookie in the browser that starts it (MCP decision 13 B).
- [ ] Serve the one-use start address of a sign-in from the Mac app. It
      sets the signed cookie in the default browser and goes on to the
      vendor (MCP decision 13 B).
- [ ] Add the callback: check the one-use state, its expiry, and the
      signed cookie, exchange the code, and save the connection. Return to
      the tab, or show the page for the Mac app.
  - [ ] The tab that a sign-in of a personal connection returns to. Waits
        for MCP decision 16.
- [ ] Renew before expiry, one renewal at a time for each connection. Save
      the new refresh token before the new access token is used. Mark the
      connection after a refused renewal.
- [ ] Revoke the grant at the vendor after a removal, where the vendor
      offers revocation.
- [ ] Add a fake vendor server for the tests, beside the fake GitHub, Boat,
      and E2B servers. Test the CIMD, DCR, a reused state, an expired
      state, a callback in another browser, a reused start address, the
      order of a renewal, and a refused renewal.
- [ ] Update `worker/mcp/README.md`.

## Milestone 6: The app routes of the tab

Depends on: 4, 5

Give the tab its data and its actions.

- [ ] Add a route that lists the catalogue with the state of each preset
      for the viewer. The state covers the viewer's own connections and the
      org connections.
  - [ ] The list that each tab reads, in Account settings and in the org
        settings. Waits for MCP decision 16.
- [ ] Add routes that save a key, start a sign-in, reconnect, and remove a
      personal connection. Only its owner changes it. Put these routes
      under the account, because a personal connection serves every org of
      its owner (MCP decision 7 B).
- [ ] Add the same routes for org connections, under the org. Only an
      admin makes, reconnects, or removes an org connection (MCP decision
      4 A).
- [ ] Refuse each write to an org connection in a suspended org, as the
      other settings do.
- [ ] Give an admin the preset names of the personal connections of each
      member of the org, with no account detail. Give a member who is not
      an admin no personal connection of another member (MCP decision
      9 A).
- [ ] When a member leaves the org or an admin removes them, stop each org
      connection that the member made there. Delete its credential, and
      revoke the grant where the vendor offers revocation (MCP decision
      12 B). Keep the personal connections of the member, which serve
      their other orgs (MCP decision 7 B).
- [ ] Show an org connection whose maker is suspended as a connection that
      acts in no turn (MCP decision 12 B).
- [ ] Delete the org connections of a deleted org with its other data, and
      revoke each grant where the vendor offers revocation.
- [ ] Add the routes to the route list of the
      [Worker README](../worker/README.md). The README has 295 lines, so
      move the route list to a linked page if the new routes take it past
      300 lines.
- [ ] Test each route: membership, the owner rule, the admin rule of org
      connections, the write-only rule, the view of an admin and of a
      member, a member who leaves, and a suspended org.

## Milestone 7: The MCP route

Depends on: 4, 5

Forward the MCP requests of the agents to the vendors.

- [ ] Let the gate of `api.conductive.build` accept the turn token on
      `/v1/mcp/`, and no other credential there. Add the path to
      `MACHINE_PATHS` in `src/shared/agent-tools.ts`.
- [ ] Check each request: the turn token, then the sender, then the
      connection, and for an org connection its maker (MCP decision 12 B).
      Move the check of the turn token to one helper that the model
      gateway and the MCP route call.
- [ ] Pick the connection of the named server for the turn: the personal
      connection of the sender, or else the org connection (MCP decisions
      5 A and 10 A).
- [ ] Forward POST, GET, and DELETE to the one address of the preset and
      region, with the credential of the connection. Drop the rest of the
      path and the query of the agent request. Apply the header lists of
      the design. Follow no redirect.
- [ ] Apply the limit of what an agent may change, such as the read-only
      form of the connection. Waits for MCP decision 3.
- [ ] Stream each answer with no hold. Check the turn every 15 seconds
      while a request runs, and stop the request at the first check that
      refuses, as the model gateway does. Cancel the vendor request when
      the agent closes its connection.
- [ ] Answer a vendor 401, an expired connection, and a removed connection
      with the MCP error that names the service and the settings page.
      Never pass on a sign-in challenge.
  - [ ] The settings page that the error names for a personal connection.
        Waits for MCP decision 16.
- [ ] Answer each refusal of the route itself with an MCP error and HTTP
      403, or HTTP 413 for a body above its limit. Never answer HTTP 401.
- [ ] Write no body and no header value to a log.
- [ ] Test each check with the fake vendor server: a copied token after
      the turn, the connection of another member or of another org, and an
      org connection whose maker left or is suspended.
- [ ] Also test the header lists, a dropped query, streams, a vendor 401,
      a refusal of the route, and the end of a turn.
- [ ] Update `worker/mcp/README.md` and the
      [model gateway README](../worker/model-gateway/README.md). The model
      gateway README has 297 lines, so move a part of it to a linked page
      if the change takes it past 300 lines.

## Milestone 8: The servers in each turn

Depends on: 7

Give both agents the servers of each turn.

- [ ] In `crates/cnd-runner-interface/src/`, add the support field to the
      hello in `runner_handshake.rs`, the server list to the turn command
      in `runner_commands.rs`, and the same list to the options of the SDK
      helper in `sdk_helper_options.rs`. Make each new field optional, as
      `capabilities` is. Each server has a name and a Worker address, and
      no credential.
- [ ] Run `cargo run -p cnd-runner-interface --example export_bindings`.
      It regenerates the TypeScript in `src/shared/generated/` and
      `runner/sdk-helper/src/generated/`. Commit the generated files, and
      never edit them by hand.
- [ ] Make the workspace keep the support field of the hello
      (`worker/chat/runner-hello.ts:40-44`). Make it add the list to each
      turn of a runner that declares support
      (`worker/chat/runner-command-preparation.ts:175-203`).
- [ ] Put in the list the personal connections of the sender and the org
      connections, one for each preset (MCP decisions 5 A and 10 A). Leave
      out each connection that needs a new sign-in or key, and each org
      connection whose maker left or is suspended (MCP decision 12 B).
- [ ] Keep an older runner working. Its hello has no support field, so it
      gets no list, and its turns run without the servers, with no error.
      Test a turn with the hello of an older runner.
- [ ] In the Rust runner, pass the list from the turn command to the
      options of the SDK helper
      (`crates/cnd-runner/src/engine/provider.rs:74-130`).
- [ ] In the SDK helper, give Claude one `http` entry in `mcpServers` for
      each server, with the turn token in the `Authorization` header
      (`runner/sdk-helper/src/providers/claude.ts:186-192`).
- [ ] Give Codex one entry for each server, with its address and the same
      header, as `-c` settings of its App Server
      (`runner/sdk-helper/src/providers/codex.ts:93-104` and
      `codex-mcp.ts`). First check the settings of a remote server with a
      header in the pinned Codex 0.170.0. The follow-up item
      [Codex drops fields of a stdio MCP server](follow-ups/codex-drops-mcp-server-fields.md)
      covers the same settings builder.
- [ ] Check which entry wins when a repository `.mcp.json` or
      `.codex/config.toml` names a server with the same name. Choose names
      that keep both working. Record the result in
      [Runner agent tools](../runner/agent-tools.md).
- [ ] Hide the turn token in the text that screens show, as for the model
      gateway. Write no token to a log.
- [ ] Test the entries of both agents, and that no command of an agent has
      the turn token in its environment.
- [ ] Test a turn with no connection.
- [ ] Run the Rust checks: `cargo fmt --all -- --check`,
      `cargo clippy --workspace --all-targets -- -D warnings`, and
      `cargo test --workspace`. Run the tests of the SDK helper with
      `npm run runner:test`.
- [ ] Update the [runner README](../runner/README.md), Runner agent tools,
      the [runner interface README](../crates/cnd-runner-interface/README.md),
      and the [SDK helper README](../runner/sdk-helper/README.md).

## Milestone 9: The MCP servers tab

Tags: ui

Depends on: 1, 3, 6

Show the tab with its three views, as the mockups draw it.

- [ ] Add the tab to the org settings after Secrets: to the tab names of
      `src/app/router.ts`, to the org tabs of
      `src/shell/settings/settings-tabs.ts`, and to
      `src/shell/settings/OrgTabContent.tsx`. Give it the views All,
      Installed, and Recommended.
  - [ ] A tab of Account settings for the personal connections. Waits for
        MCP decision 16.
- [ ] Draw the tiles with their logos from the shared parts of the mockups.
- [ ] Show the org connections to every member. Show them read-only to a
      member who is not an admin (MCP decision 4 A).
- [ ] Show an admin the preset names of the personal connections of each
      member (MCP decision 9 A).
- [ ] Show in Recommended the presets that the catalogue marks, with the
      Installed mark.
- [ ] Add the row of the tab to the group of org settings of the command
      palette, in `src/app/palette/commands.ts`.
  - [ ] A row in the Account group. Waits for MCP decision 16.
- [ ] Show the loading, empty, and error states of the list.
- [ ] Test the views, the view of a member and of an admin, and the row of
      the palette.

## Milestone 10: Connect and manage a connection

Tags: ui

Depends on: 1, 5, 6, 9

Let a person connect a preset, reconnect it, and remove it.

- [ ] Add the connect dialog with sign-in or key, the region, and the
      vendor note.
- [ ] Give the dialog its scope. Only an admin makes an org connection
      (MCP decision 4 A). Whether the dialog has a scope choice waits for
      MCP decision 16.
- [ ] Add the control of what an agent may change, such as a read-only
      switch. Waits for MCP decision 3.
- [ ] Open the sign-in in the same tab of a browser. In the Mac app, open
      the one-use start address in the default browser (MCP decision
      13 B), and read the tab again when the window gets the focus.
- [ ] Add the page of a connection with Reconnect, Remove and its confirm,
      and the states that need a new sign-in or key.
  - [ ] An org connection whose maker left (MCP decision 12 B), and a
        personal connection that acts in place of an org connection (MCP
        decision 10 A).
- [ ] Show the error states of the mockups.
- [ ] Test the dialog, the scopes, Reconnect, and Remove.
- [ ] Smoke-test the tab in `npm run dev`: the views, the dialog, a saved
      key, and Remove.

## Milestone 11: Custom servers and registered clients

Depends on: 5, 6, 7

Let a person add an MCP server that is not in the catalogue, and add the
presets that need a registered client.

- [ ] Check each address of a custom server with the address rule of own
      endpoint logins (MCP decision 11 G): the typed address at each save
      and before each request, and each address of the sign-in discovery.
      Reuse `isPublicEndpointHost` of `src/shared/endpoint-host.ts`, with
      the preview domain as a refused domain. Follow no redirect.
- [ ] Read the sign-in of any address, or take a key header, or take the
      client ID and secret of the person's own client. Show the callback
      address to copy.
- [ ] When a personal and an org custom server have one address, give the
      turns of the owner only the personal one (MCP decision 10 A).
- [ ] Give each custom server of a turn a name that differs from each
      preset ID and from each other server of the turn. Make the name in
      the Worker, so that no typed name needs a new refusal.
- [ ] Add Asana with a client that the operator registers once. It needs an
      Asana account of the operator, so it waits for the user's approval of
      those credentials.
- [ ] Add Slack and Snowflake as presets that use the person's own client,
      with their address patterns.
- [ ] Test the address rule, the sign-in of any address, and own clients.
- [ ] Update `worker/mcp/README.md`.

## Milestone 12: Custom servers in the tab

Tags: ui

Depends on: 1, 10, 11

- [ ] Add the custom server form with the callback address to copy.
  - [ ] The tab that holds the form of a personal custom server. Waits for
        MCP decision 16.
- [ ] Add the tiles of Asana, Slack, and Snowflake.
- [ ] Test the form and its errors.

## Milestone 13: Import from local in the Mac app

Depends on: 6

Let the Mac app find the MCP servers of the local settings files of the
member, with no secret.

- [ ] Add a read action to the settings operation of the device connection
      (`src/shared/device.ts:84-99`). The Mac app answers with the name,
      the address or the command, and the header names of each server.
- [ ] Send no value of a header, an env var, or a token. Test that no such
      value leaves the Mac.
- [ ] Read the settings of Claude, Codex, Cursor, and VS Code on the Mac.
      Name no source "Claude Code" in a text that users read.
- [ ] Match each entry to a preset by its address. Mark each entry that
      runs a program as not available in the cloud.
- [ ] Keep older copies of the Mac app working. An older Mac app bundles
      an older web app with no Import tile, so it never asks for the read.
      The Worker sends the read only to the Mac app that asks for it.
- [ ] Test the reader with sample files.
- [ ] Update the [Mac app README](../desktop/README.md).

## Milestone 14: Import from local in the tab

Tags: ui

Depends on: 1, 10, 13

- [ ] Add the tile Import from local in the Mac app, and its list of found
      servers with their presets.
  - [ ] The tab that shows the tile. Waits for MCP decision 16.
- [ ] Open the connect dialog of the matching preset from each row.
- [ ] Test the list, a server with no preset, and a Mac app that does not
      answer.

## Milestone 15: Verification, commit, review, and pull request

Depends on: every other milestone

- [ ] Run the targeted tests of each milestone with
      `npm run test -- <file>`.
- [ ] Run `npm ci`, `npm --prefix desktop ci`, and
      `npm ci --prefix runner`, then the complete gate, `npm run check`.
      Run `npm run mockups:check` for the mockups.
- [ ] Run the Rust checks: `cargo fmt --all -- --check`,
      `cargo clippy --workspace --all-targets -- -D warnings`, and
      `cargo test --workspace`. Run
      `cargo run -p cnd-runner-interface --example export_bindings`, and
      check that the generated files show no change in Git.
- [ ] Commit with Conventional Commits and push the branch.
- [ ] Review the complete local diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request. Its description gives the decisions and the
      design calls of this plan with their dates, a permalink to this
      plan, and the follow-up items that the change adds. It also names
      each breaking change. The plan has none: the migration only adds
      tables, an older runner gets no server list, and an older Mac app
      has no new tab.

## Post-merge follow-up (non-blocking)

- [ ] Check that a running cloud computer of a test org updates to a
      runner with MCP support, and that its next turn gets the servers.
      This needs the deployed change.
- [ ] In a real workspace of a test org, connect one preset with a sign-in
      and one with a key. Send a turn with Claude and a turn with Codex
      that each call the server. This needs the deployed change and
      accounts at the vendors.
- [ ] Connect a preset from the Mac app. Check the return page and the
      read of the tab when the window gets the focus. This needs a Mac and
      a release of the Mac app with the change.
- [ ] Connect Datadog and Atlassian with accounts whose admins allow
      Conductive. Check the note of the connect dialog.
- [ ] In two orgs of one member, check that one personal connection acts
      in the turns of the member in both orgs (MCP decision 7 B). Remove
      the member from one org, and check that the connection still acts in
      the other org.
- [ ] Check each preset from the production deployment (MCP decision 6 C):
      its MCP address, its metadata, and its token endpoint, and one tool
      call where the team has an account. For each vendor that refuses the
      requests of the Worker, add a follow-up item under
      `plans/follow-ups/` with the preset, the refusal, and the ways to fix
      it. The model gateway sends the requests to chatgpt.com through the
      egress container, because OpenAI refuses requests from a Worker but
      accepts them from a Cloudflare container (egress decision 1). This
      needs the deployed change.
- [ ] Compare the catalogue with the metadata of each vendor, to find
      changed addresses.
