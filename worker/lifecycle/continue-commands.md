# Continue commands

This page belongs to [Continue](continue.md). It gives the commands that a
Continue job runs in the sandbox: the local-work check, the staged fetch,
and the branch move. [Continue](../../docs/protocol/continue.md) and
[GitHub tokens](../../docs/protocol/github-tokens.md#continue) state the
requirements.

## Local work

`localWorkCommand` in [`local-work.ts`](local-work.ts) is the local-work
check of Continue. Archive runs no such check. It lists each changed file,
also each untracked file, and counts the commits that no remote branch
holds, on every local branch. Each commit counts once. So a commit left on
an earlier branch still shows.

## The fetch

`continueFetchCommand` in [`continue-commands.ts`](continue-commands.ts)
fetches the selected base branch into a bare staging repository under
`/tmp/conductive-continue/`, never into the working repository.

- It runs through the isolated source command: an empty environment,
  absolute programs, no global or system Git config, and hooks off.
- Git gets the fetch ID in its environment. The app's credential helper
  sends it as the turn ID to get the GitHub token of the member who
  pressed Continue. See
  [The git credential sender](git-credentials.md#continue).
- While the fetch runs, code and members with terminal access in the
  cloud computer can read the ID and use it to get the member's GitHub
  token. See
  [Protect agent and GitHub logins](../../src/marketing/docs/security.md#protect-agent-and-github-logins).
- The fetch uses the `get` mode of that helper. So it also works on an
  older image, without the GitHub CLI.
- The scope of that ID opens before the fetch command starts. It closes
  when the fetch ends or fails, at a cancel, and when the object rebuilds.
- Before it starts the fetch or the move, Continue sets the auto-stop
  deadline of the sandbox to the stop time plus 60 seconds, as
  [The stop time](README.md#the-stop-time) says. Each command starts detached, and
  the job keeps its process ID and output offsets for the later steps.

### Local commits

The fetch can reuse the objects of the working repository. GitHub then
sends only the new objects.

- Before the scope opens, the [`check` phase](continue.md#phases) reads
  `HEAD` and `refs/remotes/origin/<base>` of the working repository, and
  the job stores these commits. A command without a member token reads
  them with the isolated Git of `BASE_CHANGE_GIT`, as the local-work check
  runs Git in that repository already.
- The read gives no commits when the working repository has no plain
  `.git/objects` folder, has a `.git/shallow` file, or has its own
  `objects/info/alternates` file. The fetch then downloads the full
  history of the base branch.
- With stored commits, the fetch command writes the objects folder of the
  working repository into `objects/info/alternates` of the stage. It
  stores each commit under `refs/conductive/have/` of the stage. So the
  fetch tells GitHub which commits the stage has.
- The fetch sets `core.alternateRefsCommand=/bin/true`,
  `core.commitGraph=false`, and `core.multiPackIndex=false`. These settings
  keep the network fetch from starting a process in the working repository
  or reading its Git settings, commit graph, or multi-pack index. Git uses
  the member token with the staging repository's settings, as
  [GitHub tokens in the Worker](../../docs/protocol/github-tokens-worker.md#continue)
  requires.
- The reuse attempt has one time limit of 120 seconds. It covers stage
  creation, the alternates file, the saved refs, and the Git fetch. If the
  attempt fails or reaches the limit, the command removes the stage and
  creates a fresh one. The full fetch runs outside that limit.
- The stage depends on the working repository, never the other way. So
  the removal of the stage after the [move](#the-move) loses nothing. A
  broken object of the working repository harms only that repository,
  which the move writes into anyway.
- `baseChangeFetchCommand` in
  [`base-change-commands.ts`](base-change-commands.ts) builds the fetch of
  Continue, of a [moved base](moved-bases.md), of the head sync of the
  merge queue, and of a [repository change](repository-change.md). Only
  Continue passes local commits. The others download the full history.

## The move

`continueMoveCommand` runs in the working repository with no member token
in its environment.

- It checks that the repository is still on the old branch.
- It imports the staged objects with only the local file protocol, then
  creates the new branch from the fetched base with a normal checkout,
  without force, with `--no-track` and `--no-overwrite-ignore`. Changed
  files move with the branch. It runs no reset, clean, or stash, and writes
  no local base branch.
- After the checkout, it points `refs/remotes/origin/HEAD` at the fetched
  base. It sets the `gh-merge-base` Git setting of the new branch to the
  base branch. So the runner compares with that base, as
  [The comparison base](../../runner/file-reports.md#the-comparison-base)
  says. The GitHub CLI also opens a pull request into it by default, as
  [Base branches](../../docs/protocol/base-branches.md#the-base-branch-of-a-workspace)
  requires.
- When the changed files clash with the base, Git refuses. The old branch,
  its files, and its commits stay, and the job ends with 409
  `workspace_continue_failed`.
- An ignored file that the base tracks also makes Git refuse, such as an
  installed file that the base now adds. The bytes of that file stay as
  they were.
- The move keeps the Git text of a failed checkout only in a shell
  variable. It matches that text with fixed Git messages, and ends with
  the status of the message that matches. The isolated command runs Git in
  the C locale, so these messages stay in English.
  - A clash gives status 80: a changed, untracked, or ignored file that
    the checkout would overwrite.
  - An existing `.git/index.lock` gives status 81. Continue never removes
    the lock, because it can belong to another Git command, such as one in
    a terminal of a member.
  - Any other refusal gives status 1.
- A failed write of `origin/HEAD` or of the `gh-merge-base` setting gives
  status 82. This status names a metadata failure, never a clash.
- The move writes no output. So the command journal keeps only its exit
  status, with no Git text, path, or token.
- It removes the staging repository at the end.
