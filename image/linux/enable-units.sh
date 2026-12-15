#!/bin/sh
# Enables systemd units of the image:
#   enable-units.sh [--wanted-by TARGET] UNIT...
# With --wanted-by, the units join the wants of TARGET, for units that have
# no [Install] section. When systemd runs, as in the E2B build, the script
# also starts the units, so that the saved template runs them. A Docker
# build runs no systemd, so there the units start at the next boot. Debian
# package scripts use the same rule.
set -eu

units_target=
if [ "${1:-}" = --wanted-by ]; then
  units_target=${2:?missing target after --wanted-by}
  shift 2
fi
if [ "$#" -eq 0 ]; then
  echo 'enable-units.sh: name at least one unit.' >&2
  exit 2
fi
if [ -n "$units_target" ]; then
  systemctl --root=/ add-wants "$units_target" "$@"
else
  systemctl --root=/ enable "$@"
fi
# This folder exists only while systemd runs as the init system.
if [ -d /run/systemd/system ]; then
  systemctl daemon-reload
  systemctl start "$@"
fi
