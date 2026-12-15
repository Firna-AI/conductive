#!/bin/bash
# Builds the base image on a throwaway Instabox machine and serves it to the
# snapshot import. The operator build runs this as the machine's user:
#   remote-build.sh <inputs folder> <work folder>
# It writes restore.tar with the image files that the import replaces with the
# template's, and image-files.txt.gz with the path of each file of the image.
# Then it starts a read-only registry on port 5000. It prints the digest.
set -euo pipefail

inputs=$1
work=$2
registry='registry:2.8.3@sha256:a3d8aaa63ed8681a604f1dea0aa03f100d5895b6a58ace528858a7b332415373'
image=localhost:5000/conductive-instabox-base:build
accept='Accept: application/vnd.oci.image.index.v1+json, application/vnd.docker.distribution.manifest.list.v2+json, application/vnd.docker.distribution.manifest.v2+json, application/vnd.oci.image.manifest.v1+json'

wait_registry() {
  for _ in $(seq 1 60); do
    curl -sf http://127.0.0.1:5000/v2/ >/dev/null && return 0
    sleep 1
  done
  return 1
}

mkdir -p "$work"
docker build --progress=plain -t "$image" \
  -f "$inputs/image/instabox/Dockerfile" "$inputs" >"$work/build.log" 2>&1
mapfile -t paths < <(python3 -c \
  'import json, sys; print("\n".join(json.load(open(sys.argv[1]))["restorePaths"]))' \
  "$inputs/image/instabox/base-list.json")
docker run --rm --network none --user root --entrypoint tar "$image" \
  -C / -cpf - "${paths[@]}" >"$work/restore.tar"
docker run --rm --network none --user root --entrypoint find "$image" \
  / -xdev \( -type f -o -type l \) -print | gzip -9 >"$work/image-files.txt.gz"
docker volume create cnd-registry >/dev/null
docker run -d --name cnd-registry-push -p 127.0.0.1:5000:5000 \
  -v cnd-registry:/var/lib/registry "$registry" >/dev/null
wait_registry
docker push "$image" >"$work/push.log" 2>&1
digest=$(curl -sfI -H "$accept" \
  http://127.0.0.1:5000/v2/conductive-instabox-base/manifests/build |
  tr -d '\r' | awk -F': ' 'tolower($1)=="docker-content-digest"{print $2}')
docker rm -f cnd-registry-push >/dev/null
docker run -d --name cnd-registry --restart unless-stopped -p 5000:5000 \
  -e 'REGISTRY_STORAGE_MAINTENANCE_READONLY={"enabled":true}' \
  -v cnd-registry:/var/lib/registry "$registry" >/dev/null
wait_registry
printf '{"digest":"%s"}\n' "$digest" >"$work/result.json"
cat "$work/result.json"
