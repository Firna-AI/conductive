# Repository folders

This doc holds the requirements and the decisions in force for the folder
and the shell variable of each repository in a sandbox, for the branches
and the tags of each repository copy, and for the context folder of each
workspace. It belongs to
[Workspaces and sandboxes](workspaces-and-sandboxes.md), which covers the
org image, the startup script, and the start of a workspace. The terms are
those of the [architecture doc](../architecture.md#terms). A decision
number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says.

## Folder names

- A build puts each chosen repository in its own folder, `~/code/<name>`,
  with the name of the repository on GitHub (decision 94). The folder name
  keeps the case, the dots, the underscores, and the hyphens of that name.
- When two chosen repositories have the same name, with case ignored, the
  folder name of each starts with its owner, such as `acme-storefront`.
- A folder name that is still in use gets `-2`, `-3`, and so on, in the
  order of the repository IDs.
- Reason: the mockups and their sample install script put each repository
  at `~/code/<name>`, and Conductor works the same way. The app's internal
  folders, with one variable for each repository, were rejected, because
  they do not match the mockups.

## Folder variables

- Each folder has a shell variable, `CONDUCTIVE_REPOSITORY_<FOLDER>_DIR`.
  `<FOLDER>` is the folder name in uppercase, with an underscore in place
  of each character that is not an ASCII letter, a digit, or an
  underscore.
- A variable name that is already in use gets `_2`, `_3`, and so on before
  `_DIR`, in the same order. Such a collision does not change the folder
  name.
- The install script and the startup script get the folder variable of
  each repository. A workspace also gets `CONDUCTIVE_REPOSITORY_DIR`, with
  the folder of its own repository.
- After a [repository change](repository-change.md),
  `CONDUCTIVE_REPOSITORY_DIR` names the folder of the new repository. Each
  process that starts after the change gets it: a new terminal, each
  command of a later agent turn, and the startup script at its next run.
  A process that already runs keeps its value.
- A repository change changes no folder variable of a repository.
- The sandbox of a build or a refresh gets only the folder variables, which
  hold no secret. Only the Git command that copies a repository gets a read
  token, as [GitHub tokens](tokens-and-secrets.md#github-tokens) says.

## Folders over time

- A refresh keeps the folders and the variables of the org image.
- A build can move a repository folder to a new name. The move keeps every
  file of the folder, also untracked files such as installed dependencies.
- A rename of a repository on GitHub moves its folder at the next build.
  This is the build that the rename starts, or the next build after a
  failed build, as
  [Repository changes on GitHub](repository-changes-on-github.md#folders)
  says.
- A workspace keeps the folders and the variables of the org image that it
  starts from. Each resume, and each restart near day 14 of a stop, uses
  them, also after a later build or a change of the chosen repositories.
- A repository change adds no folder. It moves the workspace to a folder
  that its sandbox already holds.

## Branches and tags of each copy

- The import of each build and each refresh leaves only the default
  branch of GitHub in the copy of each repository. The import leaves no
  other branch of GitHub and no tag.
- When the default branch exists on GitHub, the copy holds the local
  default branch, the remote-tracking branch `origin/<default>`, and
  `origin/HEAD`, which points at `origin/<default>`.
- An empty repository, with no ref on GitHub, gets an unborn default
  branch: `HEAD` names the default branch, and that branch has no commit
  yet. Its copy holds no remote-tracking branch and no `origin/HEAD`.
- The import removes each remote-tracking branch of `origin` other than
  `origin/<default>` and `origin/HEAD`, and each tag, that the folder
  already holds.
- The import also removes each local branch other than the default branch
  when a branch of GitHub holds the last commit of that local branch. A
  local branch other than the default branch with a commit that GitHub
  does not hold stays.
- Reason: [Local work](continue.md#local-work) counts the commits that no
  remote branch holds, on every local branch. A local branch without its
  remote-tracking branch, such as a former default branch, would then
  count its published commits as not pushed.
- The install script of a build sees the same copy, with only the default
  branch and no tag.
- The fetch rule of `origin` still names every branch of GitHub. So a
  plain `git fetch` with GitHub access, such as a fetch that an agent runs
  in its turn, gets the other branches, and the tags in the history that
  it fetches. A fetch with `--tags`, such as `git fetch origin --tags`,
  gets the same branches and every tag of GitHub, also a tag on a commit
  that no branch holds.
  [Git and the GitHub CLI](github-tokens.md#git-and-the-github-cli) says
  when Git has GitHub access.
- A new workspace holds the refs of the org image that it starts from,
  plus its start branch and its base branch. The start fetches these two
  branches with no tags, as
  [The branch and the name](create-a-workspace.md#the-branch-and-the-name)
  says. A workspace from an older org image can hold more branches and
  tags.
- Reason: the fetch step of a new workspace then reads a few refs, not
  hundreds. On a new sandbox on Boat, each read of a ref can wait for
  files that the
  [background restore of the disk](terminal-shell.md#the-shell) has not
  downloaded yet. The user chose this on 15 December 2026.
- These ways were rejected:
  - A read of the Git programs and the Git files right after the start.
    Its gain on the fetch is not proven.
  - A restore order for the first files, which the provider sets. It
    depends on the provider.

## The context folder

- Each workspace has a context folder, `.context`, at the top of the
  folder of its own repository (decision 243). Git ignores it. Agents keep
  notes, screenshots, and files for other sessions of the workspace there.
- After a repository change, the context folder of the workspace is the
  one in the new folder. The change copies the context folder of the old
  folder there, as
  [The context folder](repository-change.md#the-context-folder) in
  Repository change says.
- Its attachments folder, `.context/attachments/`, holds the attached
  files of each message, as
  [Attachments](messages-and-attachments.md#attachments) says
  (decision 242).
- Reason: notes and attached files stay next to the code and out of
  Changes, as in Conductor. One owner, the runner, keeps the folder, its
  rule, and the text that names it to the agents.
- At each start, the runner adds the rule `/.context/` to the local
  exclude file of the repository, such as `.git/info/exclude`. Then it
  makes the context folder and the attachments folder, when they do not
  exist. Reason: the user that runs the agents then owns both folders.
- The runner does both before it reports the files of the workspace. So
  Changes lists no file of the folder that the repository does not track.
- All files lists the files of the folder, also each file that Git
  ignores, such as an attached file. It shows no change mark on such a
  file. So `@` mentions can name these files too, as
  [File mentions](file-mentions.md) says. Reason: agents leave notes and
  screenshots there for the members, who then need no terminal to open
  them. A separate list for the folder beside All files was rejected,
  because it needs a second report and a second view for the same files.
- The tree report keeps the entries of the folder within its limit, as
  [Which entries stay](file-reports.md#which-entries-stay) says.
- So in a large repository, All files and the list of `@` can leave out
  some files of the folder.
- The exclude file holds the rule once, also after many starts. The rule
  covers only the folder at the top of the repository. A `.context` folder
  deeper in the repository stays visible to Git.
- When a step fails, the runner warns and continues its start.
- Git keeps tracking each file in `.context/` that the repository already
  tracks. It ignores only the other files there.
- The runner leaves a file or a link named `.context` alone. Such a
  workspace cannot take attached files. The turn of each message with
  files fails and names the cause. Reason: such a repository is rare, and
  a second place for the files doubles the path rules.
- A command that deletes ignored files, such as `git clean -fdx`, deletes
  the folder with its notes and attached files. A later message with such
  a file then fails and names it, as
  [Later messages](attachment-transfers.md#later-messages) says. Reason:
  Conductor has the same limit, and the failure names each lost file.
- A cloud computer with an older runner gets no rule and no folder at its
  start. Its agents are not told about the folder. Its All files lists no
  file of the folder that Git ignores. An update gives it a newer runner at
  a later start, as [The agent runner](agent-runner.md#the-agent-runner)
  says.
- These ways were rejected:
  - A `.context/` line in the `.gitignore` of each repository. It adds a
    tracked change on every branch.
  - A rule that the build of the org image writes. It does not come back
    after an agent removes it.
  - A global Git ignore file. It covers every repository of the cloud
    computer, and it can clash with an ignore file of the org.
  - A `.gitignore` with `*` as the only rule for the whole folder. It stops
    working when an agent makes the folder again, and it can replace a
    tracked file.
  - Instructions that tell each agent to add the rule. One skipped step
    puts notes in Changes.
  - A notes folder outside the repository folder. Notes and attached files
    then live in two places.
  - A step of the Worker's start command. A defect in it can fail each
    start, and an older runner still does not name the folder.
