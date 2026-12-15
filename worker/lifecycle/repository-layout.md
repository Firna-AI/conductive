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

The source loader loads each repository into the folders of the job's map,
with a read token for each repository.
[The source loader](source-loader.md) gives its steps, its credential route,
and its cleanup.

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

- `image-sources/local-materialize-refresh.test.ts` copies the default
  history with no other branch and no tag. A refresh of a folder with older
  `origin` branches and tags removes them. It also removes a local branch
  whose last commit GitHub holds, also when `HEAD` names it, and keeps a
  local branch with its own commit. It checks the local-work count after
  the refresh, and that a stale `origin/<default>/old` ref does not block
  the default branch. It keeps the refs of another remote, installed
  dependencies, and local Git settings. The test fails when a checkout
  starts while a token is active.
- `image-sources/local-materialize.test.ts` copies an empty repository as a
  clean unborn default branch.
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
