# Org skills: the rules file

Status: the org rules file of Antigravity is not built yet. [The `agy` check milestone](../../plans/antigravity-agent.md#milestone-3-check-agy-in-a-sandbox) names the rules file that `agy` loads, and [the runner milestone](../../plans/antigravity-agent.md#milestone-5-the-runner-and-the-sdk-helper) builds it.

This doc holds the requirements and the decisions in force for the rules
file of the skills repository. An admin can name one file of the
repository, and the agents of every workspace of the org follow it in
each session. The doc covers the field in the Skills section and its
saves. It also covers the file that loads, its imports, and how each agent
gets it, with the other rules files of the cloud computer. It belongs to
[Org skills](org-skills.md), which gives the other terms. A decision
number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. A skills
decision number names a decision of the change that adds the skills
repository, as [Org skills](org-skills.md) says. A rules file decision
number names the dated record of one decision of the change that adds the
rules file. An example is rules file decision 2 C. Its plan keeps these
records while the change is open. Its pull request keeps them after the
merge. The [mockup catalogue](../mockups/catalogue.md) draws the field at
`app/org-settings/cloud-computer/skills/rules-file` and its child pages.

## Terms

- **Org rules file:** the file of the skills repository whose path an
  admin saves in the Skills section.
- **Repository rules:** the `AGENTS.md` and `CLAUDE.md` files of the
  workspace's own repository.
- **Home rules file:** a rules file of the cloud computer outside the
  repository folder, other than the org rules file. Examples are
  `~/.claude/CLAUDE.md` and `~/.codex/AGENTS.md`.
- **Import:** an `@` and a path in the text of a Claude rules file, such
  as `@testing.md`. Claude adds the text of the named file to its rules,
  with the imports of that file.

## The rules file

- An admin can name one rules file of the skills repository, by its path
  in the repository (rules file decision 2 C). The agents of every
  workspace of the org then follow that file in each session.
- Nothing loads until an admin saves a path. The lookup only suggests a
  file, as
  [The rules file in the lookup](org-skills-list.md#the-rules-file-in-the-lookup)
  says.
- Reason: no agent of the org then changes without the choice of an
  admin. A repository that keeps its rules in `global/AGENTS.md`, such as
  `Firna-AI/skills`, still needs only one Save.
- These ways were rejected (rules file decision 2):
  - A file that loads whenever the repository holds `global/AGENTS.md`,
    with no setting. A repository that adds the file later then changes
    every agent of the org without an admin.
  - A path field whose empty value loads a `global/AGENTS.md` that the
    lookup finds. It has the same problem.
  - A file that loads only while an admin trusts the repository. It links
    two separate risks, and an admin must turn on trust for plain text.
- The org rules file loads with either trust choice. Reason: it holds
  plain text, and its imports reach no file outside the copy, as
  [Imports](#imports) says.
- Risk: the org rules file steers the agents of every workspace of the
  org. Each person who can push to the skills repository can change it
  within minutes.
- Risk: until an admin saves a path, a skill that relies on a rules file
  outside its folder works without those rules. For example, the skills
  of `Firna-AI/skills` rely on its `global/AGENTS.md`.

## The field

- The Skills section holds the field Rules file under the Repository
  field. The trust switch follows it.
- The field shows only while the Repository field names a repository, as
  `owner/name` or as a link from GitHub. Reason: a path belongs to one
  repository, as a trust choice does.
- Saved text that names no repository has no rules file, also with a
  saved path.
- The hint under the field says that the agents in every workspace follow
  the file. Then it says that a change applies at the next start or
  resume of each cloud computer. The hint of the Repository field uses the
  same words for when a change applies.
- Only an admin changes the path, as for the repository. Reason: the file
  changes the work of every agent of the org, as the repository does.
- A member who is not an admin sees the saved path as text, with the term
  Rules file. In a suspended org, every member sees it in this way, also
  an admin. Without a saved path, the read-only section shows no such row.
- A changed path applies at the next start of each cloud computer, also
  at a resume, as a changed repository does. Reason: the cloud computer
  then needs no new call to the Worker, as
  [The Skills section](org-skills.md#the-skills-section) says.
- A Save changes no running cloud computer. Restart in the workspace
  header and an update of the [sandbox software](sandbox-software.md#updates)
  keep the path of its start.

## Save

- The Rules file field joins the draft of the Repository field and the
  trust switch. Save repository saves all three in one request, as
  [Save](org-skills-trust.md#save) says for the field and the switch.
- Save removes spaces and line breaks at the start and the end of the
  path, and a `./` at its start. It stores the rest as typed.
- A Save of an empty field removes the path.
- Save adds no new rejection for the path. The path gets only the checks
  of each text field of the settings. A path that names no file of the
  copy gives a notice, and the agents get no rules from it.
- Reason: a refusal at Save is a new rejection, and the user did not ask
  for one.
- A change of the repository in the draft empties the field. The hint of
  the empty field then first says that a new repository starts without a
  rules file.
- A Save that removes the repository, or names another repository, clears
  the path. Only a path in the same Save becomes the rules file of the
  new repository.
- A link to the same repository, or its name in another letter case,
  keeps the path. Reason: two names match without regard to letter case,
  as for [the trusted repository](org-skills-trust.md#the-trusted-repository).
- A request that sends no path keeps the saved path, unless it names
  another repository. So an older app keeps the path when it saves a
  script, an env var, or the same repository.
- A path never stays with another repository, also after a Save by an
  older Worker that does not know the path.

## The file that loads

- The runner loads the org rules file from the current copy of the
  repository. [The copy](org-skills-copy.md#the-copy) states when a new
  commit of the file reaches the agents.
- The runner loads only a relative path to a regular file of UTF-8 text
  inside the copy. A link counts when its target is such a file inside
  the copy.
- For any other path, a missing file, or a failed read, the runner writes
  a warning to its log. The agents then get no rules from the file. No
  start and no turn fails.
- Reason: the agents can work without the rules, as without the skills.
  So the runner warns and continues, as for a failed copy.
- A saved path over 4,096 UTF-8 bytes, or with a NUL character, never
  loads. The runner warns and continues without the org rules file, as
  for any other path that it refuses. Save still keeps the path as typed.
- Reason: no file has such a path, and a very long value would stop the
  start of each cloud computer.
- Sandbox software released before the rules file loads no rules file.
  Updated software reaches each cloud computer by the rules of
  [Updates](sandbox-software.md#updates).

## Size

- Conductive sets no size limit of its own on the org rules file (rules
  file decision 3 A). A file over 32 KiB still loads in full.
- For a file over 32 KiB, the runner writes a warning to its log. The
  Skills section shows a notice, as
  [The rules file in the lookup](org-skills-list.md#the-rules-file-in-the-lookup)
  says.
- Reason: the agents then keep every rule of the file, and the notice
  tells the admin its cost in each session. 32 KiB is the total of rules
  files above which Codex warns.
- A limit of 32 KiB, above which the file does not load, was rejected
  (rules file decision 3). A cut at a limit was rejected too, because the
  rules at its end are then lost without notice.
- In Codex, the repository rules keep their own limit of 32 KiB. The org
  rules file takes none of that room. Reason: the rules file then changes
  nothing in how much of the repository rules Codex loads.

## Imports

- The runner expands the imports of the org rules file before any agent
  gets its text (rules file decision 5 D).
- The runner puts the text of a file inside the copy in place of each
  import of that file. A relative path starts from the folder of the file
  that holds the import, as in Claude.
- The runner expands the imports of that text in the same way. It goes at
  most five files deep, with the saved file as the first, as Claude does.
- A file is not expanded again inside its own expansion. So a loop of
  imports ends.
- Each other import stays in the text as words, and no agent reads its
  file. Examples are an absolute path, a `~/` path, a path that leaves the
  copy, and a name that is no file of the copy.
- Reason: a removal would delete words, such as the name of a person
  after `@`.
- The runner writes a warning to its log for each import that leaves the
  copy. An import that names no file gives no warning, because most such
  imports are mentions.
- So no agent reads a file outside the copy through the org rules file.
  This holds for each form of import that Claude follows.
- Claude, Codex, and Antigravity get the same expanded text. Reason: Codex
  follows no imports, so the expansion gives Codex the text that the
  imports bring.
- Reason for the expansion: Claude follows each import of a rules file of
  its user without approval, also an absolute path. Without the
  expansion, each person who can push to the skills repository could make
  every Claude session read a file of the cloud computer. An example is a
  file of secret values. No tool call in the chat would show the read.
- These ways were rejected (rules file decision 5):
  - Every import, with the risk in the docs. The repository could then
    bring each file that the agents can read into each Claude session.
  - The org rules file in an extra folder of Claude, where Claude itself
    stops each import that leaves the repository folder. The org rules
    then come after the repository rules, and imports inside the copy
    stop working.
  - The removal of each import. Imports inside the copy then stop working
    too.
  - Imports outside the copy while an admin trusts the repository. It
    links the read of local files to the trust of inline commands.
  - A rules file in `~/code/.claude/rules/`. The file then sits among the
    folders of the members, and each Claude that a member starts there
    reads it too.
  - The whole text in one code fence. Nobody knows how well the agents
    then follow the rules.

## How each agent gets it

- Each agent gets the expanded text through its own rules-file feature
  (rules file decision 1 B). Claude gets it as a rules file of its user.
  Codex gets it as the rules file of its home. Antigravity gets it as a
  rules file that `agy` loads. Reason: Google's terms permit rules, as
  [Google's rules](antigravity-sign-in.md#googles-rules) says. This doc
  does not name that file yet.
- Each Codex session uses one runner-owned home across turns and login
  kinds. The runner prepares the session's `AGENTS.md` before it starts
  Codex. The runner keeps the file unchanged until that process exits.
- Each agent reads it before the home rules files and the repository
  rules. Reason: the repository rules then come last, as on a computer
  with a global rules file and a project rules file.
- Reason for a rules file: the org writes the file to load in this way.
  Most Claude subagents get it, and it follows the same commit of the
  copy as the skills.
- The text in the agent instructions of each new session was rejected
  (rules file decision 1). Claude subagents get no agent instructions. A
  session that starts before the first copy ends would miss the rules for
  its whole life. The rules would also stay fixed for a session, while
  the skills update at each turn.
- [The rules file of the skills repository](agent-instructions-delivery.md#the-rules-file-of-the-skills-repository)
  says why the agent instructions take another way.
- A Codex subagent gets the org rules file too.
- Risk: a Claude subagent of a kind that reads no rules files works
  without the org rules. Explore and Plan are such kinds.
- An org rules file that is added or changed during a session reaches the
  session at its next turn. Claude then gets the new text after the
  repository rules, for the rest of the session. Codex gets all of its
  rules again, with the org rules first.

## Home rules files

- Each agent follows the org rules file and the home rules files of the
  cloud computer (rules file decision 4 A). The org rules file comes
  first, then the home rules files, then the repository rules.
- Reason: the agents can use the org rules alongside the rules that
  members already have in their cloud computer.
- Claude reads its home rules files, such as `~/.claude/CLAUDE.md`, as it
  does without an org rules file.
- If `~/.conductive/claude/CLAUDE.md` lacks the runner's marker, the
  runner keeps that file, logs a warning, and skips the org rules for
  that Claude turn.
- Codex gets the org rules, then `~/.codex/AGENTS.md`, then the rules from
  `~/.conductive/codex` in one file. In `~/.conductive/codex`,
  `AGENTS.override.md` takes the place of `AGENTS.md` when it exists.
  The home rules also load without an org rules file.
- Codex joins each distinct text once after org imports expand. Claude
  gets one copy when `~/.claude/CLAUDE.md` has the same text as the
  expanded org rules. An old manual install can link the same file, and
  a second copy costs context in each turn.
- A new or changed home rules file reaches each session at its next
  turn. Claude also reads its rules files again after compaction, so a
  change can reach a running Claude session then.
- While an org rules file loads, the runner writes a warning to its log
  when a home rules file exists. Reason: such a file can hold an old copy
  of shared rules, as the risk below says.
- These ways were rejected (rules file decision 4):
  - The org rules file in place of `~/.claude/CLAUDE.md` only. A file that
    someone put there on purpose then stops loading, and the other home
    rules files still load.
  - The home rules file in place of the org rules file. The two agents
    then follow different rules, and an org update never reaches Claude
    in such a cloud computer.
  - The org rules file in place of every home rules file. A file that
    someone put there on purpose then stops loading while the org has a
    rules file.
  - A switch of the admin between these ways. It adds a setting for a
    rare case.
  - A rules file for each member, in place of the org rules file or
    beside it. A session takes messages from several members. Skills
    decision 2 A rejected a choice of each member for the same reason.
- Risk: an old manual install of a skills repository can leave a home
  rules file that never updates. The agents then get old and new rules
  together. The public guide tells admins to remove such a copy.
