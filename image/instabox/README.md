# Instabox base image and snapshot

This folder builds the base snapshot of Instabox sandboxes. Every new
Instabox sandbox of the app starts from this snapshot, or from an org image
saved from a sandbox that started from it. The snapshot gives Ubuntu 24.04
with the same software as the E2B template, as
[Base image](../../docs/protocol/base-image.md) requires.

The [Instabox adapter](../../worker/sandbox/instabox/README.md) reads the
snapshot ID from the `baseSnapshotId` field of the `instabox` provider
account. The Worker never builds the snapshot.

## The Docker image

The `Dockerfile` installs the [shared Linux inputs](../linux/) on
`ubuntu:24.04`: the pinned Node 24 runtime, the common development tools,
Docker, Google Chrome, Xvfb, Openbox, and the Cua Driver computer tools. It
creates `user` with UID 1000 and home `/home/user`, and it enables the
Docker and computer services. A Docker build runs no systemd, so
[`enable-units.sh`](../linux/enable-units.sh) starts none of them there. The
image holds no credential.

```sh
docker build -f image/instabox/Dockerfile -t conductive-instabox-base .
```

## Build the base snapshot

Run the commands from the repository root, with Node 24 and the runner
packages installed, as [Developer scripts](../developer-scripts.md) says.

```sh
node image/instabox/build-snapshot.mjs --help
node image/instabox/build-snapshot.mjs --prepare
```

`--prepare` packs the public inputs into a new private folder under the
system temporary folder and checks the remote scripts. It calls no CLI and
no Instabox route.

For a real build, set `INSTABOX_API_KEY` in the process environment to the
key of the app's Instabox account. Put no key in a command, a file, `.env`,
or `.dev.vars`.

```sh
node image/instabox/build-snapshot.mjs
```

The script prints the snapshot ID alone to stdout. It writes `build.log`
and `build-result.json` under
`.context/instabox-sandbox-provider/snapshot-builds/<run>/`. They hold the
steps, the IDs, the strip counts, and the free room, and no key.

### Steps

1. Create a build machine from the pinned `ci` template, with the idle
   pause off and a delete deadline of 3 hours as a backstop.
2. Upload the public inputs as one archive. Build the Docker image there.
3. Copy the image files of the restore list into `restore.tar`, and list
   the path of each file of the image in `image-files.txt.gz`.
4. Push the image to a registry on the build machine, then start the
   registry again in read-only mode on a public port.
5. Run `instabox snapshot import <image>@<digest> --template ci@<version>
   --no-entrypoint`. The import pulls by digest, so a changed tag cannot
   change the image. Delete the build machine.
6. Create a strip machine from the imported snapshot. Run `base-strip.py`
   as root.
7. Restart the machine cold. Run `base-check.py` as root. Every check must
   pass, and the version command of each base tool, such as `rustc`, must
   run.
8. Remove the build inputs, stop the machine cold, and save the snapshot
   with `/data`. A cold stop keeps memory out of the snapshot.
9. Delete the strip machine and the imported snapshot.

Every machine and snapshot of a build has a name that starts with
`cnd-build-<run>`. The script deletes each of them also after a failure.
The base snapshot is `cnd-base-<run>`. After a failure, the script also
deletes that name. The run ID in the name makes sure that the snapshot
came from the same run.

## What the import keeps

`snapshot import` lays the image's files over a machine of the template.
It keeps the template's systemd, sshd, sudo, user database, and package
database. A live test of 8 December 2026 found these effects:

- The home of UID 1000 is `/data/home`, on the data disk.
- `/etc/environment`, the apt sources, and the units in
  `/etc/systemd/system` are the template's. The image's computer units and
  its Chrome apt source are gone.
- `/usr/local/bin/node` is the template's Node 22 file, not the image's
  link to Node 24.
- `apt` lists the template's packages, and debconf holds the image's
  questions.
- A swap file `/data/swapfile` of 4 GiB is on.
- `/tmp` lies on the root disk, not in memory. So a full `/` also fills
  `/tmp`.
- At each new machine and each cold start, Instabox writes `~/AGENTS.md`,
  `~/README.md`, and `~/MACHINE.md`. It links `~/.claude/CLAUDE.md` and
  `~/.codex/AGENTS.md` to the notes. The runner reads `~/.codex/AGENTS.md`
  as the member's own rules.

## The saved list

