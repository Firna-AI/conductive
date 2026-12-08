# Skills tab with several skills repositories

Status: Active. On branch `calummoore/organize-skills-in-dedicated-workspace-ajlu`, no pull request yet. Cal chose the approach on 2026-12-08 and answered decisions 1, 2, and 4 on 2026-12-08. Decision 3 is open. The pull request that completes the work deletes this plan, as the `plans` skill says.

An org admin names one public GitHub skills repository in the Skills
section at the end of the Cloud computer tab of the org settings. The
runner copies it into each cloud computer and gives its skills to Claude
and Codex. The section also holds one trust switch and one rules file
path. Cal asked on 2026-12-08 to "move skills to its own workspace
settings section, and allow multiple skills repos". The first skills plan
left more than one repository out of scope, and no decision rejected it
(`plans/org-skills-repository.md`, deleted in commit `f13c1f370`).

This change moves the Skills section to its own Skills tab of the org
settings, after Cloud computer. The tab holds an ordered list of public
skills repositories, at most 10. The first repository is the default, as
on the Repositories tab. Each cloud computer copies every listed
repository and gives their skills to both agents. The change does not
cover private repositories, sources for each repository or workspace, or
a choice of single skills.

Contract owners:

- [Org skills](../docs/protocol/org-skills.md) and its pages:
  [the copy](../docs/protocol/org-skills-copy.md),
  [the list of skills](../docs/protocol/org-skills-list.md),
  [repository trust](../docs/protocol/org-skills-trust.md), and
  [the rules file](../docs/protocol/org-skills-rules-file.md).
- [Skill sources](../docs/protocol/skill-sources.md) and
  [Skill mentions](../docs/protocol/skill-mentions.md).
- [Repository order](../docs/protocol/repository-order.md), for the order
  controls that the Skills tab reuses.
