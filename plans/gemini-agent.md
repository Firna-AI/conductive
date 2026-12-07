# Gemini agent through Google's Antigravity program

Status: Active. On branch `calummoore/adding-neon-support-bl4z`, no pull request yet. Gemini decisions 1 and 2 are approved. Gemini decisions 3 and 4 are open. The pull request that completes the work deletes this plan, as the `plans` skill says.

Members want to use Google's Gemini 4 Neon model with their Google AI Pro or Ultra subscription. Google allows a subscription only inside its own unmodified Antigravity program, `agy`. This change adds `agy` as a third agent beside Claude and Codex. The runner starts `agy` in the sandbox and talks to it through ACP, as T3 Code does. The member signs in to Google in each workspace. The Google sign-in stays in `agy`'s own files in that sandbox, and never reaches the Worker or the model gateway.

The change does not cover a Gemini API key, an org login for Gemini, Gemini in automations, or a usage meter. Each of these is a follow-up item, as the design below says.

The research notes are in `.context/neon/research.md`. The source was the [Neon session](https://app.conductive.build/orgs/X6K5FFR3yoqyD5D1WfZdCk4GCk8QNz65J_GzQ5WkiOM/workspaces/9By88upGt5Rky0mss5Ytc0BmhNFAo11ixOQPJfYWzJc). Evidence belongs in `.context/gemini-agent/`.

Contract owners:

- [Agents and sessions](../docs/protocol/agents-and-sessions.md).
- [Isolation](../docs/protocol/isolation.md) and [Model gateway](../docs/protocol/model-gateway.md).
- [Tokens and secrets](../docs/protocol/tokens-and-secrets.md), [The share setting](../docs/protocol/share-setting.md), and [Org logins](../docs/protocol/org-logins.md).
- [Agent runner](../docs/protocol/agent-runner.md) and [Sandbox software](../docs/protocol/sandbox-software.md).
- A new protocol doc, `docs/protocol/gemini-sign-in.md`.
- The [runner README](../runner/README.md), [Agent logins](../runner/agent-logins.md), the [SDK helper README](../runner/sdk-helper/README.md), and the [Rust runner README](../crates/cnd-runner/README.md).
- The legal pages, `src/marketing/terms.ts` and `src/marketing/privacy.ts`, and the public guides in `src/marketing/docs/`.
- The [mockups README](../docs/mockups/README.md).

## Terms

- **`agy`:** Google's Antigravity command-line program. It runs the Gemini models with the member's own Google sign-in.
- **ACP:** Agent Client Protocol. A client sends prompts to an agent program and reads its events as JSON-RPC over stdin and stdout.
- **Google sign-in:** the Antigravity login that `agy` keeps after the member signs in with a Google account.
- **Google profile folder:** the folder of one member in one sandbox where `agy` keeps that member's Google sign-in and its conversations.
- **Sign-in card:** the chat card that asks a member to sign in to Google in a workspace before a Gemini turn can run.

## Google's rules

Clause 6 of the Antigravity Additional Terms changed on 1 December 2026. It bans three uses:

- Antigravity credentials, such as OAuth tokens, used directly in third-party software outside the official runtime.
- A modified or bypassed runtime, or the harness used as a raw model proxy for another agent loop.
- Entitlements shared, pooled, or resold across users.

It permits the unmodified harness through its supported interfaces, such as ACP, `agy -p`, MCP servers, skills, rules, and hooks. A violation suspends Antigravity access, with an appeal, and does not touch the Google account. Google staff added that a tool must not use Google's internal APIs. Usage reads go through `agy usage` or `agy -p "/usage"`.

Every milestone keeps to these rules. The code never reads, copies, or sends the Google sign-in. It runs only Google's unmodified program.

Risk: on 12 November 2026, before the new clause, a Google forum answer refused a hosted `agy acp` in a private multi-agent web app on a consumer sign-in. It allowed `agy acp` when one person types each prompt. The new clause permits calls from another harness and headless mode, so it replaces that answer. Google's FAQ still had the older wording on 1 December 2026. Milestone 3 reads the live terms and FAQ, and records any limit on prompts that no person typed, such as session calls and watch wakes.

## Decisions

### Gemini decision 1: `agy` in the sandbox with the member's sign-in

Cal chose option C on 7 December 2026, with the words "1 = C". The root question was how a member runs Gemini 4 Neon in a workspace, within Google's terms, with their login safe.

- Chosen, C: run `agy` in the sandbox through ACP, unmodified, with the member's Google sign-in, as T3 Code does. This makes an exception to decision 120 for the Google sign-in only. Decision 120 says that no agent login enters a sandbox.
- Rejected, A: an own endpoint login with `gemini-4-neon` through an API service. It uses no subscription.
- Rejected, B: `agy` with a Gemini API key through the model gateway. It uses no subscription. It stays a follow-up item.
- Rejected, D: B first, then C. Cal chose the subscription route directly.
- Rejected, E: `agy` with the sign-in in a container on our servers. `agy` probably runs its tools itself, and our servers would keep members' Google sign-ins.
- Rejected, F: an "ask Neon" helper tool on our servers. Neon would not be a model in the picker, and our servers would keep the sign-ins.
- Left out: the gateway adds the Google sign-in to requests, and the gateway calls `agy` for each model request. Clause 6 bans both.
- Accepted risks: any process in the sandbox can read the Google sign-in. So can any org member with a terminal. A copied sign-in works outside Conductive.

### Gemini decision 2: the share setting of a Google sign-in

Cal chose option A on 7 December 2026, with the words "2 = A". The root question was whether other members' messages can run on one member's Google sign-in.

- Chosen, A: follow the Claude rule. Sharing is off by default, and the owner can turn it on. The app warns that Google's terms forbid sharing.
- Rejected, B: never share a Google sign-in, with no share setting. Cal kept the owner's choice of decision 116.
- Left out: shared by default. It breaks Google's terms for every session that another member joins.

### Gemini decision 3: the name of the new agent in the product

- **Severity:** Medium. **Effort:** Small.
- **Source:** Design.
- **Category:** UX wording.
- **Location:** `docs/protocol/agents-and-sessions.md:112`
- **Background:** The product text calls the agents "agents powered by Claude and Codex". The model picker names the model and the effort, such as "Opus 5.5 Max", without the agent name. Each agent has a small mark of its own, with no brand logo. The Agents tab of Account settings and the public guides name each agent.
- **Problem:** The third agent needs a name in the product text, and the naming rule names only two agents.
- **Impact if no action:** The docs, the guides, and the screens name the new agent in different ways.
- **Root question:** Which names do members see for the third agent, so that the picker, the sign-in card, Google's sign-in page, and the legal pages agree?
- **Options:**
  - **A.** "Gemini", the name of the model family. The text becomes "agents powered by Claude, Codex, and Gemini". Members know the name. The name does not say that Google's Antigravity program runs it. Risk: a Google co-branding guide for partners says not to write "powered by Gemini". Effort: Small.
  - **B.** "Antigravity", the name of Google's program, as T3 Code does. It matches Google's terms and the sign-in pages. Fewer members know the name. Effort: Small.
  - **C.** "Google", the name of the company. It matches the "Sign in with Google" button. It is the only agent named after a company. Effort: Small.
  - **D.** "Gemini" on the agent mark, the Agents tab rows, Get started, and the guides. The sign-in card, the login column of the Agents tab, and the legal pages say that Google's Antigravity program runs it. One agent then has two names. It keeps the "powered by Gemini" risk of A. Effort: Small.
  - **E.** B, plus one shared list of agent names in `src/shared/` that every screen reads. It replaces the name lists in `src/shell/account/labels.ts`, `src/chat/components/AgentMark.tsx`, `src/shell/new-workspace/notices.tsx`, and `src/app/dev/run-routes.ts`. It also replaces the two-way label in `src/shared/secret-request-markdown.ts`, which names every agent other than Claude "Codex". The naming rule then says that a later agent takes the name that its vendor allows for its program. Effort: Small.
- **Left out:**
  - A made-up name or the name of one model, such as "Neon": the agent runs several Gemini models.
  - "GPT" in place of "Codex", so that each agent takes the name of its model family: it breaks the naming rule for Codex, which stays.
- **Wider fix:** E. The shared name list also works with A or D.
- **Previous examples:** The naming rule of decision 19 and the "Names in the product" section. Codex is the name of OpenAI's program, and the picker shows its models as GPT models in `wrangler.jsonc`.
- **Recommendation:** E. The options check changed the recommendation from A. The existing agents take the name of the program, the picker shows the model family, and the Agents tab names the plan. "Antigravity" follows that pattern and matches Google's pages. Choose D if members' knowledge of the name matters more, and Google allows "powered by Gemini".
- **Action:** ask the user, because the recommended option changes the naming requirement of the product, and no recorded decision covers it.

### Gemini decision 4: a member's Google sign-ins after they leave the org

- **Severity:** Medium. **Effort:** Medium.
- **Source:** Design.
- **Category:** Security.
- **Location:** `docs/protocol/isolation.md:227`
- **Background:** A member's Google sign-in stays in a Google profile folder in each workspace sandbox where the member signed in. A sandbox belongs to one org. Today a message of a sender who left the org never reaches the agent. The Worker keeps every other login, so a member who leaves takes no login out of the org's sandboxes.
- **Problem:** When a member leaves the org or the org removes them, their Google sign-ins stay on the disks of the org's sandboxes. No requirement says what happens to them.
- **Impact if no action:** Org members with a terminal can still read the former member's Google sign-in. Google could suspend that person's Antigravity access for use that they did not make.
- **Root question:** How does a person's Google sign-in stop being usable from an org's sandboxes once that person may no longer use the org, for any reason?
- **Options:**
  - **A.** Keep the files. The workspace refuses Gemini turns of that member, as it refuses other messages now. The person can sign out of each workspace before they leave. An admin's removal gives no time for that. Effort: Small.
  - **B.** The Worker tells each connected runner of the org to remove that member's Google profile folders. A runner that is not connected removes them at its next connection. The Worker keeps the list of workspaces that hold a sign-in, with no secret. Effort: Medium.
  - **C.** B, and also when the member is suspended or their account is deleted. Effort: Medium.
  - **D.** Remove by state. A Google profile folder stays only while its owner passes the existing login access rule: a member of the org who is not suspended. The Worker tells each sandbox which folders may stay. The start command removes every other folder before the org's startup script runs. The runner does the same at its hello and at its regular connection check. When the read fails, every folder stays. Cost: one more D1 read at each start and check. A wrong member list removes sign-ins, and those members sign in again. Effort: Medium.
  - **E.** D, plus the app tells the person how to end copies. The Leave dialog and the Agents tab say that a copy can outlive the removal. They say that removing Antigravity's access in the Google account ends every copy. Effort: Medium.
- **Left out:**
  - A Google sign-in that ends with each turn: turns that no person starts could not run, such as session calls and watch wakes.
  - A sign-in kept only in memory: it stays in a running sandbox after the leave, and each stop forces a new sign-in.
  - An admin removes the sign-ins by hand: D does the same work, and nobody can forget it.
  - The person signs out from Account settings after the leave: D does the same work, and that request would reach an org that the person left.
- **Wider fix:** D, which E includes. C must know each cause of a lost access, and the app has no event for some of them. D still works when a new cause appears.
- **Previous examples:** A suspension revokes the workspace tokens of the suspended user, as `docs/protocol/operator-actions.md` says.
- **Recommendation:** E. The options check changed the recommendation from C. It removes each folder whose owner can no longer use the org, for any cause, before an org script can read it. It also gives the person the only way to end copies that were made before.
- **Action:** ask the user, because the recommended option adds behaviour at the boundary of org membership that no requirement covers.

## Design

Each line marked "My call" is a design call that I made on 7 December 2026, with its reason.

### The runner and `agy`

- The SDK helper gets a new provider, `providers/gemini-*.ts`. It starts `agy acp` with the member's Google profile folder, and it speaks ACP over the existing JSON-RPC client in `providers/rpc.ts`. It implements the existing `ProviderProcess` interface: send, model change, interrupt, stop, and close.
- The ACP messages are `initialize`, `authenticate`, `session/new`, `session/resume`, `session/prompt`, `session/cancel`, `session/set_model`, and `session/set_config_option`. The provider maps `session/update` to the existing provider events.
- My call: the client offers no ACP terminal and no file writes, as T3 Code does. Reason: `agy` then runs its own commands and diff edits in the sandbox, which is where our agents work.
- My call: the provider answers each ACP permission request with allow. Reason: Claude and Codex already run with full access and no approval prompt.
- My call: the provider passes the workspace tools MCP server, `conductive mcp`, in `session/new`. Reason: every agent needs the workspace tools.
- My call: a message sent while a turn runs goes to `agy` as a new `session/prompt`, which `agy` reads as a steer. Reason: a cancel and restart kills its subagents, as T3 Code found.
- The runner saves the ACP session ID as the conversation ID of the session, and uses `session/resume` for later turns.
- My call: one Google profile folder for each member in each sandbox, at `~/.conductive/gemini/<SHA-256 of the member ID>/`, with mode 0700. `agy` gets it through `--gemini-dir` and `GEMINI_HOME`. Reason: each member's sessions in a workspace share one sign-in, and two members never share a folder.
- My call: the agent environment removes `GEMINI_API_KEY`, `GOOGLE_*`, and `GEMINI_HOME` that the runner inherited. It sets `AGY_CLI_DISABLE_AUTO_UPDATE=true` and `AGY_ACP_FORCE_FILE_STORAGE=1`. Reason: the sandbox has no keyring, and the pinned program must not update itself.
- My call: the runner never reads or copies a file of the Google profile folder. It removes a folder only on sign-out or as Gemini decision 4 says. Reason: Google bans use of the sign-in outside its program.

### Installing `agy`

- My call: the SDK helper installs a pinned `agy` version on the first Gemini start in a sandbox. It downloads Google's official archive from Google's address, checks the SHA-256 or SHA-512 digest that the repository pins, and keeps it under `~/.conductive/agy/<version>/`. Reason: most sandboxes never run Gemini. A release part would add the archive to every download and every disk.
- The repository pins the version and the digest beside the other agent pins. A pin update follows the same check as an SDK update.
- A failed download or a wrong digest fails the turn with a cause. It changes nothing else.
- Risk: Google can refuse an old version. The pin then needs an update.
- Risk: `agy` is a one-file bundle that unpacks about 1 GB at each start. Milestone 3 measures this against the disk line before the rest of the work.

### Signing in

- The member signs in from a sign-in card in the session. The card shows when the member picks a Gemini model in a workspace where they have no Google sign-in.
- The runner starts `agy acp --login` in the member's Google profile folder. It reads the Google sign-in address from its output and sends it to the Worker. The Worker sends it only to that member's browser.
- The member opens the address, signs in to Google, and pastes the code from Google's page into the card. The Worker sends the code to the runner, and the runner writes it to `agy`'s input.
- My call: the sign-in address and the code never go into the chat history, the event log, or a Worker log. Reason: the code gives a one-time sign-in.
- The Worker stores a record for each member and workspace with a Google sign-in: its state, its time, and no secret. The composer, the default login, and the Agents tab read it.
- The member signs out of one workspace from the Agents tab of Account settings. The runner then sends `logout` over ACP and removes the Google profile folder.
- A first message with a Gemini model, in a new workspace or a workspace without a sign-in, waits in its session behind the sign-in card. It runs after the sign-in ends.

### Logins in the Worker

- A Google sign-in has no org login. Reason: Google bans pooling.
- My call: new D1 tables hold the Google sign-in records and the share setting of each member's Gemini agent. The `agent_logins` and `org_agent_logins` tables keep their check of two agents. Reason: a table rebuild with a new check risks the previous Worker on the new schema.
- The default login of a member for Gemini is their own Google sign-in in that workspace. The org login rules do not apply.
- The turn dispatch check of decision 174 accepts a Gemini turn only on a runner whose `hello.loginKinds` lists the Gemini sign-in. An older runner gets no command, and the turn fails with a recovery cause.
- The turn credential of a Gemini turn holds no token. It names the Google profile folder of the session's login. The model gateway gets no Gemini route.

### Models and efforts

- The deployment model list gets Gemini models, such as Gemini 4 Neon, Gemini 4 Hydrogen, and Gemini 3.8 Flash. Milestone 3 records the model IDs and the thinking levels that `agy` offers.
- My call: each effort maps to the `agy` thinking level of the same strength. The model list offers only the efforts that `agy` offers for each model. Reason: this is the existing rule for Claude and Codex.
- A model that the Google account cannot use fails the turn with Google's cause.

### Scope limits

- My call: automations and the `create_workspace` tool cannot choose a Gemini model in this change. Reason: a new workspace has no Google sign-in, and no person is there to sign in. A follow-up item covers them.
- My call: Explain sessions use the agent of their parent session, also Gemini. Reason: the parent's sandbox already holds the member's sign-in.
- My call: skills and the org rules file reach `agy` through its supported folders, `GEMINI.md` and the skills folder of the Google profile folder. Reason: clause 6 permits skills and rules.
- Follow-up items: a Gemini API key through the model gateway, a usage meter through `agy usage`, and Gemini in automations.

## Milestone 1: Mockups

Tags: mockup

Depends on: none

The mockups show the new agent in every screen that names the agents, and the new sign-in flow.

- [ ] Add the Gemini agent to `docs/mockups/src/fixtures/agents.ts` and its mark to `AgentMark`.
- [ ] Add Gemini models to the model picker and its favourites.
- [ ] Add the sign-in card in the chat: waiting for the address, the address and the code field, a wrong code, and done.
- [ ] Add a first message that waits behind the sign-in card.
- [ ] Add the Gemini section to the Agents tab of Account settings: the share setting with Google's warning, and the list of workspaces with a sign-in and their Sign out buttons.
- [ ] Show that the org Agents tab offers no Gemini org login.
- [ ] Update the Get started steps for the third agent.
- [ ] Run `npm run mockups:check`. Smoke-test the changed pages.
- [ ] Update the design and the TODOs of this plan for each problem that the mockups show.

## Milestone 2: Documentation and protocol

Depends on: 1

The docs state the requirements and the decisions of Gemini decisions 1 to 4 before the code.

- [ ] Write `docs/protocol/gemini-sign-in.md`: Google's rules, the sign-in, the Google profile folder, sign-out, removal, and the accepted risks. Give it a status line.
- [ ] Update `docs/protocol/agents-and-sessions.md`: the third agent and the naming rule of Gemini decision 3.
- [ ] Update `docs/protocol/isolation.md` and `docs/protocol/model-gateway.md`: the exception to decision 120 for the Google sign-in only.
- [ ] Update `docs/protocol/tokens-and-secrets.md`, `docs/protocol/share-setting.md`, and `docs/protocol/org-logins.md`.
- [ ] Update `docs/protocol/agent-runner.md`, `docs/protocol/sandbox-software.md`, and `docs/architecture.md`.
- [ ] Update `runner/README.md`, `runner/agent-logins.md`, `runner/sdk-helper/README.md`, and `crates/cnd-runner/README.md`.
- [ ] Read the Terms and Privacy pages in full. Update each sentence that says that no login enters a cloud computer, and each list of model providers. Set the effective date of the Terms.
- [ ] Read each public guide in `src/marketing/docs/` in full. Update each sentence that restates the agents or the logins.
- [ ] Check each relative link of the changed Markdown files.

## Milestone 3: Check `agy` in a sandbox

Depends on: 2

This milestone checks the risks of the design before the code. Its evidence goes to `.context/gemini-agent/agy-check.md`.

- [ ] Install the latest `agy` in a sandbox from Google's address. Record the version, the archive size, the digest, and the disk use of one start.
- [ ] Run `agy acp`, send `initialize`, and record the capabilities and the sign-in methods.
- [ ] Sign in with `agy acp --login` and a test Google account with Google AI Pro. Record the output lines and the files of the Google profile folder.
- [ ] Find every file that holds the Google sign-in, also outside the Google profile folder, such as `~/.gemini/antigravity-cli/` and the `--app-data-dir` folder. Make `agy` keep all of them in the Google profile folder.
- [ ] Read the live Antigravity terms and FAQ. Record any limit on prompts that no person typed.
- [ ] Run one prompt through ACP. Record the `session/update` kinds, the models, and the thinking levels.
- [ ] Update the design of this plan for each difference.

## Milestone 4: Runner messages

Depends on: 3

- [ ] Add `Gemini` to `Agent` in `crates/cnd-runner-interface/src/agents.rs`.
- [ ] Add the Gemini sign-in to `RunnerLoginKind` and a Gemini variant without a token to `RunnerTurnCredential`.
- [ ] Add the sign-in commands and events: start, address, code, result, and sign-out. Add their capability to `hello`.
- [ ] Add a `gemini` field to the skill lists, as an optional field for older readers.
- [ ] Add `gemini` to the agent enums of `crates/cnd-tools/src/mcp-tools.json` and its readers.
- [ ] Run the type export and commit the generated files.
- [ ] Run the Rust checks.

## Milestone 5: The runner and the SDK helper

Depends on: 4

- [ ] Add the `agy` install with the pinned version and digest.
- [ ] Add the Gemini provider with ACP, the events, the model change, the interrupt, the steer, and the resume.
- [ ] Add the Google profile folders, the agent environment, the sign-in, and the sign-out.
- [ ] Add `gemini` to the request readers and the provider table of the SDK helper.
- [ ] Add the Gemini sign-in to `hello.loginKinds` in `crates/cnd-runner/src/link/connection.rs`.
- [ ] Remove the Google profile folders as Gemini decision 4 says.
- [ ] Add tests with a fake ACP agent program for each part.
- [ ] Run the runner tests and the Rust checks.

## Milestone 6: The Worker

Depends on: 4

- [ ] Add the migrations for the Google sign-in records and the Gemini share setting. Keep the previous Worker working.
- [ ] Add the sign-in routes: start, code, status, and sign-out. Send the address and the code only between that member's browser and the runner.
- [ ] Add Gemini to the turn dispatch, the login check, the default login, and the share setting.
- [ ] Add the Gemini models to the deployment model list.
- [ ] Refuse a Gemini model in automations and in `create_workspace`.
- [ ] Add the removal of Gemini decision 4.
- [ ] Add tests for each route and each refusal.

## Milestone 7: The app

Tags: ui

Depends on: 1, 6

- [ ] Add the Gemini agent mark and the Gemini models to the model picker.
- [ ] Add the new agent to each agent name list and to the two-way label in `src/shared/secret-request-markdown.ts`, as Gemini decision 3 says.
- [ ] Add the sign-in card and the waiting first message.
- [ ] Add the Gemini section of the Agents tab.
- [ ] Update Get started.
- [ ] Check each screen in a browser against the mockups. Save the screenshots in `.context/gemini-agent/`.

## Milestone 8: Verification, commit, review, and pull request

Depends on: every other milestone

- [ ] Run a Gemini turn end to end in a local workspace, with a test Google account: sign in, run, resume, steer, stop, and sign out.
- [ ] Run the targeted tests, the complete gate, and the Rust checks.
- [ ] Commit with Conventional Commits and push the branch.
- [ ] Review the complete local diff against `origin/main` with the `implementation-review` skill after the push. Report the findings, then apply the fix rule: fix the `fix now` findings, record follow-up items under `plans/follow-ups/` for the rest, re-review once, and report.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the plan".
- [ ] Open the pull request. Its description gives the decisions and the design calls of this plan with their dates, a permalink to this plan, and the follow-up items that the change adds.

## Post-merge follow-up (non-blocking)

- [ ] Run a Gemini turn on the production deployment with a test Google account.
