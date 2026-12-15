# Org skills: the list of skills

This doc holds the requirements and the decisions in force for the list of
skills in the Skills section of the org settings. It covers the lookup of
the saved repository on GitHub, the list that it gives, and the notices in
place of the list. It also covers the suggestion and the notices of the
rules file. It belongs to [Org skills](org-skills.md), which gives the
terms. A skills decision number names a decision of the change that adds
the skills repository, as that doc says. A rules file decision number
names a decision of the change that adds the
[rules file](org-skills-rules-file.md), as that doc says. A decision
number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. The
[mockup catalogue](../mockups/catalogue.md) draws the list and its notices
under `app/org-settings/cloud-computer/skills`. It draws the suggestion
and the notices of the rules file under
`app/org-settings/cloud-computer/skills/rules-file`.

## The list of skills

- The Skills section looks up the saved repository on GitHub, and lists
  the skills that it finds (skills decision 7 H).
- The lookup runs at each Save and at each load of the section. Nothing
  stores its list. Reason: the list then follows the repository, as the
  copies do.
- The list and its notices belong to the saved repository. Text in the
  field that is not saved changes neither of them.
- The lookup reads the default branch of the repository with the GitHub
  sign-in of the member who views the section, as
  [The skills repository](github-tokens.md#the-skills-repository) says.
- The lookup finds the skill folders by the rule of
  [What loads](org-skills.md#what-loads). So the list names the skill
  folders of the newest commit.
- The list gives the number of skills, then the name of each skill folder,
  in name order. It gives no descriptions. Reason: each description needs
  one more request to GitHub.
- A repository that is private, not found, or without skills gives a
  notice in place of the list. Save still stores the repository. Reason: a
  refusal at Save is a new rejection, and the user did not ask for one.
- The notice of a private repository says that agents get no skills from
  it. While a path of a rules file is saved, it says that agents get no
  skills or rules from it.
- The notice of a repository that is not found says that GitHub has no
  public repository with this name. Reason: GitHub also answers "not
  found" for a private repository that the sign-in of the viewer cannot
  see.
- Save removes spaces and line breaks at the start and the end of the
  text. Reason: a pasted link often carries them.
- Text that is neither `owner/name` nor a link from GitHub is saved as
  typed. It gives the notice of a repository that is not found, and the
  agents get no skills from it. Reason: a refusal at Save is a new
  rejection.
- A viewer whose GitHub sign-in expired gets the app's sign-in error in
  place of the list, not the notice of a failed lookup.
- The notice of a repository without skills says where the agents look
  for skill folders.
- When GitHub cuts the file tree short, the list gives the skills of the
  part that GitHub sends. A note says that the list can be incomplete, and
  that agents still get all of the skills.
- A cut tree without a skill gives only that note, not the notice of a
  repository without skills. Reason: its skills can lie after the cut, and
  the copy holds the whole repository.
- A lookup that fails, such as in a GitHub outage, gives the notice that
  the app shows for each part that did not load. Its title is "The list of
  skills did not load", and it has Try again. Try again loads the section
  again. The saved repository stays. Reason: the Cloud computer tab shows
  each failed load in this way.
- Members see the list and each notice too. Reason: the lookup runs for
  each viewer. So a member whose agents get no skills learns why, as with
  the
  [repository notice](org-image-repositories.md#the-repository-notice)
  of decision 241.
- The notices of a private repository and of a repository that is not
  found say what an admin can do. A member reads that an admin can act. In
  a suspended org, these notices name no action. The other notices read
  the same for each viewer.
- These ways were rejected (skills decision 7):
  - No sign in the app, with each warning only in the runner log. Admins
    then believe that agents have skills that they do not have.
  - A Save that refuses a repository that GitHub does not find. It is a
    new rejection.
  - A field that lists the repositories that the admin's sign-in reaches,
    as the Repositories tab does. Such a list is slow for many
    installations of the GitHub App.

## The rules file in the lookup

- The lookup also checks the rules file, in the same file tree. It sends
  no other request to GitHub.
- While the Rules file field is empty, and the tree holds
  `global/AGENTS.md`, the field suggests that path (rules file decision
  2 C).
- The suggestion is one line under the hint of the field, with the action
  Use this file. The action only fills the field. Nothing loads until
  Save.
- The suggestion is no notice. Reason: it shows at each load while the
  field is empty, and an org that does not want the file cannot dismiss
  it.
- The lookup suggests only `global/AGENTS.md`. It never suggests an
  `AGENTS.md` or a `CLAUDE.md` at the top of the repository. Reason: such
  a file of a skills repository usually holds the rules for work on that
  repository.
- Only an admin sees the suggestion. A member and everyone in a suspended
  org see none. Reason: only an admin can act on it, and nothing loads
  from it.
- The suggestion belongs to the saved repository. Another repository in
  the field hides it until Save.
- The section shows whether the tree holds a file at the saved path. A
  path that names no entry of the tree, or names a folder, gives the
  notice that the file was not found. Its title names the path.
- That notice says that agents get no rules from the path. It then says
  what an admin can do: check the path, then save. A member reads that an
  admin can check the path. In a suspended org, the notice names no
  action.
- A link of the tree counts as found, with no size notice. Reason: the
  tree gives the size of the link, not of its target.
- Risk: a link whose target is no file of the copy gives no notice, and
  the agents still get no rules from it. Only the runner log warns.
- A file over 32 KiB gives a notice that agents still follow all of it,
  but that it takes up context in every session. Its title gives the size
  as 32 KB, as the app writes sizes. The notice reads the same for each
  viewer, because it names no action.
- The notices of the rules file belong to the saved path. Text in the
  field that is not saved changes none of them. They come first among the
  results of the lookup.
- When GitHub cuts the file tree short, the section shows no notice of the
  rules file and no suggestion. Reason: the file can lie after the cut, as
  skills can.
