#!/bin/sh
set -eu

base_scripts=$(dirname -- "$0")
base_node_url=${1:?missing base Node URL}
base_node_sha256=${2:?missing base Node SHA-256}
base_node_directory=${3:?missing base Node directory}

apt-get update
DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
  bash build-essential ca-certificates clang curl dbus docker.io gh git golang-go \
  iproute2 openjdk-21-jdk-headless procps python3 python3-pip python3-venv \
  rustc cargo sudo systemd unzip util-linux xz-utils passwd

if getent passwd user >/dev/null; then
  test "$(id -u user)" -eq 1000
else
  base_user=$(getent passwd 1000 | cut -d: -f1 || true)
  if [ -n "$base_user" ]; then
    base_group=$(id -gn "$base_user")
    usermod --login user --home /home/user --move-home "$base_user"
    if getent group user >/dev/null; then
      test "$(getent group user | cut -d: -f3)" -eq "$(id -g user)"
    else
      groupmod --new-name user "$base_group"
    fi
  else
    useradd --create-home --uid 1000 --user-group --shell /bin/bash user
  fi
fi
install -d -m 755 -o user -g user /home/user
install -d -m 755 /etc/sudoers.d
printf '%s\n' 'user ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/conductive-user
chmod 440 /etc/sudoers.d/conductive-user

base_node_stage=$(mktemp -d)
trap 'rm -rf "$base_node_stage"' EXIT
curl --fail --silent --show-error --location --proto '=https' --proto-redir '=https' \
  --output "$base_node_stage/node.tar.gz" "$base_node_url"
printf '%s  %s\n' "$base_node_sha256" "$base_node_stage/node.tar.gz" | sha256sum --check --status
install -d -m 755 "$base_node_directory"
tar -xzf "$base_node_stage/node.tar.gz" -C "$base_node_directory" --strip-components=1
for base_command in node npm npx; do
  ln -sf "$base_node_directory/bin/$base_command" "/usr/local/bin/$base_command"
done
sh "$base_scripts/install-tools.sh" \
  "$base_node_directory/bin/node" \
  "$base_node_directory/lib/node_modules/npm/bin/npm-cli.js"
sh "$base_scripts/install-computer.sh"

usermod -aG docker user
sh "$base_scripts/enable-units.sh" --wanted-by sockets.target dbus.socket
sh "$base_scripts/enable-units.sh" docker.service
