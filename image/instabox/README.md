# Instabox base image

This Docker image supplies the Ubuntu 24.04 base for the Instabox snapshot.
It uses the same Linux install steps as the E2B template. The image includes
the pinned Node 24 runtime, the common development tools, Docker, Google
Chrome, Xvfb, Openbox, and the Cua Driver computer tools.

Build it from the repository root:

```sh
docker build -f image/instabox/Dockerfile -t conductive-instabox-base .
```

The image creates `user` with UID 1000 and home `/home/user`. It enables the
shared Docker and computer services for the system boot. The image has no
provider port relay or provider runtime service.

The Instabox snapshot import and its checks are operator tools outside this
Dockerfile. This image does not call Instabox.

## Key code

- [`Dockerfile`](Dockerfile): builds the Ubuntu 24.04 base image.
- [`../linux/install-base.sh`](../linux/install-base.sh): installs the
  operating system packages, user, Node runtime, and shared services.
- [`../linux/install-computer.sh`](../linux/install-computer.sh): installs
  the computer tools and enables their services.

## Related docs

- [Sandbox software](../README.md): explains the image software and its
  release installer.
- [Base image](../../docs/protocol/base-image.md): defines the base image
  requirement for each provider.
