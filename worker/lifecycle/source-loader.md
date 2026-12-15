# The source loader

This guide belongs to the [workspace lifecycle README](README.md). It says
how an image build or a refresh loads each chosen repository into the
folders of the build sandbox: the memory budget, the read tokens and their
revocation, the clone and finalization commands, the credential route, and
the cleanup after a failure.
[Repository layout](repository-layout.md) gives the folder map, the folder
moves, and the older layout.

`createGitHubImageSourceMaterializer` in [`image-sources/materialize.ts`](image-sources/materialize.ts)
loads the repositories into the folders of the job's map, as the required
`prepareSources` of `ImageRuntime`. Each call reads its state from D1, and
polls and starts commands through `input.commands`, a [`SourceCommandPort`](image-sources/source-commands.ts)
with only `start` and `status`. One `image_source_jobs` row for each repository
and one `image_source_runs` row for each job hold the state. Neither table
has a cascading key, so each encrypted token stays owned until its revocation.

Each call polls the active commands concurrently and saves every result before
it starts more work. It reserves the available memory for the next commands,
then starts those commands concurrently. A transient poll or start error waits
for the other calls to save their results before it reaches the retry handler.
A terminal error waits for those calls too, then runs cleanup for the whole job.

1. The first command makes the [folder moves](repository-layout.md#folder-moves), and prints only the
   `MemAvailable` line of `/proc/meminfo`. Half of it is the memory budget.
2. The Worker reads the repository sizes with metadata-only installation
   tokens, as [GitHub tokens](../../docs/protocol/github-tokens.md#image-builds-and-refreshes)
   says. Each batch gets its own token for one installation and at most 500
   repositories of the job. The run row saves the batch plan and the read
   progress. One token lives at a time, on source row 0 with no grant, and
   never in the build sandbox. GitHub must confirm its revocation before the
   next token or any copy. Each copy or finalization command of a repository
   reserves twice its size, which GitHub reports in KiB, and at least
   256 MiB. A missing size uses 256 MiB. Up to 8 commands run while their
   reservations fit the budget. A command over the budget runs alone.
3. For each copy, the [shared App credential flow](../github/README.md#public-boundaries)
   gets an installation token that can only read the contents of that
   repository. The Worker stores it encrypted, bound to the org, the build,
   the sandbox, the repository, and the source index, with the hash of a new
   one-use build grant. When that store fails, it revokes the token at once.
4. The fetch command from [`native-command.ts`](image-sources/native-command.ts)
   starts with an empty environment, uses absolute paths for `curl` and Git,
   and discards its output. The build log gets only fixed text. Its `curl`
   skips any `.curlrc`, accepts only HTTPS, follows no redirect, and has time
   limits. It sends the grant to `handleImageSourceCredential`, as the
   [machine route](README.md#machine-route) says. An inline credential helper
   gives Git the token from the process environment only. Git makes a bare
   clone in a staging folder, with no checkout, hook, filter, or submodule.
   No helper or token stays in a Git config.
5. When a copy ends, the build log gets the line
   `Repository copy complete: <owner>/<name>`, or
   `Repository copy failed: <owner>/<name>` when the copy failed, with the
   full name of the captured repository. That name comes from the build's
   saved list, not from the command output. A list without that entry gives
   the line without the name, such as `Repository copy complete.`
   The first failure of the repository load saves its step and GitHub
   status on the source run, for the `image_build_failed` warning, as
   [Image builds](image-builds.md) says.
   The Worker then revokes the token through [`revokeInstallationToken`](image-sources/github-app.ts).
   Only a 204 or a 401 reply from GitHub confirms that the token is inactive.
   Any other reply keeps the encrypted token for a later alarm, and no local
   clock releases it. A failed copy fails the job.
6. The finalization commands start only after every copy has ended and
   GitHub has confirmed every revocation of the job. The call that confirms the
   last revocation also starts the finalization commands that fit the budget.
   Each one is `finalizeSourceCommand` from
   [`native-command.ts`](image-sources/native-command.ts). In the repository
   folder, it first deletes in one ref transaction each ref under
   `refs/remotes/origin/`, except `refs/remotes/origin/HEAD` and
   `refs/remotes/origin/<default>`, and each ref under `refs/tags/`. So a
   build or a refresh from an earlier image with every branch keeps none of
   them. The delete never follows the `origin/HEAD` symbolic ref. Before the
   fetch and the checkout of the default branch, the command also deletes
   each local branch other than the default branch whose last commit a
   branch of the token-free bare clone holds, so a branch of GitHub. A local
   branch other than the default branch with a commit that GitHub does not
   hold stays.
   Without its remote-tracking branch, such as after a change of the default
   branch, the local-work count would count the published commits of that
   local branch as not pushed. The command then copies only the default
   branch from the token-free bare clone into
   `refs/remotes/origin/<default>`, with `--no-tags`, and points
   `refs/remotes/origin/HEAD` at that ref. A new folder takes the object
   format of that clone. An existing folder keeps its local Git settings and
   untracked files, such as installed dependencies. The command sets only the
   URL and the fetch rule of `origin` and the upstream of the default branch.
   The fetch rule still names every branch, so a later `git fetch` with
   GitHub access in a workspace gets the other branches. The command resets
   the tracked files to the captured default branch. An empty repository
   gets an unborn default branch, and one with refs but not that branch
   fails. Then the command deletes the staging folder.
   [Branches and tags of each copy](../../docs/protocol/repository-folders.md#branches-and-tags-of-each-copy)
   states the requirements.

A command succeeds only with exit code 0 and no reported timeout. A missing
timeout flag is not a timeout. Each start first saves a `-starting` phase.
A saved `-starting` phase, a missing process, or a start with no confirmed
reply fails closed, and the cleanup below revokes every token. A definite
refusal, HTTP 429 or 409, returns the step to its earlier phase, and a
refused copy also clears its grant and revokes its token. A refused start
and a transient Boat error of a poll keep every row, and retry as
[Provider retries](image-builds.md#provider-retries) says. A job of an older
Worker moves to this layout as the [migration catalogue](../../migrations/README.md) says.

`handleImageSourceCredential` in [`credential.ts`](image-sources/credential.ts) accepts only a
`POST` to `IMAGE_SOURCE_CREDENTIAL_PATH`, `/v1/internal/image-source/credential`,
on the HTTPS machine origin, with no cookie and no `Origin` header. One D1
statement consumes the grant and checks that the build still runs, that the
org exists, and that the repository is the captured one. It returns the
decrypted token as text, in a private response with no CORS header. A used,
unknown, or invalidated grant gets HTTP 401. Each refusal throws an
`HttpError`, so the caller must use the private error response wrapper.

After a terminal failure, `cleanupBuildImageSources` in [`cleanup.ts`](image-sources/cleanup.ts)
invalidates every grant, marks the rows and the run as failed, and revokes
the live metadata token and every copy token. A failed revocation does not stop
the others, and the records stay until GitHub confirms every revocation.
The build cleanup runs it before it deletes the build sandbox, also when
Boat refuses the app's Boat key. `cleanupOrgImageSources` does the same for
each build of an org, and the image coordinator calls it before it stops
for an org that is gone. Each terminal failure of the loader gives one
fixed error, because Boat output and Git errors can hold a credential.

The composition root passes the Members lifecycle hooks through
`withImageSourceCleanup(env, fetch, hooks)` from [`members.ts`](image-sources/members.ts).
The wrapper changes only `suspendOrg`. Before the existing suspension, it
runs `cleanupOrgImageSources` with the lifecycle ownership of the Members
call. The suspension goes on only after that cleanup is complete. That
ownership fences each cleanup statement with the current org generation,
and the cleanup renews its lease. A failed revocation keeps the encrypted
token, so the org purge waits until a retry revokes it. The existing
suspension still drains the jobs, fences the lifecycle writes, stops the
timers, and keeps the sandbox IDs and snapshot names for Members.
