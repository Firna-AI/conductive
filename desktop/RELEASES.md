# Conductive for Mac releases

This file holds the release part of the [Mac app README](README.md).
[Signed release packages](#signed-release-packages) gives the signing command and its secrets.
[Releases](#releases) gives the release steps, the release files, and the versions.
[Updates](#updates) says which builds have the updater on.
[Packages and updates](../docs/protocol/desktop-packages-and-updates.md) in the Mac app protocol states the requirements.

## Signed release packages

The `package:release` command signs the Mac packages with a Developer ID
Application identity. A `--arm64` or `--x64` flag selects one architecture.
Without a flag, the command packages both. It enables Hardened Runtime with only the JIT entitlement
that Electron needs. It notarizes and staples the app before ZIP packaging.
It also signs, notarizes, and staples each DMG.
It fails when a credential is missing or an app has the wrong Apple team.
Each step that waits for Apple has a time limit of 20 minutes: the electron-builder step, which signs and notarizes the apps, and the submission of each DMG.
`desktop/scripts/release-retry.ts` stops a step that runs out of time and starts it once more.
A second time-out fails the command.
A rejection by Apple or a cancellation fails it at once.
It checks each app with `codesign --verify --deep --strict`, `stapler validate`,
and Gatekeeper. It checks each finished DMG as well.

After each Electron upgrade, read `LSMinimumSystemVersion` from `Contents/Info.plist` of a packaged app.
Electron 44 sets the current value to `13.0` because `electron-builder.yml` sets no `minimumSystemVersion`.
If the value changes, update the oldest macOS version in both places:

- [Packages](../docs/protocol/desktop-packages-and-updates.md#packages) in the Mac app protocol.
- `macAppSection.requirement` in [the marketing feature text](../src/marketing/features.ts).

```sh
npm --prefix desktop run build
npm --prefix desktop run package:release
npm --prefix desktop run test:packaged
```

The release command needs these environment values:

| Name | Value |
| --- | --- |
| `CSC_LINK` | The Developer ID Application identity, with its private key, exported as an encrypted `.p12` and encoded as one base64 line. |
| `CSC_KEY_PASSWORD` | The password of that `.p12` export. |
| `APPLE_API_KEY` | The downloaded Apple API `.p8` private key, encoded as one base64 line. |
| `APPLE_API_KEY_ID` | The ID of that API key. |
| `APPLE_API_ISSUER` | The issuer ID from App Store Connect. |
| `CONDUCTIVE_APPLE_TEAM_ID` | The ten-character Apple team ID that the signing certificate must match. |

The command imports the identity into a temporary Keychain.
It writes the API key in the same private temporary folder with mode `0600`.
The build process receives the Keychain path and API key path.
It receives no `.p12` value or export password.
The command restores the prior Keychain search list and removes temporary
credentials when it ends.
Ctrl+C and SIGTERM cancel the active tool before credential cleanup.

The release workflow has two signing jobs, one for each architecture.
Each job runs the three commands above, and passes its architecture flag to `package:release`.
Only the arm64 job runs the packaged tests, because the test runs only the package of the runner's architecture, and the runner is an Apple silicon Mac.
Each signing job uses the `desktop-release` GitHub environment of `Firna-AI/conductive`.
That environment admits only the `main` branch, so no run of a tag or of another branch gets its secrets.
The rule is a GitHub setting, not a file in this repository.
In GitHub, open Settings, Environments, `desktop-release`.
Deployment branches and tags must list only `main`.
The environment has no required reviewer.
Its five secrets have the names in the table above, except that the public
`CONDUCTIVE_APPLE_TEAM_ID` is an environment variable.

The release workflow explicitly passes `CSC_LINK`, `CSC_KEY_PASSWORD`,
`APPLE_API_KEY`, `APPLE_API_KEY_ID`, and `APPLE_API_ISSUER` to the reusable signing workflow.
The signing jobs receive their values from the protected `desktop-release` environment.
[GitHub's reusable workflow guide](https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows#using-inputs-and-secrets-in-a-reusable-workflow)
explains why the caller must pass environment secrets too.

Use `gh secret set --repo Firna-AI/conductive --env desktop-release NAME`
to enter a secret without printing it.
For a key file, pipe `openssl base64 -A -in FILE` into that command.
Use `gh variable set` for the Apple team ID.
Never commit keys, export passwords, or decoded credentials.

Each signing job uploads `desktop-signed-packages-<architecture>` and
`desktop-release-evidence-<architecture>` as Actions artifacts for 14 days.
`<architecture>` is `arm64` or `x64`.
An `always()` step also removes temporary signing credentials after a failure
or cancellation.

## Releases

Each GitHub release of `Firna-AI/conductive` carries the signed Mac app.
Installed copies update themselves from these releases.
[Releases](../docs/protocol/desktop-packages-and-updates.md#releases) in the Mac app protocol states the requirements.

`.github/workflows/release.yml` holds the whole release.
The reusable workflow `desktop-mac-checks.yml` holds the Mac checks, and `desktop-sign.yml` holds the signing steps.
The Desktop workflow and the release workflow run the same Mac checks.
The `architectures` input of `desktop-mac-checks.yml` selects the Apple silicon checks, the Intel checks, or both.
`desktop/scripts/publish.ts` checks the files and publishes the draft.
It takes the file names from `latest-mac.yml` and from the signed files, so it holds no copy of the package naming rule.
`desktop/scripts/verify-release-tag.ts` checks the release tag.

The Linux release jobs run on the GitHub-hosted `ubuntu-24.04` runner.
The signing jobs and the Apple silicon Mac checks run on the [InstaBox CI](https://instabox.sh/docs/ci.md) runner `instabox-macos`, a macOS VM with 6 vCPUs and 8 GiB of memory.
InstaBox has no Intel Macs, so the Intel Mac checks use the GitHub-hosted `macos-15-intel` runner.
The InstaBox Mac image has no Google Chrome, so the Mac checks and the arm64 signing job install it before the Electron specs, which launch it.
The InstaBox GitHub App must have access to this repository, and the InstaBox workspace must be on a paid plan.
Without the app, the InstaBox jobs wait in the queue and never start.
On the Free plan, InstaBox refuses macOS jobs, and GitHub shows them as queued.
Run `instabox ci`, or open the **CI** page of the InstaBox dashboard, to see why a job waits or was refused.
To use a whole Mac with 12 vCPUs and 16 GiB, change the label in the workflow file to `instabox-macos-large`.

A release happens in these steps:

1. On each push to `main`, release-please keeps one release pull request up to date.
   It sets the next version from the Conventional Commit messages.
   It writes that version into `package.json`, `desktop/package.json`, and their lockfiles.
   It also adds the changes to the root `CHANGELOG.md`.
2. Merge the release pull request.
   release-please then creates the tag `vX.Y.Z` on the merge commit, and a draft GitHub release.
   This merge commit is the release commit.
3. The release workflow runs the Apple silicon Mac checks.
   Its `verify-tag` job then checks that `refs/tags/vX.Y.Z` points to the release commit.
   Its two signing jobs then run at the same time, one for each architecture.
   Each builds its architecture with the updater on, and signs and notarizes it.
   The arm64 job also runs the packaged tests.
   Apple takes minutes to notarize each package, so two parallel jobs take about half the time of one job for both.
   The Intel Mac checks run at the same time as these jobs, because they take the longest.
4. When the Intel Mac checks and both signing jobs pass, the publish job uploads the files to the draft.
   It first joins the files of the two signing jobs, as the next paragraphs say.
   It publishes the draft only after GitHub lists every file with its full size.

The publish job uploads the two ZIP files, their block maps, the two DMG files, and `latest-mac.yml`.
Each signed release names its DMGs `Conductive-mac-arm64.dmg` and `Conductive-mac-x64.dmg`, without the version.
`desktop/scripts/release.ts` builds a DMG-only electron-builder override from `macDmgNames` in [the shared brand module](../src/shared/brand.ts).
The ZIP files and their block maps keep the versioned names from `artifactName` in `electron-builder.yml`.
`latest-mac.yml` keeps its name.
Ad-hoc packages also keep the names from `artifactName`.
electron-builder writes the packages, their block maps, and `latest-mac.yml`.
Each signing job then staples its DMG.
Stapling changes the DMG after electron-builder records its size and hash.
So `dmg.writeUpdateInfo: false` in `electron-builder.yml` leaves the DMG files out of `latest-mac.yml`.
For the same reason, the publish job uploads no DMG block map.
Risk: electron-builder marks `dmg.writeUpdateInfo` as private, so an upgrade can change it.

Each signing job packages one architecture, so its `latest-mac.yml` lists only its own ZIP file.
`desktop/scripts/merge-release.ts` in the publish job then puts the files of both jobs together in `desktop/dist/release`.
It joins the two `latest-mac.yml` files into one that lists both ZIP files.
The x64 file stays the main entry, first in `files` and in `path` and `sha512`, as one electron-builder run for both architectures writes it.

When a run fails, the draft stays.
A re-run of the failed jobs replaces the files of the draft.
A re-run uses the same release commit, so it repeats a failure that the publish code itself causes.
Then fix that code on `main`.
To publish the signed files of the failed run by hand, download its `desktop-signed-packages-x64` artifact into `desktop/dist/signed/x64`, and its `desktop-signed-packages-arm64` artifact into `desktop/dist/signed/arm64`.
Run `node desktop/scripts/merge-release.ts`, with an empty `desktop/dist/release`.
Then run `RELEASE_TAG=vX.Y.Z RELEASE_VERSION=X.Y.Z node desktop/scripts/publish.ts` from the fixed checkout, with a GitHub login that can write releases.
Otherwise, delete the draft, and the next release carries the fix.
The publish job never changes or deletes a published release.
When the version already has a published release, it warns and publishes nothing.

The tag check reads the tag by its full name, so a branch with the same name does not count.
The check fails when it cannot read the tag, when the tag is missing, or when the tag points to another commit.
Then the run signs and publishes nothing, and the draft stays.
The workflow never moves a tag.
A tag can point to another commit when someone pushed it before the merge.
Find out who pushed the tag and why before you move it.
The log of the failed check names the release commit.
`gh pr view NUMBER --json mergeCommit` also gives it, for the number of the release pull request.
When the tag is missing or wrong, point it at the release commit:

```sh
git push --force origin RELEASE_COMMIT:refs/tags/vX.Y.Z
```

Then re-run the failed jobs, for example with `gh run rerun RUN_ID --failed`.
The re-run checks the tag again, and then signs and publishes.

After the upload and the file checks, the publish step publishes the draft by its release ID with `gh api`.
It sends `draft=false` and `make_latest=legacy`.
GitHub then chooses the latest release by version and creation date.
The creation date of a release is the date of the commit of its tag.
The tag check makes sure that this commit is the release commit.
So a re-run or a manual run for an older draft publishes that release, and a newer published release stays the latest.

The publish job runs on Linux with the built-in `GITHUB_TOKEN` and `contents: write`.
It downloads the signed files, joins them, uploads them with `gh`, and publishes the draft with `gh api`.
It runs no `npm ci` and no build, so no dependency script runs beside a token that can write releases.
The signing jobs keep a read-only token.

**Run workflow** on the release workflow, from `main`, runs the Mac checks and the signing jobs.
That run keeps the updater off and publishes nothing.
Use it to test signing.

release-please uses the `RELEASE_PLEASE_TOKEN` repository Actions secret when it exists, and the built-in token otherwise.
The repository has this secret.
The secret needs a fine-grained personal access token for `Firna-AI/conductive` only, with read and write access to contents, issues, and pull requests.
The owner of that token then opens the release pull request, and CI runs on it with no approval.
The workflow uses the secret while it exists, also after its token expires.
So store a new token in the secret before the old one expires.
Risk: a workflow on any branch of this repository can read the secret.
With the built-in token, `github-actions[bot]` opens the release pull request.
GitHub then runs CI on it only after a person with write access approves the runs.
The built-in token also needs "Allow GitHub Actions to create and approve pull requests" in the repository's Actions settings.

One root release-please component covers the whole product, so the web app and the Mac app share one version.
Versions have the form `0.x.y`.
With `bump-minor-pre-major`, a breaking change raises the minor number before 1.0.
The manifest starts at `0.0.0` from the bootstrap commit in `release-please-config.json`.
release-please treats `0.0.0` as no previous release.
So `"initial-version": "0.1.0"` in the root package of `release-please-config.json` sets the first release.
The first release is `0.1.0`, whatever the types of the commits before it.
The setting decides only the first version.
After `0.1.0`, a `feat` commit gives `0.2.0`, and a `fix` commit gives `0.1.1`.
A commit with the footer `Release-As: X.Y.Z` sets another next version.
The signed `0.1.0-alpha.1` build has the updater off.
People with that build install a newer version by hand once, from the DMG of a release.
After that, the app updates itself.

## Updates

electron-updater reads the GitHub releases of `Firna-AI/conductive`.
The [shared brand file](../src/shared/brand.ts) holds that name for the update feed, the publish step, and the site's download links.
The `publish` block of `electron-builder.yml` repeats it.
Releases up to `v0.8.0` read the old name of the repository, `Firna-AI/remote-code`.
GitHub redirects the old name to the new one.
Never create a repository with the old name in the Firna-AI organization.
That stops the redirect, and copies that run those releases stop updating.
`CONDUCTIVE_DESKTOP_UPDATES=enabled` at build time turns the updater on.
Only the signing jobs of a release set it.
Manual signing runs, pull request builds, and local builds keep the updater off.
An unpackaged app never starts the updater.
In a build with the updater off, Help → Check for updates is disabled.
[Updates in the app](../docs/protocol/desktop-packages-and-updates.md#updates-in-the-app) states when the app checks and what it shows.