- The [Cloud computer guide](../src/marketing/docs/cloud-computer.md#share-agent-skills-across-the-org),
  the Terms page in `src/marketing/terms.ts`, and the Privacy page in
  `src/marketing/privacy-skills.ts`.
- The [runner README](../runner/README.md), the
  [cnd-runner README](../crates/cnd-runner/README.md), the
  [Worker app API README](../worker/app-api/README.md), the
  [migrations README](../migrations/README.md), and the
  [UI README](../src/ui/README.md).

Replaced ways:

- One skills repository in the `settings` columns → an ordered list.
  Consumers: the Worker reads and saves, the start variables, the runner
  config, the SDK helper `OrgSkills`, the app section, and the mockups.
  The three `settings` columns stay as a copy of the default repository,
  because the previous Worker, older runners, and older Mac apps read
  them. Cal's decision 2 A keeps the scope. The design call below keeps
  the columns.
- The Skills section of the Cloud computer tab → the Skills tab. Moved in
  Milestone 5. The section leaves the Cloud computer tab in the same
  milestone.

## Decisions

Terms:

- **Inline command:** a shell command in the text of a skill. Claude runs
  it when it reads the skill.
- **Claude's restriction:** a Claude setting that stops every inline
  command in a whole session. Claude has no restriction for one folder.
- **Default repository:** the first repository of the list. Its skills
  win a name clash with the skills of the other repositories.

### Approach (chosen 2026-12-08)

Cal's message chose an ordered list of repositories on its own tab of the
settings. These approaches were left out on 2026-12-08:

- Git submodules of one skills repository. Admins then manage the sources
  in Git, which Cal did not ask for.
- The Worker merges the sources into one copy. Skills decision 1 rejected
  a copy that the Worker keeps.
- Each repository as a Claude plugin. Codex has no plugins, and a plugin
  also loads hooks.
- Change nothing, with a fork or a sync job. It does not do what Cal
  asked.

### Decision 1: trust with several repositories (answered B, 2026-12-08)

Claude's restriction covers a whole session, so Claude cannot run the
inline commands of one repository and stop those of another. Cal chose B:
one switch for the whole list. The grant names each listed repository. A
repository that an admin adds makes the list untrusted until an admin
trusts the list again. Rejected:

- A. No trust while two or more repositories are saved. It removes trust
  from each org that adds a second repository.
- C. A switch for each repository, with Claude's restriction on until
  every repository is trusted. It has the effect of B, but it shows
  trusted rows whose commands still do not run.
- D. A switch for each repository, with a filter that makes the commands
  of untrusted repositories inert. It reverses trust decision 403, which
  rejected a guard that only filters.

### Decision 2: scope (answered A, 2026-12-08)

Cal chose A: one list for every workspace of the org, on a new Skills tab
of the org settings. "Workspace settings" in his message means the org
settings. Rejected: B, a list for each repository of the Repositories
tab, and C, a list for each workspace. Each needs a new settings scope
with its own rights.

### Decision 3: rules files with several repositories (open)

Cal's first answer on 2026-12-08 read this item as the order of skills
with the same name. That answer settles the clash order, as the design
calls below say. The rules file question stays open.

- **Root question:** Which listed repositories give the agents always-on
  rules, and whose rules get the last word?
- **Background:** Rules file decision 2 C allows one rules file path, in
  the one repository. Some repositories, such as `Firna-AI/skills`, rely
  on their own rules file. Both agents give the later rules text the last
  word.
- **Options:**
  - **A.** Only the default repository can have a rules file. The field
    shows on the first row only. Make default then also changes the rules
    file, and the saved path of the old default is cleared. Effort: Small.
  - **B.** Each repository has its own Rules file field. The agents
    follow each saved file, with the file of the default repository last.
    So the default repository wins a conflict of rules, as it wins a
    clash of skill names. The 32 KiB notice counts the total. Each
    session loads more text. Effort: Medium.
  - **C.** The org has one rules file. The admin chooses its repository
    and its path. Older runners get no path when the file is not in the
    default repository. Effort: Medium.
- **Left out:**
  - Rules that load only with the skills of their repository. A file
    such as `global/AGENTS.md` tells the agents when to read each skill.
  - Rules text typed in the settings. Rules file decision 1 left it out.
  - One file whose imports reach the other copies. It exposes the copy
    layout of the runner, and B gives the same result.
  - A fixed path or a manifest. Rules file decision 2 C chose a path
    field.
  - No rules file while two or more repositories are saved. A is better
    on every point.
- **Recommendation:** B. Only B keeps the rules of every listed
  repository that relies on one, and a reorder never clears a path. The
  options check on 2026-12-08 kept B and changed its order of files from
  list order to the default last. Report:
  `.context/skills-tab-several-repositories/options-check-decision-3.md`.
- Under B, a repository listed twice uses the path of its first row.

### Decision 4: at most 10 repositories (answered B, 2026-12-08)

Cal chose B: the tab and the API refuse an eleventh repository. Each
cloud computer fetches each repository every 5 minutes, and a long start
variable can stop a start. Rejected: A, no limit, and C, a start that
uses only the first 10 with a notice.

### Design calls

My calls, 2026-12-08:

- Order: the list has one order. The first row shows Default. The row
  menu holds Make default, Move up, Move down, and Remove, with the drag
  of the Repositories tab (repository-order decision 1 F). A new
  repository goes to the end. Cal asked for an order and a default "like
  we have with repos" on 2026-12-08.
- Name clashes: list order wins first, then path order inside one
  repository. A skill of the workspace's own repository still wins over
  every org skill.
- The tab keeps one draft and one Save, as the section does today.
- A repository listed twice, with any letter case, is not refused. The
  first row wins, and the repeat row shows a notice. Reason: no new
  rejection.
- Each row gets its own GitHub lookup with its own notices and Try again.
- Storage: a new table holds the ordered list, with the trust of each
  row. The three `settings` columns keep the default repository, its
  rules file, and its trust. The old trust column names the default
  repository only while the whole list is trusted. So an older runner,
  the previous Worker, and an older Mac app never get more trust than a
  new one.
- An older app that saves one repository changes the default repository
  only. The other rows stay.
- Start variables: one new JSON variable holds the whole list. The Worker
  sets it after the org env vars, so that no org env var replaces it. A
  new runner prefers it to the old variables.
- The runner publishes the org skills only after each first copy attempt
  ends, so the winner of a clash does not change during a start.
- Skills get their own guide page. The old link
  `/docs/cloud-computer#trust-a-skills-repository` keeps working.

## Milestone 1: Mockups

Tags: mockup

Depends on: decision 3

The Skills tab, its list, and its variants. The Cloud computer tab
without the Skills section.

- [ ] Add the Skills tab to the settings list mockups, after Cloud
      computer.
- [ ] Move the `app/org-settings/cloud-computer/skills` entries to
      `app/org-settings/skills`, with redirects or notes as Mokly needs.
- [ ] Draw the list: rows with Default, the row menu, drag, Add
      repository, and the limit of 10.
- [ ] Draw the trust switch of the whole list, and the untrusted state
      after an admin adds a repository.
- [ ] Draw the rules file fields as decision 3 says.
- [ ] Draw the read-only tab of a member and of a suspended org.
- [ ] Draw a repeat row with its notice, and a row with a failed lookup.
- [ ] Remove the Skills section from the Cloud computer tab mockups.
- [ ] Run `npm run mockups:check`. Smoke-test the changed pages.
- [ ] Update the design and the TODOs of this plan for each problem that
      the mockups show.

## Milestone 2: Documentation and protocol

Depends on: 1

- [ ] Update `docs/protocol/org-skills.md` and its pages for the list,
      the tab, the order, the limit, the trust of the list, and the rules
      files. Give each a status line for this plan.
- [ ] Update `docs/protocol/skill-sources.md` for the clash order.
- [ ] Update `docs/protocol/orgs-and-members.md` for the new tab.
- [ ] Update each README that names the Skills section.

## Milestone 3: Storage and Worker

Depends on: 2

- [ ] Add the migration of the list table. Copy each saved repository
      into it. Keep the `settings` columns and the triggers working for
      the previous Worker.
- [ ] Read and save the list, its order, and its trust. Refuse more than
      10 repositories. Keep the old fields of the request and the reply.
- [ ] Look up each repository on GitHub.
- [ ] Set the new start variable, and keep the old variables as the
      default repository.
- [ ] Tests for the migration, the save, the old request, the trust
      rules, and the start variables.

## Milestone 4: Runner and SDK helper

Depends on: 3

- [ ] Read the new start variable, and fall back to the old variables.
- [ ] Copy each repository, check each one every 5 minutes, and delete
      the copies of removed repositories at start.
- [ ] Give each copy its own name in the view of a turn.
- [ ] Apply the clash order. Fix
      `plans/follow-ups/skill-duplicate-order.md` first or with it.
- [ ] Apply the trust of the list and the rules files of decision 3.
- [ ] Report the org skills of every copy in the list of `/`.
- [ ] Rust and helper tests. Regenerate `src/shared/generated/`.

## Milestone 5: Skills tab in the app

Tags: ui

Depends on: 3

- [ ] Add the `skills` tab to the settings route, the settings list, and
      the command palette.
- [ ] Build the tab from the mockups, with the shared parts in
      `src/ui/components/settings/`.
- [ ] Remove the Skills section from the Cloud computer tab.
- [ ] Update the dev fakes and the app tests.

## Milestone 6: Guide and legal pages

Depends on: 2

- [ ] Add the Skills guide page, and keep the old trust link working.
- [ ] Read the Terms and the Privacy page in full, and update each
      sentence about one skills repository. Set the Terms effective date.

## Milestone 7: Verification, commit, review, and pull request

Depends on: every other milestone

- [ ] Run the targeted tests, `npm run check`, and the Rust checks named
      in `CLAUDE.md`.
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
      plan, and the follow-up items that the change adds.

## Post-merge follow-up (non-blocking)

- [ ] Smoke-test two skills repositories in a deployed workspace.
