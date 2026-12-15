# Org image keeps only the default branch

Status: Active. On branch `calummoore/start-speed-image-keeps-only-the-default-rxc7`, no pull request yet. The pull request that completes the work deletes this plan, as the `plans` skill says.

The fetch step of a new workspace on Boat waits for files that the lazy
restore has not downloaded yet. On 14 December 2026, a test on a new Boat
cloud computer timed the local parts of that step at about 10.2 s cold. Of
that time, 3.8 s was the ref walk and the connectivity check over the 410
refs of one repository. Another repository has 580 refs. The refs are there
because the org image holds every branch and every tag of each repository.
The follow-up item `plans/follow-ups/fetch-waits-on-lazy-first-reads.md` of
pull request #748 gives the measurement and the options.

Decision, 15 December 2026: Cal chose option B of that item, in the parent
workspace "cloud startup slow" (branch `calummoore/cloud-startup-slow-mkap`,
pull request #748). The image import keeps only the default-branch ref of
each repository, and no tags. Members lose the other remote branches and the
tags until their next fetch. Each other option stays rejected:

- A: read the git and `conductive` programs and the git files of each
  repository in parallel, as the first command after ready. Cal rejected a
  read-ahead of git files for now on 14 December 2026, and its gain on the
  real fetch is not proven.
- C: ask Boat to restore a priority list of files first. It depends on the
  provider, and its effort is Large.
- Left out by the item: a wait for `hydrated`, because hydration ended 197 s
  after ready, and no change, because it fails the goal.

This change does not cover the `git ls-remote origin` of the fetch step,
which still lists every ref of GitHub, or the other lazy reads of that step.

Contract owners:

- [Org image](../docs/protocol/org-image.md#the-org-image).
- [Branches and tags of each copy](../docs/protocol/repository-folders.md#branches-and-tags-of-each-copy).
- [Create a workspace](../docs/protocol/create-a-workspace.md#the-branch-and-the-name).
- The lifecycle notes [Repository layout](../worker/lifecycle/repository-layout.md#the-source-loader)
  and [The default branch at a create](../worker/lifecycle/default-branch.md).

## Design

1. The import step of an image job, `finalizeSourceCommand` in
   `worker/lifecycle/image-sources/native-command.ts`, runs after GitHub
   confirms the revocation of the clone token. It changes so:
   - Before the fetch, it deletes in one ref transaction each ref under
     `refs/remotes/origin/`, except `refs/remotes/origin/HEAD` and
     `refs/remotes/origin/<default>`, and each ref under `refs/tags/`. So a
     build or a refresh that starts from an earlier image with every branch
     removes the old remote branches and tags. The delete never follows the
     `origin/HEAD` symbolic ref.
   - When the staging clone holds `refs/heads/<default>`, it fetches only
     `+refs/heads/<default>:refs/remotes/origin/<default>` from the staging
     clone, with `--no-tags`. It then points `refs/remotes/origin/HEAD` at
     that ref and checks out the default branch, as before.
   - Otherwise it keeps the two paths of today: an empty repository gets an
     unborn default branch, and a repository with refs but not that branch
     fails.
   - It keeps `remote.origin.url`, the fetch rule
     `+refs/heads/*:refs/remotes/origin/*`, and the upstream of the default
     branch. So a member's own `git fetch` still gets every branch, and the
     tags that point into the fetched history.
2. The fetch step of a create, `fetchBranchCommand` in
   `worker/lifecycle/fetch-branch-command.ts`, fetches the start branch and
   a different base branch with `--no-tags`. Reason: a fetch with an
   explicit refspec follows each tag whose commit is already local. On an
   image with no tags, each create would then download and write every tag
   of the default-branch history. Evidence:
   `.context/image-default-branch-only/git-tag-follow-evidence.md`.

### Design calls

Each call is mine, from 15 December 2026.

- The clone with the token stays a full bare clone. Reason: a clone of one
  named branch fails on an empty repository, so the import could no longer
  tell an empty repository from a missing default branch. The token command
  also stays as reviewed, and the import deletes the staging clone.
  Alternative: `git clone --single-branch --branch <default> --no-tags`,
  which downloads less in each build and refresh.
- Local branches and refs outside `refs/remotes/origin/` and `refs/tags/`
  stay, such as a branch that an install script made. Reason: the image job
  does not write them, and a delete could remove work of an install script.
- Replaced on 15 December 2026, by review finding 2: the import also
  deletes each local branch other than the default whose last commit a
  branch of the staging clone holds. A local branch with a commit that
  GitHub lacks stays, and refs of other remotes stay. Reason: without its
  remote-tracking branch, a kept local branch, such as a former default,
  made the local-work count of each new workspace count published commits
  as unpushed. The delete loses no commit. The earlier call failed for the
  former default, which an earlier import made.
- Review round 2 made this delete an open decision for the user, on 15
  December 2026: it breaks a linked worktree of an install script, and it
  deletes published branches that `origin/main` keeps
  (`plans/follow-ups/image-local-branch-policy.md`). Until the answer, the
  code stays as the call above says. The count of a kept branch on top of
  a published branch waits after the merge
  (`plans/follow-ups/image-commits-count-as-local-work.md`).
- Every tag goes, also a tag that an install script made. Reason: the
  import already pruned each tag that GitHub did not hold, and the goal is
  no tags.
- The install script of a build sees the same copy, with only the default
  branch and no tag. Reason: option B makes the image fetch keep only that
  branch, and the install script runs after the import. Risk: an install
  script that needs a tag, such as `git describe --tags` with no fallback,
  fails its build. The install script has no GitHub token to fetch tags of
  a private repository. The pull request names this risk. Review finding 1
  made this an open decision for the user, on 15 December 2026:
  `plans/follow-ups/install-script-refs-before-save.md`. Until the answer,
  the code stays as this call says.
- The fetch step puts `--no-tags` after the refspec. Reason: two tests find
  the fetch of the create by its text, `git fetch origin '+refs/heads/...'`,
  and Git reads an option after the refspec. The native test of the step
  fails without the option.
- The first native import test checks the refs of the first build with a
  soft assertion. Reason: the test then also reaches and reports the refs
  after the refresh.

### Checked paths

Each path that reads a branch or a tag that the image no longer holds
fetches it first. None needs a change.

- A create from the default branch or from another start or base branch:
  the fetch step fetches the start branch, and a different base branch,
  into `refs/remotes/origin/<branch>`. The branch step uses that ref, or the
  head commit of a pull request run when the computer holds it. Otherwise a
  pull request run starts at the newest head, as
  [The branch of a pull request run](../docs/protocol/base-branches.md#the-branch-of-a-pull-request-run)
  requires.
- The startup step sets the base settings only when
  `refs/remotes/origin/<base>` exists.
- Continue, a base move, the move of a running computer to a new default
  branch, the base moves of the merge queue, and a repository change: each
  fetches its base branch from GitHub into a staging repository, then into
  `refs/remotes/origin/<base>`, with `--no-tags`.
- The runner compares with `refs/remotes/origin/<gh-merge-base>`, which the
  fetch step writes, or else with the local branch. The count of commits
  that no remote branch holds stays the same in a new workspace, because
  each local branch starts at a fetched commit. Review finding 2 showed
  that this failed for a local branch that an earlier import kept, such as
  a former default branch. The import now deletes each such branch when
  GitHub holds its last commit.
- A retained create resumes on its own computer, which holds the refs of
  its fetch step. A retained create on a new computer would skip the fetch
  step, but only an archive purge detaches the computer of such a create,
  and a purged archive does not restore.

## Milestone 1: Documentation and protocol

Depends on: none

The protocol docs state the new copy and the fetch step, with the decision.
The lifecycle notes state the new import and fetch commands.

- [x] Update [Org image](../docs/protocol/org-image.md#the-org-image) with
      the refs of each repository copy, the removal of older refs at a
      build or a refresh, the fetch rule that stays, the decision, and the
      rejected options. The full rules went to the new section
      [Branches and tags of each copy](../docs/protocol/repository-folders.md#branches-and-tags-of-each-copy),
      so that `org-image.md` stays near 250 lines.
- [x] Update [Create a workspace](../docs/protocol/create-a-workspace.md#the-branch-and-the-name)
      with the fetch of only the start and base branches, with no tags.
- [x] Update the Refresh term of the [architecture doc](../docs/architecture.md#terms)
      when it no longer matches.
- [x] Read both legal pages and every public guide in full. Update each
      sentence that restates a changed fact. Tell members how to get the
      other branches and the tags. No legal sentence restates a changed
      fact. The guides `cloud-computer.md` and `workspaces.md` changed.
- [x] Update [Repository layout](../worker/lifecycle/repository-layout.md#the-source-loader)
      and [The default branch at a create](../worker/lifecycle/default-branch.md).

## Milestone 2: The import keeps only the default branch

Depends on: none

The import step and the fetch step of a create change as the design says,
with tests that fail without the change.

- [x] Change `finalizeSourceCommand` as design item 1 says.
- [x] Add `--no-tags` to the fetch of `fetchBranchCommand`.
- [x] Test with native Git that a first build and a refresh from an older
      image hold only the default-branch refs, a kept local branch, the
      fetch rule, and no tag.
- [x] Test with native Git that the fetch step of a create writes no tag.
- [x] See each new assertion fail without the change, then run the
      targeted tests, the typecheck, the lint, and the format check.
      Evidence: `.context/image-default-branch-only/milestone-2/verification.txt`.
- [x] Update the test lists of the two lifecycle notes, and the old test
      title in `plans/follow-ups/worker-suite-timeouts.md`, to the new
      test names.
- [x] Run the import command on a copy of this repository, with every
      branch and tag, as a smoke test. Save the result under
      `.context/image-default-branch-only/`. Evidence: `smoke-result.md`
      and `measure-result.md` in that folder.

## Milestone 3: Verification, commit, review, and pull request

Depends on: 1, 2

- [ ] Run `npm --prefix desktop ci` and `npm ci --prefix runner`, then the
      complete gate `npm run check`.
- [ ] Commit with Conventional Commits and push the branch.
- [ ] Review the complete diff against `origin/main` with the
      `implementation-review` skill after the push. Report the findings,
      then apply the fix rule: fix the `fix now` findings, record
      follow-up items under `plans/follow-ups/` for the rest, re-review
      once, and report.
- [ ] When pull request #748 has merged into `main`, merge `main` and
      delete `plans/follow-ups/fetch-waits-on-lazy-first-reads.md`.
- [ ] Delete this plan when the `plans` skill says, under "Deleting the
      plan".
- [ ] Open the pull request into `main` with `gh pr create --base main`,
      as the `finish-work` skill says. Its description gives the decision,
      the design calls with their dates, the install script risk, and a
      permalink to this plan. Watch its CI to the end.

## Post-merge follow-up (non-blocking)

- [ ] After the next refresh of a Boat org image, compare the fetch step of
      new workspaces in the job step records with the median of 11 s and
      the p90 of 27 s from 7 to 14 December 2026.
