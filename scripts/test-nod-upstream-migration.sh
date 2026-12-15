#!/usr/bin/env bash
# Synthetic CI only. No HA host, production data or live credentials.
set -euo pipefail
baseline_version="${1:?previous Server version required}"
baseline_ref="${2:?previous immutable release tag required}"
baseline_commit="${3:?previous immutable release commit required}"
candidate="${4:?candidate image required}"
[[ "$baseline_version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
[[ "$baseline_ref" =~ ^nod-apps-v[0-9]+\.[0-9]+\.[0-9]+$ ]]
[[ "$baseline_commit" =~ ^[0-9a-f]{40}$ ]]
test "$(git rev-parse "$baseline_ref^{commit}")" = "$baseline_commit"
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
# Exercise a real text index across libc versions and verify its physical rebuild.
db_query() {
  docker exec "$container" sh -ec 'exec gosu postgres psql -XAtq -h "$(dirname /tmp/nod-pg.*/.s.PGSQL.5432)" -U postgres -d nod -v ON_ERROR_STOP=1 -c "$1"' sh "$1"
}
db_query "CREATE SCHEMA ci_collation; CREATE TABLE ci_collation.words (word text PRIMARY KEY); INSERT INTO ci_collation.words VALUES ('ábaco'),('niño'),('zeta');"
index_file="SELECT pg_relation_filenode('ci_collation.words_pkey'::regclass)"
old_index=$(db_query "$index_file")
old_locale=$(db_query "SELECT datcollversion FROM pg_database WHERE datname='nod'")
test -n "$old_locale"
verify_words() {
  test "$(db_query "SET enable_seqscan=off; SELECT count(*) FROM ci_collation.words WHERE word IN ('ábaco','niño','zeta')")" = 3
}
snapshot=$(docker exec -i "$container" node --import tsx --input-type=module - seed < nod_native_preflight/check-migration.mjs)
pairing_id=000000000000000000000000000000cc
printf '{"version":1,"id":"%s","pairings":{"browser":{"enabled":false,"host":"test-nod-browser-preflight","key":"%064d"},"workspace":{"enabled":false,"host":"test-nod-workspace-preflight","key":"%064d"}}}\n' "$pairing_id" 1 2 |
  timeout --kill-after=3s 10s docker attach --sig-proxy=false "$container" >/dev/null ||
  case "$?" in 124|137) ;; *) exit 1 ;; esac
docker logs "$container" > "$log" 2>&1
grep -Fq "NOD_PAIRING_COMMITTED $pairing_id" "$log"
pairing_fingerprint=$(docker exec "$container" sha256sum /data/nod-native-v1/pairing-managed.json)
check_pairing() {
  test "$(docker exec "$container" sha256sum /data/nod-native-v1/pairing-managed.json)" = "$pairing_fingerprint"
  test "$(docker exec "$container" stat -c %a /data/nod-native-v1/pairing-managed.json)" = 600
}
check_pairing
stop
# Snapshot only after the previous server and database have stopped.
copy_volume "$live" "$backup"
# CI runners can share a libc version across both images. Exercise the
# mismatch path deterministically on the disposable live volume only.
# Keep the already stopped backup pristine for the restore test.
start "$baseline" "$live" NOD_NATIVE_STORAGE_REUSED
db_query "UPDATE pg_database SET datcollversion='ci-stale' WHERE datname IN ('template1','postgres','nod')"
stop
start "$candidate" "$live" NOD_NATIVE_STORAGE_REUSED
new_locale=$(db_query "SELECT pg_database_collation_actual_version(oid) FROM pg_database WHERE datname='nod'")
new_index=$(db_query "$index_file")
test -n "$new_locale"
for db in template1 postgres nod; do grep -Fxq "NOD_COLLATION_REINDEX_OK $db" "$log"; done
test "$old_index" != "$new_index"
echo "NOD_COLLATION_MIGRATION_OK simulated mismatch -> $new_locale"
test "$(db_query "SELECT count(*) FROM pg_database WHERE datname IN ('template1','postgres','nod') AND datcollversion IS DISTINCT FROM pg_database_collation_actual_version(oid)")" = 0
verify_words
docker exec -i "$container" node --import tsx --input-type=module - verify "$snapshot" < nod_native_preflight/check-migration.mjs
check_pairing
stop
start "$candidate" "$live" NOD_NATIVE_STORAGE_REUSED
if grep -Eq 'NOD_COLLATION_REINDEX_START|collation version mismatch' "$log"; then exit 1; fi
test "$new_index" = "$(db_query "$index_file")"
verify_words
echo NOD_COLLATION_SECOND_BOOT_OK
docker exec -i "$container" node --import tsx --input-type=module - verify "$snapshot" < nod_native_preflight/check-migration.mjs
check_pairing
stop
echo NOD_CURRENT_STABLE_UPGRADE_OK
# Restore to a new volume; never attempt a downgrade on migrated PostgreSQL files.
copy_volume "$backup" "$restore"
start "$baseline" "$restore" NOD_NATIVE_STORAGE_REUSED
test "$old_index" = "$(db_query "$index_file")"
test "$old_locale" = "$(db_query "SELECT datcollversion FROM pg_database WHERE datname='nod'")"
verify_words
docker exec -i "$container" node --import tsx --input-type=module - verify "$snapshot" < nod_native_preflight/check-migration.mjs
check_pairing
stop
echo NOD_CURRENT_STABLE_BACKUP_RESTORE_OK
