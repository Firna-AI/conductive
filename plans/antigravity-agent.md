# Antigravity agent for the Gemini models

Status: Active. On branch `calummoore/adding-neon-support-bl4z`, no pull request yet. Antigravity decisions 1 to 4 are approved. Antigravity decisions 7 and 8 are approved. I closed Antigravity decisions 5 and 6 as design calls after decision 8. Antigravity decisions 9 and 10 are approved. Milestones 1 and 1a are complete. The pull request that completes the work deletes this plan, as the `plans` skill says.

Members want to use Google's Gemini 4 Neon model with their Google AI Pro or Ultra subscription. Google allows a subscription only inside its own unmodified Antigravity program, `agy`. This change adds `agy` as a third agent beside Claude and Codex. The runner starts `agy` in the sandbox and talks to it through ACP, as T3 Code does. The member signs in to Google once. The Worker keeps an encrypted copy of `agy`'s sign-in files, and gives it to each Antigravity turn, as Antigravity decision 7 says. The sign-in never reaches the model gateway.

The change does not cover a Gemini API key, an org login for Antigravity, or a usage meter. Each of these is a follow-up item, as the design below says.

The research notes are in `.context/neon/research.md`. The source was the [Neon session](https://app.conductive.build/orgs/X6K5FFR3yoqyD5D1WfZdCk4GCk8QNz65J_GzQ5WkiOM/workspaces/9By88upGt5Rky0mss5Ytc0BmhNFAo11ixOQPJfYWzJc). Evidence belongs in `.context/antigravity-agent/`.

Contract owners:

- [Agents and sessions](../docs/protocol/agents-and-sessions.md).
- [Isolation](../docs/protocol/isolation.md) and [Model gateway](../docs/protocol/model-gateway.md).
- [Tokens and secrets](../docs/protocol/tokens-and-secrets.md), [The share setting](../docs/protocol/share-setting.md), and [Org logins](../docs/protocol/org-logins.md).
- [Agent runner](../docs/protocol/agent-runner.md) and [Sandbox software](../docs/protocol/sandbox-software.md).
- New protocol docs, `docs/protocol/antigravity-sign-in.md` and `docs/protocol/antigravity-turns.md`.
- The [runner README](../runner/README.md), [Agent logins](../runner/agent-logins.md), the [SDK helper README](../runner/sdk-helper/README.md), and the [Rust runner README](../crates/cnd-runner/README.md).
- The legal pages, `src/marketing/terms.ts` and `src/marketing/privacy.ts`, and the public guides in `src/marketing/docs/`.
- The [mockups README](../docs/mockups/README.md).

## Terms

- **`agy`:** Google's Antigravity command-line program. It runs the Gemini models with the member's own Google sign-in.
- **ACP:** Agent Client Protocol. A client sends prompts to an agent program and reads its events as JSON-RPC over stdin and stdout.
- **Google sign-in:** the Antigravity login that `agy` keeps after the member signs in with a Google account.
- **Google profile folder:** the folder of one `agy` process in a sandbox, where the runner writes the member's sign-in files for one turn.
- **Sign-in card:** the card above a composer that shows the steps of the Google sign-in, after the member presses Sign in to Google in the notice for a missing login.

## Google's rules

Clause 6 of the Antigravity Additional Terms changed on 1 December 2026. It bans three uses:

- Antigravity credentials, such as OAuth tokens, used directly in third-party software outside the official runtime.
- A modified or bypassed runtime, or the harness used as a raw model proxy for another agent loop.
- Entitlements shared, pooled, or resold across users.

It permits the unmodified harness through its supported interfaces, such as ACP, `agy -p`, MCP servers, skills, rules, and hooks. A violation suspends Antigravity access, with an appeal, and does not touch the Google account. Google staff added that a tool must not use Google's internal APIs. Usage reads go through `agy usage` or `agy -p "/usage"`.

Every milestone runs only Google's unmodified program, and never calls a Google model address itself. Antigravity decision 7 makes the Worker keep a copy of the member's sign-in files and give it to each turn. Google can read that as a use of Antigravity credentials outside its runtime, which clause 6(a) bans. Cal accepted this risk on 8 December 2026.

Risk: on 12 November 2026, before the new clause, a Google forum answer refused a hosted `agy acp` in a private multi-agent web app on a consumer sign-in. It allowed `agy acp` when one person types each prompt. The new clause permits calls from another harness and headless mode, so it replaces that answer. Google's FAQ still had the older wording on 1 December 2026. Milestone 3 reads the live terms and FAQ, and records any limit on prompts that no person typed, such as session calls and watch wakes.

## Decisions

### Antigravity decision 1: `agy` in the sandbox with the member's sign-in

Cal chose option C on 7 December 2026, with the words "1 = C". The root question was how a member runs Gemini 4 Neon in a workspace, within Google's terms, with their login safe.

- Chosen, C: run `agy` in the sandbox through ACP, unmodified, with the member's Google sign-in, as T3 Code does. This makes an exception to decision 120 for the Google sign-in only. Decision 120 says that no agent login enters a sandbox.
- Rejected, A: an own endpoint login with `gemini-4-neon` through an API service. It uses no subscription.
- Rejected, B: `agy` with a Gemini API key through the model gateway. It uses no subscription. It stays a follow-up item.
- Rejected, D: B first, then C. Cal chose the subscription route directly.
- Rejected, E: `agy` with the sign-in in a container on our servers. `agy` probably runs its tools itself, and our servers would keep members' Google sign-ins.
- Rejected, F: an "ask Neon" helper tool on our servers. Neon would not be a model in the picker, and our servers would keep the sign-ins.
- Left out: the gateway adds the Google sign-in to requests, and the gateway calls `agy` for each model request. Clause 6 bans both.
- Accepted risks: any process in the sandbox can read the Google sign-in while it is there. So can any org member with a terminal. A copied sign-in works outside Conductive.
- Antigravity decision 7 changes where the sign-in is kept: the Worker keeps one copy for each member, and each turn gets it.

### Antigravity decision 2: the share setting of a Google sign-in

Cal chose option A on 7 December 2026, with the words "2 = A". The root question was whether other members' messages can run on one member's Google sign-in.

- Chosen, A: follow the Claude rule. Sharing is off by default, and the owner can turn it on. The app warns that Google's terms forbid sharing.
- Rejected, B: never share a Google sign-in, with no share setting. Cal kept the owner's choice of decision 116.
- Left out: shared by default. It breaks Google's terms for every session that another member joins.

### Antigravity decision 3: the name of the new agent in the product

Cal chose option B on 8 December 2026, with the words "3 = B". The root question was which name members see for the third agent, so that the picker, the sign-in card, Google's sign-in page, and the legal pages agree.

- Chosen, B: "Antigravity", the name of Google's program, as T3 Code does. Product text says "agents powered by Claude, Codex, and Antigravity". The picker still names the Gemini models, such as "Gemini 4 Neon High". This follows the existing agents: Codex is the name of OpenAI's program, and the picker shows GPT models.
- Rejected, A: "Gemini", the model family. A Google co-branding guide for partners says not to write "powered by Gemini".
- Rejected, C: "Google", the company. It would be the only agent named after a company.
- Rejected, D: "Gemini" on most screens and "Antigravity" in the sign-in card and the legal pages. One agent would have two names.
- Rejected, E: B plus one shared list of agent names that every screen reads. The options check recommended it. Cal chose B without the shared list. Milestone 7 still adds the new name to each existing list, and fixes the two-way label in `src/shared/secret-request-markdown.ts`, which would call the new agent "Codex".
- Left out: "Neon", because the agent runs several models. "GPT" in place of "Codex", because the naming rule for Codex stays.
- My call, 8 December 2026: the wire value of the agent is `antigravity`, also in `Agent`, the D1 tables, and the model list. Reason: the wire values `claude` and `codex` match the names of their agents.

### Antigravity decision 4: a person's Google sign-ins after they lose access to the org

Cal chose option E on 8 December 2026, with the words "4 = E". The root question was how a person's Google sign-in stops being usable from an org's sandboxes once that person may no longer use the org, for any reason.

- Chosen, E: remove by state, and tell the person how to end copies.
  - A Google profile folder stays only while its owner passes the existing login access rule: a member of the org who is not suspended.
  - The Worker tells each sandbox which folders may stay. The start command removes every other folder before the org's startup script runs. The runner does the same at its hello and at its regular connection check.
  - When the read of the allowed list fails, every folder stays.
  - The Leave dialog and the Agents tab of Account settings say that a copy can outlive the removal. They say that removing Antigravity's access in the Google account ends every copy.
- Rejected, A: keep the files and refuse the turns. An admin's removal gives the person no time to sign out.
- Rejected, B: remove at a leave only. It misses a suspension and an account deletion.
- Rejected, C: remove at each named cause. It must know each cause, and the app has no event for some of them.
- Rejected, D: remove by state without the note. The person would not learn how to end copies made before.
- Left out: a sign-in that ends with each turn, because turns that no person starts could not run. A sign-in kept only in memory, because it stays in a running sandbox after the leave. Removal by hand by an admin or by the person, because D does the same work and nobody can forget it.
- Cost: one more D1 read at each start and each connection check. A wrong member list removes sign-ins, and those members sign in again.

### Antigravity decision 5: Get started for a person who uses only Antigravity

I raised this decision on 8 December 2026 with options A to E. Antigravity decision 8 C then let Get started start a Google sign-in. So on 8 December 2026 I closed it as my call, because the existing rule settles it. Cal can reopen it.

- Outcome: the agent step offers Sign in to Google beside Claude and Codex. The step is complete when a login serves the person for an agent, as `docs/protocol/get-started.md` already says. A Google sign-in is such a login. The step title names the three agents.
- Not needed: A to E changed the finish rule or added an account flag, because no Google sign-in could exist before a workspace.

### Antigravity decision 6: a message with a Gemini model before the Google sign-in

I raised this decision on 8 December 2026 with options A to G. Antigravity decision 8 C then let New workspace start a Google sign-in. So on 8 December 2026 I closed it as my call, because the existing rule of the Connect notice settles it. Cal can reopen it.

- Outcome: a member without a Google sign-in who picks a Gemini model sees the notice for a missing login, and Send stays off, as `docs/protocol/messages-and-attachments.md` says for every agent. In New workspace, the notice offers Sign in to Google through a sign-in computer. In a workspace, the sign-in card uses the cloud computer of the workspace. No message waits for a sign-in.
- Not needed: the queued first message of option F, the waiting message of the Milestone 1 mockups, and its line for other members.

### Antigravity decision 7: one Google sign-in for all of a member's workspaces

Cal chose the "sign in once" approach on 8 December 2026, with the words "we absolutely cannot have login on every workspace, that's unworkable, so we need to go for the sign in once approach". I read this as option B. The root question was how often a member must sign in to Google to use Antigravity, while staying within Google's terms.

- Chosen, B: the Worker keeps an encrypted copy of the member's sign-in files, and gives it to each Antigravity turn. The member signs in once.
- Rejected, A: one sign-in per workspace. Cal found it unworkable.
- Rejected, C: ship A now and ask Google before B. Cal rejected the per-workspace sign-in for any release.
- Rejected, D: B with a key that only the member's browser holds. The browser must then be open at each start, which fails for turns that no person starts.
- Rejected, E: a Gemini API key in Account settings. It does not use the Google AI plan. It stays a follow-up item.
- Risks that Cal accepted:
  - Clause 6(a) bans Antigravity credentials used directly in third-party software outside the official runtime. Google can read the Worker's copy as such a use, and suspend the member's Antigravity access.
  - Google may flag one token that many machines use.
  - Copies can conflict when `agy` renews its token.
- Milestone 3 checks that a copied sign-in works in a second cloud computer and keeps working after renewals. When it fails, the work stops, and Cal chooses again.

### Antigravity decision 8: where the member starts the one Google sign-in

Cal chose option C on 8 December 2026, with the words "8 = C". The root question was where a member can start their one Google sign-in.

- Chosen, C: both. The sign-in card of a workspace uses the cloud computer of that workspace. Account settings, Get started, and New workspace use a sign-in computer.
- Rejected, A: only in a workspace. A member could not sign in before a first workspace.
- Rejected, B: only from Account settings and Get started. A member who picks a Gemini model in a workspace would leave the workspace to sign in.
- Left out: a sign-in in the Worker without `agy`, because Google's terms ban it. A sign-in on the member's Mac, because only the Mac app could run `agy` there.

### Antigravity decision 9: the Google sign-in also reaches Google Cloud

Cal chose option A on 9 December 2026. He wrote "3 = A" and "4 = D", then confirmed with "1" that these meant decisions 9 and 10. The root question was how a member keeps the Google Cloud projects that their account can reach safe, when code in the cloud computer can copy the sign-in.

- Chosen, A: accept the wider reach. The protocol docs, the Terms, the Privacy page, and the guides state it. `agy`'s sign-in asks Google for the `cloud-platform` scope with offline access. So a copy of the sign-in, in a cloud computer or in the Worker, can reach every Google Cloud project that the account can reach. A copy with that reach can first add lasting access, such as a service account key.
- Rejected, B: a warning line at each place that starts a sign-in. Cal chose no warning on the screens.
- Rejected, C: only a Gemini API key. It does not use the Google AI plan.
- Rejected, D: B and a Gemini API key login in this change. It stays a follow-up item.
- Left out: fewer scopes, because no setting for fewer scopes is known and a changed `agy` breaks Google's terms. Isolation inside the cloud computer, because the sandbox user can run `sudo`. Only an access token, because it breaks clause 6(a) and `agy` could not renew it.

### Antigravity decision 10: turns that no person typed

Cal chose option D on 9 December 2026, as decision 9 says. The root question was which turns that no person typed may run a Gemini model in the first release.

- Chosen, D: automations and agent-created workspaces can run Gemini models. The Antigravity section of the Agents tab gets a switch, off by default: "Let turns that no person typed use your Google sign-in". While it is off, a turn that no person typed cannot run on the member's Google sign-in. These turns are automation runs, `create_workspace` and `create_session` calls, `send_message` calls to another session, and watch wakes.
- Rejected, A: keep both out in this change.
- Rejected, B: allow both, with no switch.
- Rejected, C: allow `create_workspace` only.
- Left out: automations now and create calls later, because B is better on every point.

## Design

Each line marked "My call" is a design call that I made on 7 December 2026, with its reason, unless it gives another date.

### The runner and `agy`

- The SDK helper gets a new provider, `providers/antigravity-*.ts`. It starts `agy acp` with the member's Google profile folder, and it speaks ACP over the existing JSON-RPC client in `providers/rpc.ts`. It implements the existing `ProviderProcess` interface: send, model change, interrupt, stop, and close.
- `agy` 1.5.26 answers `initialize` with ACP protocol version 1. It advertises `_meta.antigravity.systemPrompt.append`, so `session/new` carries the agent instructions in that field. `authenticate` cannot sign in without a display, so the sign-in uses `agy acp --login`. Facts from Milestone 3, in `.context/antigravity-agent/agy-check.md`.
- The ACP messages are `initialize`, `authenticate`, `session/new`, `session/resume`, `session/prompt`, `session/cancel`, `session/set_model`, and `session/set_config_option`. The provider maps `session/update` to the existing provider events.
- My call: the client offers no ACP terminal and no file writes, as T3 Code does. Reason: `agy` then runs its own commands and diff edits in the sandbox, which is where our agents work.
- My call: the provider answers each ACP permission request with allow. Reason: Claude and Codex already run with full access and no approval prompt.
- My call: the provider passes the workspace tools MCP server, `conductive mcp`, in `session/new`, and opts in to load its tools at once. Reason: every agent needs the workspace tools, and `agy` 1.5.26 loads client MCP tools only on demand unless the client opts in.
- My call: a message sent while a turn runs goes to `agy` as a new `session/prompt`, which `agy` reads as a steer. Reason: a cancel and restart kills its subagents, as T3 Code found.
- The runner saves the ACP session ID as the conversation ID of the session, and uses `session/resume` for later turns.
- My call, changed on 8 December 2026 after Milestone 3: one lasting Google profile folder for each member in each sandbox, at `~/.conductive/antigravity/<SHA-256 of the member ID>/`, with mode 0700. `agy` gets it through `--gemini-dir` with an absolute path, and `--app-data-dir antigravity-acp`. It holds the conversations, so that `session/resume` finds them. The runner writes the sign-in files into it only while at least one Antigravity turn of that member runs in the sandbox, and removes them when the last one ends. Reason: `agy` keeps its token file, `<gemini-dir>/<app-data-dir>/antigravity-oauth-token`, beside its conversations, and no flag separates them. `agy acp` ignores `GEMINI_HOME`.
- My call, changed on 9 December 2026: the sign-in files also include `credential-user-scope` and `plugin-secrets.json`, which `agy` keeps in `$XDG_CONFIG_HOME/antigravity/`. Each member's Google profile folder has its own `xdg-config/` folder, and `agy` gets it as `XDG_CONFIG_HOME`. Before each start, the runner links each top-level entry of `~/.config` into it, except `antigravity`, as the helper does for the shared Codex home. Reason: two members' turns in one cloud computer must not share or remove each other's sign-in files, and the tools that `agy` runs keep their settings through the links.
- My call, changed on 8 December 2026 after Milestone 3: the agent environment removes each inherited variable whose name starts with `GEMINI_`, `GOOGLE_`, `CLOUD_CODE_`, `AGY_`, `ANTIGRAVITY_`, or `JETSKI_`, and `DBUS_SESSION_BUS_ADDRESS`. It sets `AGY_CLI_DISABLE_AUTO_UPDATE=true` and `AGY_CLI_FORCE_FILE_TOKEN_STORAGE=1`. Reason: `CLOUD_CODE_URL` sends signed-in requests to another server, and an org's env vars reach every sandbox. The sandbox has a keyring, and `agy` tries it first. `AGY_ACP_FORCE_FILE_STORAGE` does nothing in 1.5.26.
- My call, 8 December 2026: the port list leaves out the ports of each `agy` process that the runner started. Reason: `agy` listens on two loopback ports after `session/new`, and `docs/protocol/listening-ports.md` already leaves out the ports of the app's own services.
- My call, 9 December 2026: the removed variables also hide `GOOGLE_APPLICATION_CREDENTIALS` and the other `GOOGLE_` and `GEMINI_` variables from the commands that `agy` runs, as the Claude adapter hides each `ANTHROPIC_` variable. Reason: `agy` reads such variables to choose its sign-in and its server. An org that needs one in an Antigravity turn sets it in the command or a file.
- My call, 8 December 2026: the runner starts its pinned `agy` by its full path. Reason: some images already have another `agy` on `PATH`.
- My call, 8 December 2026: the turn command of an Antigravity turn carries the member's sign-in files. The runner writes them into the member's Google profile folder before `agy` starts, with mode 0600. Reason: the Claude profile pair already follows this lifetime.
- My call, 8 December 2026: when `agy` exits, the runner sends the sign-in files back to the Worker when they changed, such as after a renewal. Then it removes the sign-in files when no other turn of that member runs there. The Worker keeps the newest copy. Reason: a renewed token must reach the next turn.
- My call, 8 December 2026: the runner treats the sign-in files as opaque bytes. It never parses them and never calls Google with them. Reason: only `agy` uses the sign-in.
- Before its first connection, the runner removes every sign-in file that a crash left in each Google profile folder under `~/.conductive/antigravity/`, as it does for the Claude profiles. It keeps the conversations.

### Installing `agy`

- My call: the SDK helper installs a pinned `agy` version on the first Antigravity start in a sandbox. It downloads Google's official archive from Google's address, checks the SHA-512 digest that the repository pins, and keeps it under `~/.conductive/agy/<version>-<build>/`. Google publishes only SHA-512. The archive address holds the version and the build number: `https://storage.googleapis.com/antigravity-public/antigravity-cli/<version>-<build>/linux-x64/cli_linux_x64.tar.gz`. Reason: most sandboxes never run Antigravity. A release part would add the archive to every download and every disk.
- The repository pins the version, the build number, and the SHA-512 beside the other agent pins. Milestone 3 tested 1.5.26, build 5842117080252416. A pin update follows the same check as an SDK update.
- A failed download or a wrong digest fails the turn with a cause. It changes nothing else.
- Risk: Google can refuse an old version. The pin then needs an update.
- `agy` 1.5.26 is a native program of 305 MiB, in an archive of 104 MiB. A start unpacks nothing and writes about 1 MiB. It uses about 220 MiB of memory. Download, check, unpack, and the sign-in address took 8.7 seconds on a running sandbox.

### Signing in

- **Sign-in computer:** a short-lived cloud computer that runs only `agy`'s sign-in, for Antigravity decision 8.
- My call, 8 December 2026: a sign-in computer starts from the app's software image, on the provider account of the org that the member uses at the moment: the open org, or the org of Get started. It starts with no env var, no token, and no repository, as a build sandbox does. Reason: the software image holds no org data and exists before the first build of the org ends. The isolation rules of build sandboxes already cover such a computer.
- My call, 8 December 2026: on an account without a software image, such as `e2b`, a sign-in computer starts from the base image of that account and installs the newest release, as a first build there does. Reason: `docs/protocol/software-image.md` keeps the software image only in the `boat` account, and the first-build rule already covers the other accounts.
- My call, 8 December 2026: the sign-in computer runs `conductive` in a sign-in mode. It connects to the Worker with a one-time sign-in token that reaches only the sign-in routes of that member. It runs `agy acp --login`, relays the address and the code, and sends the sign-in files to the Worker. Then the Worker deletes the computer. Reason: the runner already relays the address and the code for the workspace card.
- My call, 8 December 2026: a sign-in computer lives at most 15 minutes, the life of a ChatGPT device code. The Worker deletes it at the end of the sign-in, at Cancel, and at that limit. Reason: an unused computer costs money.
- Risk: each sign-in computer costs one start and one download of `agy`. The card shows that the start can take about a minute. Milestone 3 measures it.

- The member signs in once, as Antigravity decision 7 says. The sign-in runs `agy` in a cloud computer: the cloud computer of the workspace, or a sign-in computer, as Antigravity decision 8 says.
- When a member without a Google sign-in picks a Gemini model, the composer shows the notice for a missing login, with Sign in to Google, and Send stays off. In a workspace, the press opens the sign-in card on the cloud computer of the workspace. Account settings, Get started, and New workspace use a sign-in computer. After the first sign-in, no screen asks again.
- My call, 8 December 2026: the runner ends `agy acp --login` at the 15-minute limit, because `agy` itself waits for a code with no limit. `agy` also accepts the address of Google's result page in place of the code.
- My call, 8 December 2026: a sign-in in a workspace also ends after 15 minutes, or when the member picks another model. The card then shows the expired link with Try again. Reason: one limit for both places, the life of a ChatGPT device code. The mockups draw that state.
- My call, 8 December 2026: a turn that runs at Sign out keeps its sign-in files until it ends, and its write-back stores nothing. Reason: the generation number keeps the Sign out in force, and a removed Claude or Codex login also ends no running turn until its next model request.
- My call, 8 December 2026: when a person loses access to an org, the Worker stops each running Antigravity turn of that person in the org before the runner removes the sign-in files. Reason: the model gateway stops the turns of the other agents at their next request in that case, and Antigravity has no gateway route.
- My call, 8 December 2026: an Antigravity agent keeps `agy`'s own base instructions, as a Codex agent keeps Codex's. Reason: the app runs `agy` unmodified.
- My call, 8 December 2026: when ACP gives `agy` no system instructions, the agent instructions go at the start of its first message, as the existing rule says. Milestone 3 records whether ACP has them.
- My call, 8 December 2026: each sign-in has a generation number. Sign out ends the current generation. The Worker stores the sign-in files of a write-back only when they belong to the current generation. Reason: a turn that ends after a Sign out must not store the sign-in again.
- My call, 8 December 2026: a person with no org gets a sign-in computer on the provider account that the weighted choice of Create org picks. Reason: Get started and the Agents tab can offer Sign in to Google before the first org exists, and that choice already exists.
- My call, 8 December 2026: each new sign-in starts with sharing off, also after a Sign out. Reason: Antigravity decision 2 follows the Claude rule, and a new Claude login starts off.
- The runner starts `agy acp --login` in a new Google profile folder. It reads the Google sign-in address from its output and sends it to the Worker. The Worker sends it only to that member's browser.
- The member opens the address, signs in to Google, and pastes the code from Google's page into the card. The Worker sends the code to the runner, and the runner writes it to `agy`'s input.
- After the sign-in, the runner sends the sign-in files to the Worker, and removes the folder. The Worker stores them encrypted for that member, with the Google account email that `agy` reports.
- My call: the sign-in address, the code, and the sign-in files never go into the chat history, the event log, or a Worker log. Reason: each of them gives access to the Google account.
- The Agents tab of Account settings shows the Google sign-in with its email, and Sign out. Sign out removes the Worker's copy. The next Antigravity turn then shows the sign-in card.
- My call, 8 December 2026: the sign-in card offers a Sign in action. When the cloud computer does not run, that action starts it. A pick of a Gemini model alone starts nothing. Reason: the member chooses to spend the cloud time.
- My call, 8 December 2026: the Leave dialog shows the note of Antigravity decision 4 only to a person with a Google sign-in. Reason: other people need no note.
- My call, changed on 9 December 2026: the start command removes every sign-in file that a crash left, and each Google profile folder that the allowed list of Antigravity decision 4 does not name. It keeps the conversations of the folders on the list. A person who lost access to the org gets no turn, so no new files reach its sandboxes. Reason: decision 4 E still holds, and the lasting folders keep the conversations for `session/resume`.

### Logins in the Worker

- A Google sign-in has no org login. Reason: Google bans pooling.
- A Google sign-in is a personal login. It serves every org of the member, as decision 21 says for personal logins.
- My call: new D1 tables hold the encrypted Google sign-in of each member and its share setting. The `agent_logins` and `org_agent_logins` tables keep their check of two agents. Reason: a table rebuild with a new check risks the previous Worker on the new schema.
- The default login of a member for Antigravity is their own Google sign-in. The org login rules do not apply.
- The turn dispatch check of decision 174 accepts an Antigravity turn only on a runner whose `hello.loginKinds` lists the Google sign-in. An older runner gets no command, and the turn fails with a recovery cause.
- The turn credential of an Antigravity turn holds the sign-in files of the session's login. The model gateway gets no Antigravity route.

### Models and efforts

- The deployment model list gets Gemini models, such as Gemini 4 Neon, Gemini 4 Hydrogen, and Gemini 3.8 Flash. Milestone 3 records the model IDs and the thinking levels that `agy` offers.
- My call: each effort maps to the `agy` thinking level of the same strength. The model list offers only the efforts that `agy` offers for each model. Reason: this is the existing rule for Claude and Codex.
- A model that the Google account cannot use fails the turn with Google's cause.

### Scope limits

- Antigravity decision 10 lets automations, create calls, session calls, and watch wakes run Gemini models while the member's switch is on. The automation picker offers Gemini models.
- My call, 9 December 2026: the switch belongs to the Google sign-in of the member. A run, a call, or a wake runs on the sign-in of the member whose login the existing rules choose: the automation owner, or the sender of the calling turn.
- My call, 9 December 2026: while the switch is off, a call that names a Gemini model gets a refusal with a cause that names the switch. A call that names no model, by a member whose default is a Gemini model, takes the app's default model. An automation with a Gemini model saves, and its form shows a hint while the switch is off. Its run fails at the start with the same cause. A watch wake on a Gemini session fails with that cause. Reason: these follow the existing refusal for a login that cannot be used, and an automation keeps working after the member turns the switch on.
- My call, 9 December 2026: an owner with no Google sign-in gets the hint "To run Gemini models, sign in to Google in Agents." on an automation with a Gemini model. Its runs fail with "You aren't signed in to Google." and Sign in to Google. Reason: the switch shows only under a sign-in.
- My call, 9 December 2026: a run that fails on the switch or on a missing Google sign-in counts toward the three failed runs in a row that turn an automation off (decision 513 B). Reason: it is a failed check before the create, as other such failures are.
- My call, 9 December 2026: the hint and the failed run name the switch by its label. Only the owner gets the link to Agents, as with the "Connect Claude" action of a failed run.
- My call, 9 December 2026: the switch starts off also after a Sign out and a new sign-in. Reason: decision 2 starts the share setting off in the same way.
- Explain takes the saved default model of the person who presses it, as `docs/protocol/explain.md` says. With a Gemini model and no Google sign-in, the existing refusal for a missing login applies.
- My call, changed on 9 December 2026: when the default model of an automation owner or of the workspace owner of a `create_workspace` call is a Gemini model, the run or call names no model, and the switch of Antigravity decision 10 is off, it takes the app's default model. Reason: decision 10 D lets such turns run Gemini models only while the switch is on.
- My call: skills and the org rules file reach `agy` through its supported folders, `GEMINI.md` and `config/skills/` of the Google profile folder. `agy` also reads `AGENTS.md`, `GEMINI.md`, `.agents/rules/`, and `.agents/skills/` in each folder up to the repository root, and `~/.agents/skills`. It does not read `CLAUDE.md`. Reason: clause 6 permits skills and rules. The `/` list of a Gemini session holds the skills that `agy` loads, as `docs/protocol/skill-sources.md` says for each agent.
- Follow-up items: a Gemini API key through the model gateway, and a usage meter through `agy usage`.

## Milestone 1: Mockups

Tags: mockup

Depends on: none

The mockups show the new agent in every screen that names the agents, and the new sign-in flow.

- [x] Add the Antigravity agent to `docs/mockups/src/fixtures/agents.ts` and its mark to `AgentMark`.
- [x] Add Gemini models to the model picker and its favourites.
- [x] Add the sign-in card in the chat: waiting for the address, the address and the code field, a wrong code, and done.
- [x] Add a first message that waits behind the sign-in card.
- [x] Add the Antigravity section to the Agents tab of Account settings: the share setting with Google's warning, and the list of workspaces with a sign-in and their Sign out buttons.
- [x] Show that the org Agents tab offers no Antigravity org login.
- [x] Add the note of Antigravity decision 4 to the Leave dialog and the Antigravity section of the Agents tab: a copy can outlive the removal, and removing Antigravity's access in the Google account ends every copy.
- [x] Update the Get started steps for the third agent.
- [x] Run `npm run mockups:check`. Smoke-test the changed pages.
- [x] Update the design and the TODOs of this plan for each problem that the mockups show.

The mockup screenshots are in `.context/antigravity-agent/mockups/`.

## Milestone 1a: Mockups after the answers

Tags: mockup

Depends on: 1

- [x] Change Get started as Antigravity decision 5 says: Sign in to Google in the agent step, with the states of a sign-in computer: starting, the address and the code field, done, and failed or timed out.
- [x] Add Sign in to Google to the Antigravity section of the Agents tab, with the same states.
- [x] Change New workspace as Antigravity decision 6 says: the notice for a missing Google sign-in, with Sign in to Google, and Send off.
- [x] Remove the waiting first message from the mockups of the sign-in card. Keep the card of a workspace.
- [x] Change the Antigravity section of the Agents tab for one sign-in: the Google account email, Sign out, the share setting, and the note of Antigravity decision 4. Remove the list of workspaces.
- [x] Show that a second workspace runs a Gemini model with no sign-in card.
- [x] Show the `/` skill list and the skill tab of a session with a Gemini model.
- [x] Show the sign-in card on a cloud computer that does not run, with the Sign in action that starts it.
- [x] Run `npm run mockups:check`. Smoke-test the changed pages.
- [x] Update the design and the TODOs of this plan for each problem that the mockups show.

The mockup screenshots are in `.context/antigravity-agent/mockups-1a/`.

## Milestone 1b: Mockups for Antigravity decision 10

Tags: mockup

Depends on: 1a

- [x] Add the switch "Let turns that no person typed use your Google sign-in" to the Antigravity section of the Agents tab, off by default, under the share setting.
- [x] Offer the Gemini models in the automation picker. Show the hint on an automation with a Gemini model while the switch is off, and a failed run with the cause that names the switch.
- [x] Remove the mockup text that says that automations cannot use Gemini models.
- [x] Show an automation with a Gemini model whose owner has no Google sign-in: the hint and the failed run with Sign in to Google.
- [x] Run `npm run mockups:check`. Smoke-test the changed pages.
- [x] Update the design and the TODOs of this plan for each problem that the mockups show.

## Milestone 2: Documentation and protocol

Depends on: 1a

The docs state the requirements and the decisions of Antigravity decisions 1 to 4 before the code.

- [x] Write `docs/protocol/antigravity-sign-in.md`: Google's rules, the sign-in, the Google profile folder, sign-out, removal, and the accepted risks. Give it a status line.
- [x] Update `docs/protocol/agents-and-sessions.md`: the third agent and the naming rule of Antigravity decision 3.
- [x] Update the other docs that name two agents: `automations.md`, `workspace-calls.md`, `create-call-lists.md`, `new-workspace-notices.md`, `org-skills.md`, `org-skills-trust.md`, `skill-sources.md`, `agent-instructions*.md`, `session-instructions.md`, `version-pins.md`, and `docs/mockups/README.md`.
- [x] Update `docs/protocol/explain.md`, `docs/protocol/get-started.md`, `docs/protocol/messages-and-attachments.md`, and `docs/protocol/create-a-workspace.md` as Antigravity decisions 5, 6, and 8 say.
- [x] Add the sign-in computer to `docs/protocol/isolation.md` and `docs/protocol/workspaces-and-sandboxes.md`.
- [x] Update `docs/protocol/isolation.md` and `docs/protocol/model-gateway.md`: the exception to decision 120 for the Google sign-in only, and the Worker's copy of Antigravity decision 7.
- [x] Update `docs/protocol/tokens-and-secrets.md`, `docs/protocol/share-setting.md`, and `docs/protocol/org-logins.md`.
- [x] Update `docs/protocol/agent-runner.md`, `docs/protocol/sandbox-software.md`, and `docs/architecture.md`.
- [x] Update `runner/README.md`, `runner/agent-logins.md`, `runner/sdk-helper/README.md`, and `crates/cnd-runner/README.md`.
- [x] Read the Terms and Privacy pages in full. Update each sentence that says that no login enters a cloud computer, and each list of model providers. Set the effective date of the Terms.
- [x] Update `docs/protocol/org-skills-rules-file.md`, `docs/protocol/skill-tabs.md`, `docs/protocol/base-prompts.md`, and the trust entry of `docs/architecture/protocol-docs*.md` for the third agent.
- [x] Update the home page text in `src/marketing/features.ts`, which says "Agents powered by Claude and Codex".
- [x] Read each public guide in `src/marketing/docs/` in full. Update each sentence that restates the agents or the logins.
- [x] Check each relative link of the changed Markdown files.

## Milestone 2a: Documentation for Antigravity decisions 9 and 10 and the facts of Milestone 3

Depends on: 1b

- [x] Update `docs/protocol/antigravity-sign-in.md`, `docs/protocol/isolation.md`, and `docs/protocol/automation-risks.md` for the Cloud reach of Antigravity decision 9, also of the Worker's copy, and the lasting access that a copy can add.
- [x] Update `docs/protocol/antigravity-sign-in.md`, `docs/protocol/automations.md`, `docs/protocol/workspace-calls.md`, `docs/protocol/create-call-lists.md`, `docs/protocol/session-calls.md`, and `docs/protocol/session-watches.md` for the switch of Antigravity decision 10.
- [x] Update `docs/protocol/antigravity-turns.md` and `docs/protocol/sandbox-software.md` for the facts of Milestone 3: the pin fields, the size, the lasting profile folder, the files in `~/.config/antigravity/`, the removed variables, file storage of the token, the full path, the ports, the 15-minute end of the sign-in, and the system prompt field.
- [x] Update `docs/mockups/src/fixtures/googleSignIns.ts` to the address path `/o/oauth2/auth`.
- [x] Read the Terms and Privacy pages and each public guide in full. Update each sentence that restates these facts: the Cloud reach, the switch, and automations with Gemini models. Set the effective dates to the date of the change.
- [x] Check each relative link of the changed Markdown files.

## Milestone 3: Check `agy` in a sandbox

Depends on: 2

This milestone checks the risks of the design before the code. Its evidence goes to `.context/antigravity-agent/agy-check.md`.

- [ ] Check Antigravity decision 7 first. Sign in in one sandbox. Copy the sign-in files to a second sandbox, and run a prompt in each. Run prompts in both over at least two token renewals. Record whether a renewal changes the refresh token, and whether the older copy then fails. When the copy fails, stop the work and report to Cal.
- [ ] Measure the time from the start of a sandbox from the software image to the Google sign-in address, with the download of `agy`.
- [x] Install the latest `agy` in a sandbox from Google's address. Record the version, the archive size, the digest, and the disk use of one start.
- [x] Run `agy acp`, send `initialize`, and record the capabilities and the sign-in methods.
- [ ] Sign in with `agy acp --login` and a test Google account with Google AI Pro. Record the output lines and the files of the Google profile folder.
- [ ] Find every file that holds the Google sign-in, also outside the Google profile folder, such as `~/.gemini/antigravity-cli/` and the `--app-data-dir` folder. Make `agy` keep all of them in the Google profile folder.
- [x] Read the live Antigravity terms and FAQ. Record any limit on prompts that no person typed. Decide then whether session calls, such as `create_session` and `send_message`, and watch wakes may run a Gemini model. Until then, the docs give them the existing rules.
- [x] Record the skill folders and the rules files that `agy` loads.
- [ ] Record Google's consent page at the sign-in: the scopes it names, and whether it offers a box for each scope. Record whether `agy` works when the member leaves the Cloud scope out, and what `ANTIGRAVITY_CREDENTIAL_SCOPE` does.
- [ ] Paste a wrong code into `agy acp --login`. Record whether it accepts a second code, and how long the sign-in address lasts. Update the wrong-code state of the sign-in card to match.
- [ ] Find the Google Account page that removes Antigravity's access. Link it from the note of Antigravity decision 4.
- [ ] Run one prompt through ACP. Record the `session/update` kinds, the models, and the thinking levels.
- [ ] Update the design of this plan for each difference. The facts without a sign-in are in the design. Antigravity decisions 9 and 10 come from them.

## Milestone 4: Runner messages

Depends on: 3

- [ ] Add `Antigravity` to `Agent` in `crates/cnd-runner-interface/src/agents.rs`. Older Mac apps and older runners must keep working with an agent value that they do not know.
- [ ] Add the error codes of a run or a call that fails on the switch of Antigravity decision 10 or on a missing Google sign-in.
- [ ] Add the Google sign-in to `RunnerLoginKind` and an Antigravity variant without a token to `RunnerTurnCredential`.
- [ ] Add the sign-in commands and events: start, address, code, result, and sign-out. Add their capability to `hello`.
- [ ] Add an `antigravity` field to the skill lists, as an optional field for older readers.
- [ ] Add `antigravity` to the agent enums of `crates/cnd-tools/src/mcp-tools.json` and its readers.
- [ ] Run the type export and commit the generated files.
- [ ] Run the Rust checks.

## Milestone 4a: Mockup fixtures

Tags: mockup

Depends on: 4

The mockup fixtures keep two lists: `agents` with Claude and Codex, and `modelAgents` with all three. The app's test fixtures in `src/test-support/fixtures/` read `agents`. The generated `Agent` type gains `antigravity` in Milestone 4.

- [ ] Merge `modelAgents` and `ModelChoice` into `agents` and `AgentChoice` in `docs/mockups/src/fixtures/agents.ts`. Update `src/test-support/fixtures/` to match.
- [ ] Run `npm run mockups:check` and `npm run typecheck`.

## Milestone 5: The runner and the SDK helper

Depends on: 4

- [ ] Add the `agy` install with the pinned version and digest.
- [ ] Add the Antigravity provider with ACP, the events, the model change, the interrupt, the steer, and the resume.
- [ ] Add the Google profile folders, the agent environment, the sign-in, and the sign-out.
- [ ] Add the sign-in mode of `conductive` for a sign-in computer.
- [ ] Write the sign-in files of the turn credential before `agy` starts. Send changed files back to the Worker when `agy` exits. Remove the folder at each end of a turn, and every leftover folder at the first connection.
- [ ] Add `antigravity` to the request readers and the provider table of the SDK helper.
- [ ] Add the Google sign-in to `hello.loginKinds` in `crates/cnd-runner/src/link/connection.rs`.
- [ ] Remove each Google profile folder that the allowed list of Antigravity decision 4 does not name: at the runner hello and at each connection check. Keep every folder when the read fails.
- [ ] Add tests with a fake ACP agent program for each part.
- [ ] Run the runner tests and the Rust checks.

## Milestone 6: The Worker

Depends on: 4

- [ ] Add the migrations for the encrypted Google sign-in of each member and its share setting. Keep the previous Worker working.
- [ ] Store the sign-in files that a runner sends after a sign-in or a renewal. Keep the newest copy. Put them in the credential of each Antigravity turn.
- [ ] Add the sign-in routes: start, code, status, and sign-out. Sign out removes the Worker's copy.
- [ ] Add the sign-in computer: its start from the software image, its one-time sign-in token, its routes, and its deletion at the end, at Cancel, and after 15 minutes. Send the address and the code only between that member's browser and the runner.
- [ ] Add Antigravity to the turn dispatch, the login check, the default login, and the share setting.
- [ ] Add the Gemini models to the deployment model list.
- [ ] Add the switch of Antigravity decision 10: its stored value, its route, and its check in automation runs, `create_workspace`, `create_session`, `send_message`, and watch wakes. Add the refusal with its cause, and the default fallback while it is off.
- [ ] Add the allowed list of Antigravity decision 4: the members of the org who are not suspended. Give it to the runner at its hello and at each connection check.
- [ ] Make the start command in `worker/lifecycle/image-software.ts` remove each Google profile folder that the allowed list does not name, before the org's startup script runs.
- [ ] Add the generation number of each sign-in. Store a write-back only for the current generation.
- [ ] Give the Leave dialog and the Agents tab a read of whether the person has a Google sign-in.
- [ ] Count a Google sign-in as a login that completes the agent step of Get started, in `worker/app-api/get-started-data.ts`.
- [ ] Pick the provider account of a sign-in computer for a person with no org with the weighted choice of Create org.
- [ ] Add tests for each route and each refusal.

## Milestone 7: The app

Tags: ui

Depends on: 1, 6

- [ ] Add the Antigravity agent mark and the Gemini models to the model picker.
- [ ] Add the new agent to each agent name list and to the two-way label in `src/shared/secret-request-markdown.ts`, as Antigravity decision 3 says. Include the Worker labels in `worker/chat/session-login.ts` and `worker/automations/run-starter.ts`, `src/chat/components/AgentMark.tsx` with the AG mark, the late-answer line in `src/ui/components/chat/secretRunCopy.ts`, `src/ui/screens/getStartedCopy.ts`, and `src/ui/components/files/skillTabCopy.ts`.
- [ ] Add the notice for a missing Google sign-in and the sign-in card, with its 15-minute end in a workspace.
- [ ] Count a Google sign-in in the agent step of Get started, in `src/app/setup-steps.ts`.
- [ ] Add the Antigravity section of the Agents tab, with the note of Antigravity decision 4.
- [ ] Add the switch of Antigravity decision 10 to the Antigravity section, and the Gemini models with the hint to the automation picker.
- [ ] Add the note of Antigravity decision 4 to the Leave dialog.
- [ ] Update Get started, the Agents tab, and New workspace with Sign in to Google and its states.
- [ ] Check each screen in a browser against the mockups. Save the screenshots in `.context/antigravity-agent/`.

## Milestone 8: Verification, commit, review, and pull request

Depends on: every other milestone

- [ ] Run an Antigravity turn end to end in a local workspace, with a test Google account: sign in, run, resume, steer, stop, and sign out.
- [ ] Run the targeted tests, the complete gate, and the Rust checks.
- [ ] Commit with Conventional Commits and push the branch.
- [ ] Review the complete local diff against `origin/main` with the `implementation-review` skill after the push. Report the findings, then apply the fix rule: fix the `fix now` findings, record follow-up items under `plans/follow-ups/` for the rest, re-review once, and report.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the plan".
- [ ] Before the pull request, set the effective dates of the Terms and the Privacy page to the date of the last change of their text. Add Google's Antigravity terms and Google's privacy notice to the sources in `src/marketing/legal-pages.md`. Link Google's account page for Antigravity access from the guides and the app notes, as Milestone 3 finds it.
- [ ] Open the pull request. Its description gives the decisions and the design calls of this plan with their dates, a permalink to this plan, and the follow-up items that the change adds.

## Post-merge follow-up (non-blocking)

- [ ] Run an Antigravity turn on the production deployment with a test Google account.