[`base-list.json`](base-list.json) pins the `ci` template with its version
and digest. It also holds the lists that the strip applies and the check
reads again:

- The folders of the template that the base image does not name, such as
  `/opt/hostedtoolcache`, `/usr/local/lib/android`, and `/usr/share/dotnet`.
- The packages to purge, such as PHP, MySQL, PostgreSQL, Ruby, Firefox, and
  the Azure, Google Cloud, and PowerShell tools. The strip first simulates
  the purge. It stops when the removal set differs from the saved list. It
  also stops when a package of the removal set owns a file that the image
  has. The package database is the template's, so such a purge would delete
  a file of the image: `libllvm17t64` owns `libLLVM-17.so.1`, which the
  image's `rustc` loads. The Temurin JDKs stay, because the template's
  alternatives would then remove the `/usr/bin/java` link of the image's
  OpenJDK 21.
- The entries of `/usr/local/bin` and `/usr/local/lib/node_modules` to keep.
- The units to remove: `instabox-ci-runner.path` and
  `instabox-ci-runner.service`.
- The image files to restore, and the units to enable.

The strip also turns off the swap file with `/etc/instabox/no-swap`, sets
the home of UID 1000 to `/home/user`, and adds a bind mount of
`/data/home` on `/home/user` to `/etc/fstab`. So the grown `/data` disk
holds the home folder, and the app's paths stay the same. The
`conductive-instabox-notes` path unit removes the provider notes each time
that Instabox writes them. It removes only a file with the provider's text
and a link to the notes.

## What stays after the strip

The strip removes the large extra software, about 27 GB of the root disk.
`apt` still lists 830 packages: 455 of them, about 3 GiB, come from the
template and not from the image, such as the Temurin JDKs, GCC 12 and 14,
and gfortran. And 52 packages of the image, such as `docker.io`, `clang`,
`golang-go`, and `cargo`, are not in the package database, although their
files are there. So `apt` does not upgrade or remove those 52 packages.

## Pins

- The `ci` template version and digest: [`base-list.json`](base-list.json).
- The Instabox CLI version: `INSTABOX_CLI` in
  [`snapshot-cli.ts`](snapshot-cli.ts).
- The registry image digest: [`remote-build.sh`](remote-build.sh).
- Node: [`IMAGE_NODE_RUNTIME`](../../worker/lifecycle/image-runtime.ts),
  and the same version, archive URL, and digest in the
  [`Dockerfile`](Dockerfile). Change both together.

A new `ci` version can change the folders, the packages, or the import.
Update the pins together, then run the build. The purge simulation and the
check report each difference.

## The current base snapshot

`sn_agrfl4ryr43b2ohr7sv5ja4spu`, named `cnd-base-202612081337-13da71`. The
build of 8 December 2026 made it from `ci@2026-11-05.ci.1`, with the CLI
`instabox@0.8.584`. It lives in Cal's personal Instabox org, which the app
uses beside his CI jobs. After the strip, `/` had 72.5 GB free of 84.0 GB, and
`/data` had 20.9 GB free of 21.0 GB before a create grows it to 55 GiB.
Put this ID in the `baseSnapshotId` field of the `instabox` account.

## Live check

The [Instabox live check](live-check.md) drives the real adapter against
machines from the base snapshot.

## Key code

- [`build-snapshot.mjs`](build-snapshot.mjs) and
  [`snapshot-build.ts`](snapshot-build.ts): the entry and the build flow.
- [`snapshot-steps.ts`](snapshot-steps.ts): the steps on the build machine
  and the strip machine.
- [`snapshot-cli.ts`](snapshot-cli.ts) and
  [`snapshot-context.ts`](snapshot-context.ts): the pinned CLI and the
  public input archives.
- [`remote-build.sh`](remote-build.sh): the image build and the read-only
  registry.
- [`base-strip.py`](base-strip.py), [`base-check.py`](base-check.py), and
  [`base-list.json`](base-list.json): the strip, the check, and the saved
  list.
- [`provider-notes.py`](provider-notes.py) and the
  `conductive-instabox-notes` units: the removal of the provider notes.
- The `live-*.ts` files: the [live check](live-check.md).

## Related docs

- [Sandbox software](../README.md): the image software and its release
  installer.
- [Base image](../../docs/protocol/base-image.md): the base image
  requirement for each provider.
- [Instabox adapter](../../worker/sandbox/instabox/README.md): the account
  fields and the provider calls.
