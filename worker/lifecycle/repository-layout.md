# Repository layout

This page belongs to the [workspace lifecycle README](README.md). It says
how the lifecycle code puts each chosen repository into the org image and
into a workspace sandbox. The org image is the saved snapshot that every
new sandbox of an org starts from.
[Repository folders](../../docs/protocol/repository-folders.md) gives the
folder names and the variable names that the code must make.
[GitHub tokens](../../docs/protocol/tokens-and-secrets.md#github-tokens)
gives the rules for the read token of each copy.

## The folder map

A folder map gives each repository of an image its folder and its shell
variable, in the fields `repositoryId`, `directory`, and `variable`.

`repositoryLocations` in [`repository-locations.ts`](repository-locations.ts)
makes the map of a new build from the chosen repositories. It puts each
folder under `/home/user/code/`. It also makes each name safe for a path:

- It puts a hyphen in place of each character that is not an ASCII
  letter, a digit, a dot, an underscore, or a hyphen.
- It uses `repository` in place of an empty name, `.`, or `..`.
- It keeps at most 100 characters of the owner and of the name.

`readRepositoryLocations` checks each stored map. It refuses a folder that
is not one safe name directly under `/home/user/code/`, other than the
older folder of the same repository. It also refuses a repeated
repository, folder, or variable.

D1 keeps each map as JSON. The migration
`202611070004_repository_locations.sql` adds these nullable columns for
the folder map:

| Column | Value |
| --- | --- |
| `image_build_jobs.repository_locations_json` | The map of the image that the job makes. |
| `image_build_jobs.previous_repository_locations_json` | The map of the published image when the job started. |
| `workspace_creation_plans.repositories_json` | The repositories of the published image that a creation claim captures. |
| `workspace_creation_plans.repository_locations_json` | The map of that published image. |
| `workspace_runtime.repository_locations_json` | The map of the workspace. |

## Capture

- `startImageBuild` reads the map of the published image as the previous
  map. A build makes a new map with `repositoryLocations`. A refresh
  copies the previous map, so it moves no folder.
- The plan statement of `claimCreation` copies the repositories and the
  map of the published image. It runs in the same D1 batch as the claim.
  So a later build or a later change of the chosen repositories cannot
  change the map of that create.
- The records step of the start writes the map to `workspace_runtime`.
- `workspaceRepositoryLocations` in
  [`repository-location-data.ts`](repository-location-data.ts) reads the
  map for each resume and each disk retention restart. It reads the
  workspace map first, then the map of the creation plan, and then the
  older layout. It never reads the current choice of repositories.

## The variables of a sandbox

- Build and refresh sandboxes get only `repositoryEnvironment` of the map.
- A workspace start and a disk retention restart give the org env vars
  first, then the folder variables of the workspace map, and then the
  app's own variables, such as `WORKSPACE_TOKEN`. A later value wins on a
  name collision.
- `repositoryLocation` gives `CONDUCTIVE_REPOSITORY_DIR`, the folder of
  the workspace's repository in the workspace map. The
  [image README](../../image/README.md#start-in-a-workspace) says which
  commands start in that folder.

## The source loader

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

1. The first command makes the folder moves below, and prints only the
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
   them. The delete never follows the `origin/HEAD` symbolic ref. Local
   branches stay, such as a branch that an install script made. The command
   then copies only the default branch from the token-free bare clone into
   `refs/remotes/origin/<default>`, with `--no-tags`, and points
   `refs/remotes/origin/HEAD` at that ref. A new folder takes the object
   format of that clone. An existing folder keeps its local Git settings and
   untracked files, such as installed dependencies. The command sets only the
   URL and the fetch rule of `origin` and the upstream of the default branch.
   The fetch rule still names every branch, so a later `git fetch` in a
   workspace gets the other branches. The command resets the tracked files to
   the captured default branch. An empty repository gets an unborn default
   branch, and one with refs but not that branch fails. Then the command
   deletes the staging folder.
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

## Folder moves

Before it loads any repository, the source loader runs
`sourceLayoutCommand` from
[`image-sources/layout-command.ts`](image-sources/layout-command.ts). The
command compares the previous map with the new map. It acts only on each
repository whose folder changes, or that the new map does not hold:

1. It moves each old folder to a staging folder under
   `/home/user/conductive/source-relocation/<build ID>/`, and writes a
   marker for each move. It stages all old folders before it writes any
   new folder, so two repositories can swap their names.
2. It moves each staged folder to its new folder. When the new folder
   already exists, the command fails, and so does the build.
3. It deletes the staged folder of each repository that the new map does
   not hold.

A move keeps every file of the folder, also untracked files such as
installed dependencies. The markers make a repeat of an interrupted
command safe.

## The older layout

Image jobs and creation plans from before the migration have no map. They
use the older layout: `legacyRepositoryDirectory` gives
`/home/user/conductive/repositories/<encoded repository ID>`. The folder
variables still get the names of the new layout, and they point to the
older folders.

- A refresh of an older image keeps the older folders.
- The next explicit build moves the older folders to the new layout.
- A job that started before the migration moves no folder.
- A workspace without a stored map keeps the older folder of its
  repository.

The migration rewrites no snapshot path and no user file.

## The default branch at a create

[The default branch at a create](default-branch.md) gives the fetch step of
a create: its empty first commit, the `origin/HEAD` that it sets, and its
tests.

## Development

Most source tests run the production source loader with native Git and
`/bin/sh`. `native-process-test-support.ts` maps the sandbox home to a
[fixture folder](../test-support/README.md) outside the checkout, and refuses
each command that still holds `/home/user`, `/run`, or `/opt`. It reads each
status with the production `readCommandStatus`, and its replies omit
`timedOut`, as Boat's can.
`NativeGitHubAccess` in `native-github-test-support.ts` stands in for GitHub
token mints, size reads, and revokes, and tracks each token's scope and life.

- `image-sources/local-materialize.test.ts` copies the default history with
  no other branch and no tag, and an empty repository. A refresh of a folder
  with older `origin` branches and tags removes them. It keeps local
  branches, the refs of another remote, installed dependencies, and local
  Git settings. The test fails when a checkout starts while a token is
  active.
- `image-sources/credential.test.ts` checks the one-repository read token,
  a replayed or concurrent grant claim, the current owner, and the private
  response with no cookie, `Origin`, or CORS.
- `image-sources/materialize.test.ts` covers denied access, wrong owners, a
  failed clone, a lost process, an uncertain start, kept revocation ownership
  across restarts, and a remote with refs but no captured default branch.
- `image-sources/deadline.test.ts` returns each alarm while Git runs, and
  allows the install only after revocation. It keeps the last good image
  after a failure, and revokes when Boat refuses the app's Boat key.
- `image-sources/parallel.test.ts`, `metadata-batches.test.ts`, and
  `legacy-resume.test.ts` script the processes for the budget, the limits,
  each revocation, a refused start, the metadata batches, and older jobs.
- `image-sources/parallel-scheduler.test.ts` holds polls and starts to check
  their concurrent dispatch, and keeps peer results after a transient error.
- `image-sources/members.test.ts` runs the real org delete and cleanup with
  the wrapper. The purge waits until a failed revocation succeeds.
- `repository-names.test.ts` checks the folder names, the variable names,
  and their collisions.
- `repository-layout.test.ts` loads token-free sources with the native
  finalization command. It runs the sample install script of the mockups
  in the named folders, and keeps installed dependencies through a
  refresh. The folder variables reach the install command only through a
  private `env.sh` file, as in a real build sandbox.
- `repository-capture.test.ts` keeps the workspace map at a resume and a
  disk retention restart, after a later choice of repositories changes the
  name collisions.

### Key Code

- [`repository-locations.ts`](repository-locations.ts):
  `repositoryLocations`, `readRepositoryLocations`, `repositoryLocation`,
  `repositoryEnvironment`, and `legacyRepositoryDirectory`.
- [`repository-location-data.ts`](repository-location-data.ts):
  `workspaceRepositoryLocations`, the map of one workspace.
  `storedRepositoryLocations` gives null in place of an error, for the
  runner folder check and the chat paths.
- [`image-sources/materialize.ts`](image-sources/materialize.ts): `createGitHubImageSourceMaterializer`,
  the source work of one call, through [`SourceCommandPort`](image-sources/source-commands.ts).
- [`image-sources/schedule.ts`](image-sources/schedule.ts): `scheduleSources`,
  the concurrent polls, memory reservations, revocation barrier, and starts.
- [`image-sources/source-data.ts`](image-sources/source-data.ts), [`run-data.ts`](image-sources/run-data.ts), and
  [`data.ts`](image-sources/data.ts): the rows of a job, the one-use grant claim, and the builder and
  repository checks `authorizeImageBuilder`, `readSourceRepository`, and `readSourceRepositories`.
- [`image-sources/native-command.ts`](image-sources/native-command.ts) and [`layout-command.ts`](image-sources/layout-command.ts):
  the isolated bare clone and finalization commands, and `sourceLayoutCommand`, the folder moves.
- [`image-sources/credential.ts`](image-sources/credential.ts):
  `handleImageSourceCredential` and `IMAGE_SOURCE_CREDENTIAL_PATH`.
- [Image App adapter](image-sources/github-app.ts): `installationToken`, `metadataInstallationToken`,
  and `revokeInstallationToken`, through [shared credentials](../github/app-credentials.ts).
- [`image-sources/cleanup.ts`](image-sources/cleanup.ts): `cleanupBuildImageSources` and
  `cleanupOrgImageSources`, with their writes in `cleanup-data.ts` and `run-cleanup-data.ts`.
- [`image-sources/members.ts`](image-sources/members.ts):
  `withImageSourceCleanup`, the required Members suspension wrapper.
