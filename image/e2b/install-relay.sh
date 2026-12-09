#!/bin/sh
set -eu

relay_scripts=$(dirname -- "$0")
install -d -m 755 /usr/local/lib/conductive-e2b
install -m 644 "$relay_scripts/port-relay.py" \
  /usr/local/lib/conductive-e2b/port-relay.py
install -m 644 "$relay_scripts/port-relay.service" \
  /etc/systemd/system/conductive-e2b-port-relay.service
sh "$relay_scripts/enable-units.sh" conductive-e2b-port-relay.service
