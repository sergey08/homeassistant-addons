#!/usr/bin/env bash
# Synthetic CI only. No HA host, production data or live credentials.
set -euo pipefail
baseline_version="${1:?previous Server version required}"
baseline_ref="${2:?previous immutable release tag required}"
candidate="${3:?candidate image required}"
[[ "$baseline_version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
[[ "$baseline_ref" =~ ^nod-apps-v[0-9]+\.[0-9]+\.[0-9]+$ ]]
baseline="ghcr.io/sergey08/nod-server-amd64:$baseline_version"
docker pull "$baseline"
revision=$(docker inspect -f '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$baseline")
[[ "$revision" =~ ^[0-9a-f]{40}$ ]]
git merge-base --is-ancestor "$revision" "$baseline_ref"
test "$(git rev-parse "$revision:nod_native_preflight")" = "$(git rev-parse "$baseline_ref:nod_native_preflight")"
baseline=$(docker inspect -f '{{.Id}}' "$baseline")
container=nod-upstream-migration
live=nod-upstream-live
backup=nod-upstream-backup
restore=nod-upstream-restore
log=$(mktemp)
cleanup() {
  docker logs "$container" 2>&1 || true
  docker rm -f "$container" 2>/dev/null || true
  docker volume rm "$live" "$backup" "$restore" 2>/dev/null || true
  rm -f "$log"
}
for volume in "$live" "$backup" "$restore"; do
  if docker volume inspect "$volume" >/dev/null 2>&1; then echo "Refusing existing volume: $volume"; exit 1; fi
done
if docker container inspect "$container" >/dev/null 2>&1; then echo 'Refusing existing container'; exit 1; fi
trap cleanup EXIT
# Only create disposable named volumes after checking they did not exist.
for volume in "$live" "$backup" "$restore"; do docker volume create "$volume" >/dev/null; done
start() {
  docker run -di --name "$container" --network none -v "$2:/data" "$1"
  for attempt in {1..125}; do
    docker logs "$container" > "$log" 2>&1
    if grep -q '^FAIL:' "$log"; then cat "$log"; return 1; fi
    if grep -q '^PASS:' "$log"; then
      grep -q "^$3" "$log"
      return
    fi
    test "$(docker inspect -f '{{.State.Running}}' "$container")" = true
    sleep 2
  done
  cat "$log"; return 1
}
stop() {
  docker stop -t 45 "$container" >/dev/null
  test "$(docker inspect -f '{{.State.ExitCode}}' "$container")" = 0
  docker rm "$container" >/dev/null
}
copy_volume() {
  docker run --rm --network none --user 0:0 -v "$1:/from:ro" -v "$2:/to" --entrypoint bash "$candidate" -euo pipefail -c '
    test -z "$(ls -A /to)"
    tar --numeric-owner -C /from -cpf - . | tar --numeric-owner -C /to -xpf -
  '
}
docker run --rm --network none -v "$live:/data" --entrypoint node "$candidate" \
  -e 'require("fs").writeFileSync("/data/options.json","{}",{mode:0o600})'
start "$baseline" "$live" NOD_NATIVE_STORAGE_CREATED
snapshot=$(docker exec -i "$container" node --import tsx --input-type=module - seed < nod_native_preflight/check-migration.mjs)
stop
# Snapshot only after the previous server and database have stopped.
copy_volume "$live" "$backup"
start "$candidate" "$live" NOD_NATIVE_STORAGE_REUSED
docker exec -i "$container" node --import tsx --input-type=module - verify "$snapshot" < nod_native_preflight/check-migration.mjs
stop
start "$candidate" "$live" NOD_NATIVE_STORAGE_REUSED
docker exec -i "$container" node --import tsx --input-type=module - verify "$snapshot" < nod_native_preflight/check-migration.mjs
stop
echo NOD_CURRENT_STABLE_UPGRADE_OK
# Restore to a new volume; never attempt a downgrade on migrated PostgreSQL files.
copy_volume "$backup" "$restore"
start "$baseline" "$restore" NOD_NATIVE_STORAGE_REUSED
docker exec -i "$container" node --import tsx --input-type=module - verify "$snapshot" < nod_native_preflight/check-migration.mjs
stop
echo NOD_CURRENT_STABLE_BACKUP_RESTORE_OK
