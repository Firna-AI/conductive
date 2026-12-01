# Rules file of the skills repository

Status: Active. On branch `calummoore/using-optional-path-to-global-agents-md-h5oz`, no pull request yet. Cal chose the approach and answered decisions 1 to 4 on 2026-11-28, and decision 5 on 2026-12-01. The pull request that completes the work deletes this plan, as the `plans` skill says.

An org admin names one public GitHub skills repository in the Skills
section of the org settings. The runner copies it into each cloud computer
and gives only its skill folders to Claude and Codex. Skills decision 3 A
of [PR #426](https://github.com/Firna-AI/conductive/pull/426), chosen on
2026-11-16, says that no rules file of the repository reaches the agents.
Some skills repositories rely on a rules file that every session loads.
Firna-AI/skills keeps it in `global/AGENTS.md`, and its skills name each
other through that file. Cal reported on 2026-11-28 that results got worse
without it.

What happens before this change, checked on 2026-11-28:

- Codex gets no global rules. The runner gives Codex its own home folder,
  `~/.conductive/codex`, and that folder has no `AGENTS.md`.
- Claude gets a global rules file only by accident. An old manual install
  can link `~/.claude/CLAUDE.md`. The runner starts Claude with project
  settings only, but Claude finds that file because it searches the parent
  folders of the repository folder, up to `/home/user`. That old copy does
  not update.
- A new cloud computer without such an install gives neither agent the
  rules.

This change adds an optional rules file to the Skills section. An admin
saves its path inside the skills repository. The lookup suggests
`global/AGENTS.md` when it finds that file. The runner gives the file to
each agent through that agent's own rules-file feature. The change does
not cover rules files that do not come from the skills repository, other
than decision 4.

Contract owners:

- [Org skills: the rules file](../docs/protocol/org-skills-rules-file.md).
- [Org skills](../docs/protocol/org-skills.md#what-loads),
  [The copy](../docs/protocol/org-skills-copy.md), and
  [The list of skills](../docs/protocol/org-skills-list.md).
- [Agent instructions: how each agent gets them](../docs/protocol/agent-instructions-delivery.md).
- The [Cloud computer guide](../src/marketing/docs/cloud-computer.md#share-agent-skills-across-the-org).
- The [runner README](../runner/README.md), the
  [cnd-runner README](../crates/cnd-runner/README.md), the
  [interface README](../crates/cnd-runner-interface/README.md), the
  [Worker app API README](../worker/app-api/README.md), and the
  [migrations README](../migrations/README.md).

## Decisions

Terms:

- **Rules file:** a Markdown file of always-on rules that an agent reads
  in each session, in addition to the rules of the workspace's own
  repository. Claude reads `CLAUDE.md` files. Codex reads `AGENTS.md`
  files.
- **Skills section:** the last section of the Cloud computer tab of the
  org settings. It holds the skills repository and its trust choice.
- **Lookup:** the read of the saved skills repository on GitHub that lists
  its skills in the Skills section. It reads the file tree of the default
  branch.
- **Copy:** the copy of the skills repository in each cloud computer. It
  holds the whole file tree of one commit.

### Decision 1: how the rules reach the agents

Answered on 2026-11-28: Cal chose **B** with "1 = B".

- **A.** The runner adds the file to the agent instructions of each new
  session. Rejected: Claude subagents get no agent instructions. The first
  session of a new workspace can start before the first copy ends, and it
  then misses the rules for its whole life. The rules also stay fixed for
  a session while the skills update at each turn.
- **B (chosen).** The runner writes the file as a `CLAUDE.md` in a fixed
  extra folder that Claude reads, and as `AGENTS.md` in each Codex home.
  Reason: this is how the file was written to load. Most Claude subagents
  get it, and it follows the same commit of the copy as the skills.
- On 2026-11-28, after the options check, the agent moved the Claude file
  from an extra folder to the Claude configuration folder of the runner.
  Reason: Claude reads an extra folder after the repository rules, so the
  org rules would win over the repository rules. This keeps option B.
- Left out: a startup script that installs the file, a session-start
  hook, a block in the first message, an always-on skill, a manifest file
  in the skills repository, rules text in the org settings, and a pointer
  line in each repository's `AGENTS.md`. The brainstorm notes in
  `.context/global-rules/brainstorm.md` give each reason.

### Decision 2: what chooses the rules file

Answered on 2026-11-28: Cal chose **C** with "2 = C". This replaces
skills decision 3 A.

- **A.** The runner loads `global/AGENTS.md` when it exists, with no
  setting. Rejected: a repository that adds the file later changes every
  agent of the org without an admin.
- **B.** An optional path field. An empty field loads a detected
  `global/AGENTS.md`. Rejected for the reason of A.
- **C (chosen).** An optional path field. The lookup only suggests
  `global/AGENTS.md`. Nothing loads until an admin saves a path. Reason:
  no agent of an org changes without an admin's choice, and Firna-AI/skills
  still needs only one Save.
- **D.** As C, and the file loads only while the repository is trusted.
  Rejected: it links two separate risks, and an admin must turn on trust
  for plain text.

### Decision 3: a size limit for the rules file

Answered on 2026-11-28: Cal chose **A** with his own change: "no limit,
but warn on larger file".

- **A (chosen, with a warning).** Conductive sets no limit of its own. A
  file over 32 KiB still loads, and Conductive warns.
- **B.** A limit of 32 KiB. A larger file does not load. Rejected by Cal.
- Left out: a limit that cuts the file, because the rules at its end are
  then lost without notice.

### Decision 4: other rules files in the cloud computer

Answered on 2026-11-28: Cal chose **A** with his own change: "we should
apply both - concat if needed". Each agent follows the org rules file and
the member's own home rules file. Where an agent reads only one such file,
the runner joins them into one file. The agent's reading of the answer:
Claude already reads `~/.claude/CLAUDE.md`, so it needs no join. Codex
cannot see `~/.codex/AGENTS.md`, because the runner gives it its own home.
So the runner joins that file to the org file in the one `AGENTS.md` that
Codex reads. The design gives the details. The record below is the item
as Cal saw it. Asked on 2026-11-28, after Cal asked "what if the user has
their own agents.md?". The options check of 2026-11-28 widened the root
question, and added options D, E, and F. Its report is in
`.context/skills-rules-file/options-check-decision-4.md`.

- **Severity:** Medium. **Effort:** Small.
- **Source:** Design.
- **Category:** Docs or spec.
- **Location:** `runner/sdk-helper/src/providers/claude.ts:182`
- **Terms:**
  - **Repository rules:** the `AGENTS.md` or `CLAUDE.md` files of the workspace's own repository.
  - **Home rules file:** a rules file above the repository folder, such as `~/.claude/CLAUDE.md`, `~/CLAUDE.md`, or a file in `~/.claude/rules/`.
- **Background:**
  - The repository rules keep loading. The design puts the org rules
    file before them for both agents. So the repository rules come last,
    as on a laptop with a global file and a project file.
  - Claude also reads each home rules file. It finds them because it
    searches each parent folder of the repository folder, up to `/home`.
    Every repository folder lies under `/home/user/code`.
  - Codex reads no `CLAUDE.md` file and nothing above the Git root. So a
    home rules file never reaches Codex.
  - An old manual install of a skills repository writes a home rules
    file. That copy never updates.
- **Problem:** After an admin saves a rules file, Claude in such a cloud
  computer gets the org file and the home file. The home copy gets old,
  so the two can conflict. Codex gets only the org file.
- **Impact if no action:** Claude gets old and new rules together, and
  its results can stay worse. Each turn also pays for the rules twice.
- **Root question:** When the org rules file meets other always-on rules
  in the cloud computer, which rules does each agent follow?
- **Options:**
  - **A.** Both load. The runner writes a warning to its log when a home
    rules file exists. The guide tells admins to remove an old install.
    No behaviour of `main` goes away. Effort: Small.
  - **B.** The org rules file wins over `~/.claude/CLAUDE.md` only. While
    an org rules file loads, the runner tells Claude to skip that one file
    with Claude's `claudeMdExcludes` setting, and warns in its log. Other
    home rules files still load. Effort: Small.
  - **C.** The home rules file wins. The runner gives Claude no org rules
    file while `~/.claude/CLAUDE.md` exists. Codex still gets the org file.
    The two agents then follow different rules, and an org update never
    reaches Claude in such a computer. Effort: Small.
  - **D.** The org rules file wins over every home rules file. While an
    org rules file loads, Claude skips each rules file above the
    repository folder, and the runner warns in its log. Claude then reads
    the same sources as Codex. Without an org rules file, Claude reads the
    home files as on `main`. A file that someone placed there on purpose
    does not load while the org has a rules file. Effort: Small.
  - **E.** As D. Also, the org rules file comes before the repository
    rules for Claude, and it does not shrink the room of the repository
    rules in Codex. Effort: Medium.
  - **F.** An admin switch in the Skills section chooses between A and D.
    It adds a setting for a rare case. Effort: Medium.
- **Left out:**
  - Load the org file only when its text differs from the home file.
    Today both hold the same text on this cloud computer. But the home
    copy never updates, so it differs after the next change of the
    repository, and the duplicate comes back.
  - Skip the home file only when it comes from the same repository. The
    copy keeps no history, and the old install on this cloud computer
    names `futex-ai/skills` while the org names `firna-ai/skills`.
  - The runner deletes the old link. It deletes a file that someone in
    the org owns.
  - A personal rules file for each member, in place of the org file or
    beside it. A session takes messages from several members. Skills
    decision 2 A rejected a choice of each member for the same reason.
- **Wider fix:** D, because it covers every home rules file, not one known
  path.
- **Previous examples:** This cloud computer: `~/.claude/CLAUDE.md` links
  `~/.futex/skills/global/AGENTS.md`, last updated on 2026-11-20.
- **Recommendation:** D. The admin's choice then reaches Claude and Codex
  from the same sources, and no old install overrides it. The first
  recommendation was B. The options check recommended E. The design below
  now gives the extra parts of E for every option, so E is the same as D
  in this plan.
- **Action:** ask the user, because D stops files that Claude reads on
  `main` today, and that needs the user's approval.

### Decision 5: the org rules file can pull in local files

Answered on 2026-12-01: Cal chose **D** with "5 = D". The recommendation
was F. The record below is the item as Cal saw it. Asked on 2026-11-28,
after the runs of Milestone 3. The options
check of 2026-11-28 added options F, G, and H, and changed the
recommendation from D to F. Its evidence is in
`.context/skills-rules-file/decision-5-check/`.

- **Severity:** High. **Effort:** Small.
- **Source:** Implementation (Milestone 3 runs, `.context/skills-rules-file/m3-evidence.md`).
- **Category:** Security.
- **Location:** `runner/sdk-helper/src/providers/claude.ts:182`
- **Terms:**
  - **Import:** a line `@path` in a Claude rules file. Claude reads that file into the context as part of the rules, recursively (up to a fixed depth).
- **Background:** The design (plan `plans/skills-rules-file.md`) gives Claude the org rules file as `~/.conductive/claude/CLAUDE.md` with the `user` setting source, so that it comes before the repository rules. Codex does not follow imports. The trust choice of the Skills section already controls inline commands, which Claude runs while it reads text, before the model chooses.
- **Problem:** Claude follows every import of a user rules file without approval: relative, absolute, and `~/` paths (run). A relative import resolves against `~/.conductive/claude/`, or inside the copy when the file is a symlink into the copy (run). In an extra folder with `CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD`, an outside import did not load (run).
- **Impact if no action:** Anyone who can push to the public skills repository can make every Claude session of the org read any file that the agent user can read, such as `/run/ascii-secrets/env.sh` (mode 0600, owner `user`), with no tool call that the chat shows.
- **Root question:** Which local files may the org rules file bring into a Claude session without the agent choosing to read them?
- **Options:**
  - **A.** Allow every import, and document the risk in the protocol doc and the guide. Effort: Small.
  - **B.** Give Claude the file in an extra folder with `CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD`. Claude then skips outside imports. The org rules then come after the repository rules, so they win on a conflict. Effort: Small.
  - **C.** The helper removes every import line from the text that it writes. Imports inside the copy stop working too. Effort: Small.
  - **D.** The helper expands the imports itself, recursively: an import of a file inside the copy is replaced by its text, and an import that leaves the copy, or points nowhere, is removed with a log warning. The written file then holds no import. Effort: Medium.
  - **E.** As D, but while an admin trusts the repository, imports outside the copy load too, as trust allows inline commands. Effort: Medium.
  - **F.** As B, in one fixed runner folder. The text starts with one line, for both agents, that says the rules of the workspace's repository win on a conflict. Claude's own check then stops every import that leaves the repository folder, in any syntax (run). The runner keeps `settingSources: ['project']`, so the transcript cleanup and the other user folders never apply. Imports inside the copy stop working. Effort: Small.
  - **G.** The runner writes a regular file in `~/code/.claude/rules/`. Claude reads it after `~/.claude/CLAUDE.md` and before the repository rules, and it refuses outside imports (run). The file then sits in the members' own folders, and a member's own Claude reads it too. Effort: Medium.
  - **H.** As the design, with the whole text in one code fence. No import loads (run). The effect of fenced text on how well the model follows the rules is unknown. Effort: Small.
- **Left out:**
  - A `claudeMdExcludes` allow-list. It relies on two undocumented behaviours, and a missed path stops a file that loads today.
  - A lookup that shows the imports to the admin. A later commit arrives within 5 minutes, and nobody sees it.
  - The `local-agent` entry point of Claude, where user files skip outside imports. It changes the mode of Claude.
- **Wider fix:** F, because Claude's own check covers every import syntax. D must copy the syntax of Claude, so it is a direct fix.
- **Previous examples:** Inline commands of org skills run only with trust (`docs/protocol/org-skills-trust.md`). Links that leave the copy are removed from skill folders (`docs/protocol/org-skills.md`, "What loads").
- **Recommendation:** F. Claude's own check stops every outside import with no parser to maintain, and its one cost hits no known file: `global/AGENTS.md` of Firna-AI/skills holds no import. The first recommendation was D. The options check found that D must copy the quirks of Claude's import syntax, such as imports inside list code spans and table rows.
- **Action:** ask the user, because no requirement says what an org rules file may read, and the options differ in a security trade-off.

## Design

Each point is the agent's own call, made on 2026-11-28, unless it names a
decision.

- Storage: a new D1 column `settings.skills_rules_file`, `TEXT NOT NULL
  DEFAULT ''`. A trigger clears it when `skills_repository` changes to
  another repository, compared without letter case, as
  `migrations/202611181130_org_skills_repository_trust.sql` clears trust.
  A link or a change of letter case of the same repository keeps the
  path, as `replacesSkillsRepository` in `src/app/skills-trust.ts` says.
  Reason: the previous Worker then never keeps a path of an old
  repository.
- Save: the Worker stores the path as typed, after it trims white space
  and a leading `./`. A Save without the field keeps the saved path, so
  older apps keep working. A Save that changes or removes the repository
  clears the path, unless the same Save sends a path for the new
  repository. The Worker writes that path after the repository, so the
  trigger cannot clear it, as for a trust grant in the same Save.
- The Skills draft sends only the controls that the admin edited: the
  path and the trust grant go out only when the admin changed them, or
  when the repository changed. A draft for another repository sends the
  path only when the field has text, and the grant only when the switch
  is on, because the Worker already clears both on a real replacement.
  Each control that the admin did not touch follows the newest saved
  value. Agent's call of 2026-12-01, from review findings 5 and 11.
- The Worker adds no new rejection for the path. It applies only the
  string check of the other settings fields, in
  `worker/app-api/feature-shell-access.ts`. The runner checks the path,
  as below.
- Only an admin changes the path, as for the repository. Other members
  see the saved path as text. A suspended org shows it as text to all.
- The sandbox gets the path as `CONDUCTIVE_SKILLS_RULES_FILE`, only with
  a valid skills repository. A changed path applies at the next start or
  resume, as a changed repository does. A path over 4,096 UTF-8 bytes or
  with a NUL character goes out as `/invalid-rules-file-path`, which the
  runner refuses with a warning. Reason: a very long value stops each
  start. Agent's call of 2026-12-01, from review finding 4.
- The runner passes the path to the helper in `OrgSkills`, as a new
  optional field. Older helpers ignore it. An older runner gets no rules,
  as it gets no skills.
- At each turn, the helper reads the file from the current copy. It loads
  only a relative path to a regular UTF-8 file that resolves inside the
  copy. For any other path, a missing file, or a failed read, it warns in
  the runner log and loads no rules. No turn fails.
- Before the first copy ends, no rules load, as no skills load.
- Imports, from decision 5 D. The helper builds one rules text from the
  saved file before it gives the text to either agent:
  - An import candidate is each `@` that does not follow a letter or a
    digit. Its path runs to the next white space. The helper applies this
    rule everywhere in the text, also in code blocks and code spans.
    Reason: Claude reads imports from the text tokens of its Markdown
    reader, so it also imports after bold text, after a code span, after
    an escape, and inside link brackets (Milestone 2 check of the saved
    scan). A rule that catches more than Claude's cannot miss a new token
    kind. A copy of Claude's exact rule was rejected, because a Claude
    update can change it. A rule for every `@` was rejected, because it
    also changes e-mail addresses. Agent's call, 2026-12-01.
  - A candidate whose path is relative, and that resolves to a regular
    UTF-8 file inside the copy, is replaced by the text of that file. The
    helper expands that text in the same way, at most five files deep,
    with the saved file as the first, as Claude does (Milestone 3 run).
    A file that is already open on the path is not expanded again.
  - Each other candidate stays as text, with a backslash before its `@`.
    Claude reads `\@` as text, not as an import (Milestone 3). Reason:
    removal would delete words such as a mention of a person. This is the
    agent's call within option D, made on 2026-12-01.
  - A candidate that leaves the copy, such as an absolute path, a `~/`
    path, or a path that resolves outside the copy, gives a log warning.
    A candidate that points nowhere gives no warning, because most are
    mentions.
- While an org rules file loads, the runner writes a warning to its log
  when a home rules file exists, as option A of decision 4 says.
  - The expanded text holds no live import. Both agents get the same
    expanded text.
- Claude: the helper writes the expanded text to `CLAUDE.md` in the
  Claude configuration folder that the runner owns, `~/.conductive/claude`,
  and adds the `user` source to `settingSources`. Claude then reads the
  org rules first, before the home rules files and the repository rules.
  The file starts with a marker line. The helper replaces or removes only
  a marked file. An unmarked `CLAUDE.md` there stays, with a log warning,
  and Claude gets no org file on that turn. Agent's call of 2026-12-01,
  from review finding 2. All Claude sessions still share this one file.
  A private file for each session is a follow-up item, from review
  finding 3.
- The runner also sets `cleanupPeriodDays: 36500` in the flag settings of
  `claudeStart`. Reason: Milestone 3 showed that the `user` source turns
  on a 30-day cleanup of the transcripts that the runner resumes. The
  `user` source also loads the user `settings.json`, skills, agents,
  commands, and output styles of `~/.conductive/claude`. The runner
  writes none of them, and the runner README says so.
- Codex: each Codex session, for every login kind, gets its own home that
  the runner owns. The helper writes the generated `AGENTS.md` only there,
  at the start of each turn, and the file stays the same while the turn
  runs. The session home links each other top-level entry of the shared
  Codex home `~/.conductive/codex`, such as `config.toml`, `sessions`, and
  `skills`, so resumes and relative settings paths keep working. The
  runner never writes `~/.conductive/codex/AGENTS.md`. Codex reads its
  home file before the repository rules. Agent's call of 2026-12-01, from
  review findings 2, 3, and 10.
- The runner does not change `project_doc_max_bytes` of Codex.
  Milestone 3 showed that Codex never cuts its home file, and that the
  repository rules keep their own 32 KiB. A raise would load more of a
  large repository `AGENTS.md` than `main` does.
- Home rules files, from decision 4 A with the join. For Codex the order
  is the org rules file, then the home rules file, then the repository
  rules. Claude has the same order.
  - Claude reads `~/.claude/CLAUDE.md` and the other home rules files by
    its own search of the parent folders, and it refuses their outside
    imports (Milestone 3). The runner adds nothing for them.
  - Codex: the runner joins `~/.codex/AGENTS.md`, when it exists, after
    the org file, and then the member's file of the shared Codex home:
    `~/.conductive/codex/AGENTS.override.md` when it exists, else
    `~/.conductive/codex/AGENTS.md`. A blank line and a comment line name
    each source. The member file of the shared home joined on 2026-12-01,
    as the agent's call under decision 4 A, from review finding 2. With a home file and no org file, Codex gets the home file
    alone. This is new for Codex: it never read that file in a cloud
    computer before.
  - When the two texts are the same, the runner gives the text once.
    Reason: an old manual install links the same file, and a second copy
    costs context in every turn. For Codex, the join holds it once. For
    Claude, the runner writes no org file while `~/.claude/CLAUDE.md`
    holds the same text, because Claude loads a duplicate twice.
  - The runner reads the home file at each turn, as the org file. A
    missing or unreadable home file gives a log warning only when it is
    a link that points nowhere.
  - Codex does not follow `@` imports (Milestone 3), so the join raises
    no import question.
- An org file that is added or changed during a session reaches the
  session at its next turn. For Claude, the new text then comes after the
  repository rules for the rest of that session.
- The file loads without trust. It holds plain text, and decision 5 D
  stops its imports from reaching files outside the copy.
- Size, from decision 3: over 32 KiB, the file still loads. The runner
  writes a warning to its log. The lookup sees the size in the file tree,
  and the Skills section shows a notice. Reason for 32 KiB: Codex warns
  when its rules files together pass 32 KiB.
- Detection, from decision 2: the lookup suggests only `global/AGENTS.md`.
  It never suggests a root `AGENTS.md` or `CLAUDE.md`. Reason: a root file
  of a skills repository usually holds the rules for work on that
  repository.
- The field label is "Rules file". It sits under the repository field.
  With an empty field and a found `global/AGENTS.md`, the field shows that
  path as a suggestion with one action that fills it.
- The lookup shows whether the saved path exists in the file tree. A
  missing file or a folder gives the notice that the file was not found.
  A link counts as found, with no size notice, because the tree gives the
  size of the link, not of its target. Save still stores the path.
- When GitHub cuts the file tree short, the section shows no rules file
  notice and no suggestion, as the skills list shows only its note.
- The notice of a private repository says that agents get no skills or
  rules from it while a path is saved.
- One timing text: the hints of the repository and of the rules file
  both say that changes apply at the next start or resume of each cloud
  computer.
- Design calls from the mockups: the field shows only while the
  Repository field names a repository. The order is Repository, Rules
  file, then the trust switch. The suggestion is a line with the button
  "Use this file", which only fills the field. A new repository in the
  draft empties the field. The notices sit with the lookup results.
- No user-facing text names a sandbox provider.

## Milestone 1: Mockups

Tags: mockup

Depends on: none

The Skills section gets the Rules file field and its notices, for admins,
for members, and for a suspended org.

- [x] Add the Rules file field to
      `docs/mockups/src/entries/app/org-settings/cloud-computer/skills/`.
- [x] Add a child page for each state: a found `global/AGENTS.md` with an
      empty field, a saved path that the lookup finds, a saved path that
      it does not find, and a file over 32 KiB.
- [x] Show the saved path as text for a member who is not an admin.
- [x] Run `npm run mockups:check`. Smoke-test the changed pages.
- [x] Update the design and the TODOs of this plan for each problem that
      the mockups show. The report is in
      `.context/skills-rules-file/milestone-1-report.md`.

## Milestone 2: Documentation and protocol

Depends on: 1

- [x] Replace skills decision 3 A in `docs/protocol/org-skills.md` with
      decisions 2 C and 3 A. State the rules file, its path, detection,
      size warning, and Save rules.
- [x] State the lookup notices of the rules file in
      `docs/protocol/org-skills-list.md`, with the cut tree, the folder,
      the link, and the private repository.
- [x] Add `app/org-settings/cloud-computer/skills/rules-file` where
      `docs/protocol/org-skills.md` and `org-skills-list.md` list the
      mockup pages.
- [x] State decision 5 D: which imports expand, and which stay as text.
- [x] State when the rules file updates in
      `docs/protocol/org-skills-copy.md`.
- [x] State in `docs/protocol/agent-instructions-delivery.md` that the
      rules file of the skills repository reaches the agents as a rules
      file, apart from the agent instructions, and why.
- [x] State decision 4 A with the join: each agent follows the org rules
      file and its home rules file.
- [x] Update the Cloud computer guide in
      `src/marketing/docs/cloud-computer.md`. Read every public guide in
      full for sentences that restate the changed facts.
- [x] Read the Terms and Privacy pages in full. Update each sentence that
      restates a changed fact. A Terms change also sets its effective date.
- [x] Check each relative link of each changed Markdown file.

## Milestone 3: Check the agent behaviour

Depends on: none

These checks confirm the facts that the design relies on. Save the
evidence under `.context/skills-rules-file/`.

- [x] Confirm that Claude reads `CLAUDE.md` of its configuration folder
      with the `user` source, before the repository rules. Confirm that
      the `user` source loads nothing else from that folder.
- [x] Confirm that a Claude subagent gets that file.
- [x] Confirm that Codex reads `AGENTS.md` of its home, also in a resumed
      session, and its place in the order of the repository rules.
- [x] Confirm whether Codex counts its home file in
      `project_doc_max_bytes`, and which file it cuts first.
- [x] For decision 4, confirm that Claude reads `~/.claude/CLAUDE.md`
      after the org file and before the repository rules.
- [x] Check two problems that the options check found outside this
      change. Codex may count the agent instructions in its 32 KiB total.
      Claude reads no `AGENTS.md`, so a repository with only `AGENTS.md`
      gives Claude no repository rules. Record a follow-up item for each
      one that holds.
- [x] Update the design for each result that differs. The evidence is in
      `.context/skills-rules-file/m3-evidence.md`.

## Milestone 4: Storage, Worker, and sandbox settings

Depends on: 2, 3

- [x] Add the migration with the column and the trigger. Follow
      [Keep the previous Worker working](../migrations/README.md#keep-the-previous-worker-working).
- [x] Read and save the path in `worker/app-api/feature-settings.ts` and
      `worker/app-api/feature-settings-data.ts`, and in
      `src/shared/org-settings.ts`.
- [x] Add two values to the lookup in `worker/app-api/feature-skills.ts`:
      whether the tree holds `global/AGENTS.md`, and the kind and the size
      of the saved path. Add Worker tests for both, and for a cut tree.
- [x] Add a Worker test for a Save that sends a new repository and a
      path together.
- [x] Pass `CONDUCTIVE_SKILLS_RULES_FILE` in
      `worker/lifecycle/sandbox-environment.ts`.
- [x] Add Worker tests for Save, the clear on a changed repository, the
      lookup, and the sandbox environment.

## Milestone 5: Runner and helper

Depends on: 2, 3

- [x] Read `CONDUCTIVE_SKILLS_RULES_FILE` in
      `crates/cnd-runner/src/config.rs`.
- [x] Add the optional rules path to `OrgSkills` in
      `crates/cnd-runner-interface/`. Run the type generator.
- [x] Read and check the file at each turn in the helper. Warn for a
      refused path, a failed read, and a file over 32 KiB.
- [x] Give the file to Codex, as the design says.
- [x] Expand the imports, as the design says for decision 5 D. Add tests
      for an import inside the copy, a nested import, the depth limit, a
      loop, an absolute and a `~/` path, a `..` path that leaves the copy,
      a mention, and a candidate in a code block.
- [x] Test the import rule with the cases of the saved scan in
      `.context/skills-rules-file/decision-5-check/scan.mjs`: an import
      after bold text, after a code span, after an escape, and inside link
      brackets. Check the written text with Claude's own parser, as that
      scan does, and confirm that no import stays live.
- [x] Warn in the runner log when a home rules file exists while an org
      rules file loads.
- [x] Rewrite the reason in `docs/protocol/skill-sources.md` that says the
      runner starts Claude with the project settings only. The runner
      keeps the user folder of Claude without skills.
- [x] Give the file to Claude with the `user` source and
      `cleanupPeriodDays`, as the design says.
- [x] Join `~/.codex/AGENTS.md` to the org file for Codex, as the design
      says for decision 4. Add tests for the join, its order, and a home
      file without an org file.
- [x] Add tests for the path checks, the size warning, the Claude folder,
      and the Codex homes.
- [x] Update the runner, cnd-runner, and interface READMEs.

## Milestone 6: Skills section

Tags: ui

Depends on: 1, 4

- [x] Add the Rules file field, its suggestion, and its notices to
      `src/shell/settings/SkillsSection.tsx`, and the read-only row to
      `src/members/SkillsSection.tsx`, which this milestone split from
      `src/members/ComputerSections.tsx`, as the mockups show.
- [x] Move `docs/mockups/src/components/settings/skillsRulesFileCopy.ts`
      and the rules file part to `src/ui/components/settings/`.
- [x] Use the timing words of the design in the repository hint, and the
      private notice words for a saved path.
- [x] Add tests for the field and the notices.
- [x] Check the section in a browser. Save a screenshot under
      `.context/skills-rules-file/`. The screenshots and the comparison
      with the mockups are in `.context/skills-rules-file/ui/`.

## Milestone 7: Verification, commit, review, and pull request

Depends on: every other milestone

- [ ] Run the targeted tests, the Rust checks, and the complete gate named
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
      design calls of this plan with their dates, a permalink to this plan,
      and the follow-up items that the change adds.

## Post-merge follow-up (non-blocking)

- [ ] In a deployed workspace of an org with Firna-AI/skills, save
      `global/AGENTS.md`. Start a new workspace. Confirm that a Claude
      session and a Codex session each follow the rules.
