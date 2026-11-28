# Skills in the New workspace message

Status: Active. On branch `calummoore/check-skills-in-workspace-settings-p7ht`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

In the composer of a workspace chat, `/` lists the skills that the cloud
computer of the workspace reported, and a pick adds a skill chip. The
composers of New workspace, the page and the dialog, have no list,
because no cloud computer exists before the first message. On
2026-11-27, Cal asked that skills work in the New workspace message when
they are defined in the settings: the skills repository of the Skills
section of the Cloud computer tab.

The chosen approach: the Worker stores the list of org skills that the
Skills section already finds on GitHub, keeps it fresh, and New workspace
reads it. A new cloud computer without a copy of the skills repository
waits for its first copy before its first skills report and its ready
event, so that the first turn gets the skills that New workspace offered.
The change does not cover the skills of the chosen repository itself.
They still show only after the workspace starts.

A New workspace skills decision number, such as New workspace skills
decision 3, names a decision of this change.

Contract owners:

- [Skill mentions](../docs/protocol/skill-mentions.md#the-list) and
  [Skill sources](../docs/protocol/skill-sources.md).
- [Org skills: the list of skills](../docs/protocol/org-skills-list.md),
  [Org skills](../docs/protocol/org-skills.md), and
  [Org skills: the copy](../docs/protocol/org-skills-copy.md).
- [The skills repository](../docs/protocol/github-tokens.md#the-skills-repository).
- The Terms in `src/marketing/terms.ts`, the Privacy page in
  `src/marketing/privacy.ts` and `src/marketing/privacy-skills.ts`, and
  the guides `src/marketing/docs/cloud-computer.md`,
  `src/marketing/docs/security.md`, and `src/marketing/docs/workspaces.md`.
- The [app API README](../worker/app-api/README.md), the
  [migrations README](../migrations/README.md), the
  [runner README](../runner/README.md#org-skills), and the
  [cnd-runner README](../crates/cnd-runner/README.md).

## Decisions

### New workspace skills decision 1: the source of the New workspace list

Answered on 2026-11-27. Cal chose an approach of his own: "can't we store
the skills and refresh them, we already show them in the cloud computer".
The Worker stores the list of the Skills section and refreshes it.

- Root question: which skills can a member pick after `/` in the New
  workspace message, and where does that list come from before the
  workspace exists?
- Options that were not chosen:
  - **A.** One line, "Skills show after the workspace starts", with no
    rows. It does not meet the goal.
  - **B.** The live lookup of the Skills section at each open of the form.
    The stored list of Cal's approach keeps its names, and adds less
    GitHub use and a list that shows at once.
  - **C.** B, with descriptions from each `SKILL.md`. A second copy of
    the naming rules of the runner in the Worker.
  - **D.** The latest skills report of another workspace of the same
    repository. Stale, tied to the branch of that workspace, and empty for
    the first workspace of a repository.
  - **E.** The runners mark the org skills in their reports, and the
    Worker keeps the newest org list. Needs a runner message field, and
    older runners give nothing.
  - **F.** The Worker reads the skill folders of both repositories on
    GitHub by the rules of both agents. The most GitHub requests and two
    copied rule sets.
  - **G.** Added by the options check. The browser reads the file tree of
    the public repository on GitHub with no token at each open. It needs a
    new connection source in the content security policy, and members
    behind one network address share a low GitHub limit.
- Reason: the Skills section already shows this list to every member, so
  a stored copy offers the same names with no runner change.

### New workspace skills decision 2: the first turn can miss the org skills

Answered on 2026-11-28: Cal chose **B**, "only if there is no skill there
already, otherwise it loads in the background".

- Problem: a new cloud computer fetches the copy in the background, and
  no turn waits for it. A first turn that starts before the first copy
  ends gets no org skills, so a skill picked in New workspace does
  nothing.
- **A.** Keep the rule, with a note in the docs and the guide.
- **B, chosen.** On a start with no copy, the runner waits for its first
  fetch before its first skills report and `runner.ready`, for at most 15
  seconds. A start that restores a copy does not wait, and updates it in
  the background, as today. Cost: `runner.ready` also opens the terminal,
  the port previews, and the skill tabs, so they wait as long.
- **C.** The runner waits only at a first turn that names a skill that it
  does not know. The first `/` list of the workspace still lacks the org
  skills.
- **D.** The Worker holds the first turn until the report of the
  workspace names each org skill of the message. It depends on a match of
  names, and folder names can differ.
- **E.** Added by the options check. B, and the startup command starts
  the first copy before the startup script of the org runs, so the wait
  of B seldom runs. It needs a second writer of the copy.
- Reason: the wait happens once for each new cloud computer, only while
  no copy exists, and it needs no match of names. Older runners keep
  today's rule.

### New workspace skills decision 3: when the stored list refreshes

Answered on 2026-11-28: Cal chose **B**.

- **A.** Only the lookups of the Skills section write the list. The list
  can be days old, and an org has none until someone opens the section.
- **B, chosen.** The lookups of the Skills section write the list. Each
  open of a New workspace form also refreshes a list that is missing or
  older than 5 minutes, with the GitHub sign-in of the member who opened
  it.
- **C.** The 15-minute timed job of the Worker refreshes each org. It has
  no member, so it needs a token that no rule allows yet.
- **D.** The runners report the org skills of their copies. Older runners
  give nothing, and the code in one workspace can change the list that
  every member sees.
- **E.** Added by the options check. Each read of the workspace list of
  the org also refreshes a stale stored list, after its answer. It reads
  GitHub for each active org, also when nobody opens New workspace.
- Reason: each GitHub read uses the sign-in of the member who needs the
  list, as each lookup does today. The Terms name the new read, so each
  user accepts the Terms again at the next sign-in.

### New workspace skills decision 4: what the stored list holds

Answered on 2026-11-28: Cal chose **A**.

- **A, chosen.** The lookup answer as the Skills section shows it: the
  folder names, the notice, and the clashes. One list for both agents,
  with no descriptions.
- **B.** Also the name and the description of each skill for each agent,
  from its front matter. The Worker then needs the naming rules of the
  runner and one more read for each `SKILL.md`.
- **C.** Added by the options check. A, and the runner names each org
  skill by its folder name in the view that the agents read. Every list
  then uses one name. It renames such skills in the chat, and older
  runners do not have it.
- Reason: it stores what the Skills section shows. Cost, accepted: the
  rows show no description, and a chip can run nothing in these cases:
  - The front matter of the skill gives another name.
  - Codex runs the message, and the skill has no description, so Codex
    does not load it.
  - Claude runs the message, the skill is manual-only, and its chip does
    not start the text.

### New workspace skills decision 5: secret values in the New workspace list

Answered on 2026-11-28: Cal chose **A**.

- **A, chosen.** The list hides no secret value. The Privacy page and two
  guides narrow their rule to the skill lists of a workspace.
- **B.** At each read, decrypt the secret env vars of the org and hide
  each exact copy of a value in the names.
- **C.** Added by the options check. The Worker hides the values at each
  refresh and stores the hidden list. Each change of an env var deletes
  the stored list.
- Reason: the names are public on GitHub, and the Skills section already
  shows them with no filter.

### New workspace skills decision 6: a stale list in New workspace

Open. The options check found it on 2026-11-28.

- Problem: the text of decision 3 B says that a form with a list older
  than 5 minutes first refreshes it, with a short wait. Cal's answer to
  decision 2 asks for work in the background when skills already exist.
- **A.** The form waits for the refresh, for at most 2 seconds, then
  shows the newest list. Each stale open can wait.
- **B.** The form shows the stored list at once and the Worker refreshes
  it after the answer. The next open gets the new list. A list can then
  be one open older than 5 minutes.
- Recommendation: B. The list shows at once, and the merge queue list
  uses the same pattern in `worker/app-api/list-queue-refresh.ts`.

## Design calls

Each call is mine, made on 2026-11-28 under the decision test. Each one
changes no requirement that the decisions above leave open.

1. A new D1 table `org_skills_lists` holds one row for each org, with an
   org reference that cascades. Reason: any member's read writes it,
   while `settings` holds admin choices behind a compare-and-swap. The
   cascade keeps the org purge of the previous Worker working.
2. The row holds the repository that it was read from, the time of the
   read, and the lookup answer as versioned JSON. It holds no user ID and
   no token. Reason: no personal data, and decision 4 B can follow with
   no migration.
3. A trigger on `settings.skills_repository` deletes the row when the
   saved repository changes, as the trust trigger does. Reason: a Save of
   the previous Worker then clears it too.
4. A refresh writes only while the saved repository still matches, and
   only when no newer read has written. Reason: a slow read that started
   before a Save must not win.
5. A failed refresh keeps the last good list. An answer with the notice
   of a private or missing repository replaces it. Reason: a failed copy
   keeps the last good copy, and those notices mean that agents get no
   skills.
6. A claim lets one refresh run for each org at a time. A missing list
   makes the form wait for the lookup, for at most 5 seconds. What the
   form does with a list older than 5 minutes is open, as New workspace
   skills decision 6.
7. The read route checks membership as the lookup does. The lookup reply
   keeps its shape. Reason: the Skills section, the view of a member, and
   older Mac apps keep working.
8. The row keeps at most 200 names in name order, and only names that a
   skill text can hold. Reason: each list of a skills report has the same
   limits, and a chip must be a skill text.
9. The New workspace list shows each stored name for both agents, with no
   description. The manual-only rule of Claude does not apply, because
   the list has no front matter. Reason: decision 4 A.
10. The New workspace list reuses "Loading skills…" and "The list of
    skills is unavailable". An org with no skills repository, and a stored
    notice of a private repository, a missing repository, or no skills,
    all show one line that the org has no shared skills. The mockups
    choose its words. A failed read with no stored list shows the
    unavailable line. A cut tree shows its names. Reason: one member's
    sign-in read the notice, and the Skills section explains it.
11. A skill chip in New workspace opens nothing before the workspace
    exists. Reason: a skill tab needs a cloud computer.
12. After the send, the chips of the first message follow the report of
    the new workspace, as for every sent message. Reason: only that
    report knows what the agent got.
13. Both composers of New workspace, the page and the dialog, get the
    list. Each form reads it once when it opens.
14. A skill of the chosen repository with the same name still wins over
    an org skill in the agent. The docs say that such a chip runs the
    skill of the repository. Reason: `docs/protocol/org-skills.md`.
15. The table stays apart from the table of the approved plan
    `plans/org-skills-copy-status.md`, which keeps one row for each
    workspace. The branch that merges second merges in the other.

## Milestone 1: Mockups

Tags: mockup

Depends on: none

The New workspace page and dialog draw the list of `/` with org skills,
its lines, and a skill chip.

- [ ] Add screens to `app/new-workspace`: the list of `/` with org skill
      names and no descriptions, the list with a query, "Loading
      skills…", "The list of skills is unavailable", and an org with no
      org skills.
- [ ] Draw a skill chip in the New workspace message that opens nothing.
- [ ] Draw the list in the dialog of `app/new-workspace/dialog`.
- [ ] Update `docs/mockups/catalogue.md` and the catalogue page of New
      workspace.
- [ ] Run `npm run mockups:check`. Smoke-test the changed pages.
- [ ] Update the design and the TODOs of this plan for each problem that
      the mockups show.

## Milestone 2: Documentation and protocol

Depends on: 1

The protocol docs, the legal pages, the guides, and the READMEs state the
stored list, the New workspace list, and the wait for the first copy.

- [ ] `docs/protocol/skill-mentions.md`: replace "The composers of New
      workspace have no list" with the New workspace list, its rows, its
      lines, its chips, and the secret rule of decision 5.
- [ ] `docs/protocol/skill-sources.md`: add a pointer that New workspace
      uses the stored list.
- [ ] `docs/protocol/org-skills-list.md` and `docs/protocol/org-skills.md`:
      replace "Nothing stores its list" with the stored list, its refresh,
      and its repository rule. Add the term.
- [ ] `docs/protocol/github-tokens.md`: the opener's sign-in, and the
      stored answer that every member reads.
- [ ] `docs/protocol/org-skills-copy.md`: the wait for the first copy of
      decision 2.
- [ ] Read the Terms and the Privacy page in full. Update each sentence
      that restates the lookup, the stored list, the wait, or the secret
      rule. Set the effective dates to the date of the change.
- [ ] Read each public guide in full. Update `cloud-computer.md`,
      `security.md`, and `workspaces.md`.
- [ ] Update `worker/app-api/README.md`, `migrations/README.md`,
      `runner/README.md`, and `crates/cnd-runner/README.md`.
- [ ] Check each relative link of each changed Markdown file.

## Milestone 3: Stored list in the Worker

Depends on: 2. The read route waits for decision 6.

- [ ] Add the migration of `org_skills_lists` with the trigger of design
      call 3. Check it against
      [Keep the previous Worker working](../migrations/README.md#keep-the-previous-worker-working).
- [ ] Write the list at each lookup of the Skills section, with the rules
      of design calls 4, 5, and 8.
- [ ] Add the read route of design calls 6 and 7, and of decision 6, and
      its type in `src/shared/org-settings.ts`.
- [ ] Update the comment of `SkillsLookup` in `src/app/skills-lookup.ts`,
      which says that nothing stores the list.
- [ ] Add the fake GitHub cases to the Worker tests: a fresh list, a
      stale list with its refresh, a missing list, a failed refresh, a
      repository change, a member of another org, and an expired sign-in.
- [ ] Run the targeted tests and `npm run typecheck`.

## Milestone 4: Wait for the first copy in the runner

Depends on: 2

- [ ] In `crates/cnd-runner/src/skills/`, wait for the first update before
      the first skills report when `prepare` restored no copy and a
      repository is set, for at most 15 seconds. Do not wait when a copy
      was restored.
- [ ] Add tests: no copy waits, a restored copy does not wait, the limit
      ends the wait, and no repository does not wait.
- [ ] Run `cargo fmt --all -- --check`,
      `cargo clippy --workspace --all-targets -- -D warnings`, and
      `cargo test --workspace`.

## Milestone 5: The New workspace list

Tags: ui

Depends on: 1, 3

- [ ] Add an app store that reads the stored list once when a form opens.
- [ ] Give the composers of the page and the dialog a skills store, with
      the rows of design call 9, the lines of design call 10, and the
      chips of design call 11.
- [ ] Add the stored list to the fake services of `npm run dev`.
- [ ] Add DOM tests for the rows, the lines, a pick, a pasted skill text,
      and a send that keeps the skill text.
- [ ] Check the page and the dialog in a browser. Save screenshots under
      `.context/new-workspace-skills/`.

## Milestone 6: Verification, commit, review, and pull request

Depends on: every other milestone

- [ ] Run the targeted tests, the complete gate `npm run check`, and the
      Rust checks named in `CLAUDE.md`.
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

- [ ] In production, open New workspace in an org with a skills
      repository, pick an org skill, and check that the first turn runs
      it.
