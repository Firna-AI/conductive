# Base image

This doc holds the requirements and the decisions in force for the base
image: the operating system and the software of each sandbox before the
install script runs. It covers the base image on each provider, and the
saved snapshot that is the base image on Instabox. It belongs to
[Org image](org-image.md#the-base-image). The terms are those of the
[architecture doc](../architecture.md#terms). A decision number names a
dated record, as [Decision numbers](../architecture.md#decision-numbers)
says. An instabox decision number names a decision of the change that
adds Instabox as the third sandbox provider, as
[Workspaces and sandboxes](workspaces-and-sandboxes.md) says.

## The base image

- The Cloud computer tab lists the operating system and software that the
  base image includes before the install script runs.
- On each provider, the base image holds at least the operating system and
  the software that the Cloud computer tab lists. Reason: the Cloud
  computer tab lists one base image for every org.
- On Instabox, the base image is a saved snapshot that the app makes from
  its own Ubuntu 24.04 image, with the same install steps as the E2B
  template (instabox decision 2 G).
- Instabox lays that image over a build machine of its `ci` template,
  which runs Ubuntu 24.04. The build then removes GitHub's extra software
  and the GitHub runner units of that machine, and saves the snapshot.
- Reason: an image over the default build machine of Instabox keeps the
  C library, systemd, the package database, and the `apt` sources of
  Debian 13. An image over `ci` gives those of Ubuntu 24.04.
- An Instabox sandbox keeps some software of the `ci` template, such as
  Java JDKs and other GCC versions (instabox decision 15 A). The package
  database of `apt` is the template's, so `apt` does not name some
  packages of the app's image, such as `docker.io`, `clang`, and `cargo`.
  Their files are there, but `apt` cannot upgrade or remove them.
- So on Instabox, the base image holds each tool that the Cloud computer
  tab lists, and some more. Reason: Cal chose on 8 December 2026 to accept
  this gap. A removal of more template packages, an install of the app's
  packages again with `apt`, and an import mode from Instabox that keeps
  the image's package database were rejected for now.
- These options were rejected: a template that Instabox staff build, an
  image over the default Debian 13 machine, the `ci` template with its
  extra software, Debian 13 with a change of this rule, `ci` with a
  removal step and no image of the app's own, and `ci` now with a staff
  template later.
- On each provider, the sandbox user is `user`, and its home folder is
  `/home/user`. On Instabox, that folder lies on the `/data` disk, as
  [The line of each provider](disk-line.md#the-line-of-each-provider) says.
