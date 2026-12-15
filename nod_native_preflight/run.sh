#!/bin/sh
set -eu
umask 077
root=/data/nod-native-v1
mkdir -p "$root"
chmod 0711 "$root"
server_pid=
ingress_pid=
pairing_pid=
bridge_pid=
runtime_diagnostic_pid=
workspace_diagnostic_pid=
diagnostic_pid=
socket=$(mktemp -d /tmp/nod-pg.XXXXXX)
chown postgres:postgres "$socket"
cleanup() {
    if [ -n "$pairing_pid" ]; then
        kill "$pairing_pid" 2>/dev/null || true
        wait "$pairing_pid" 2>/dev/null || true
    fi
    if [ -n "$runtime_diagnostic_pid" ]; then
        kill "$runtime_diagnostic_pid" 2>/dev/null || true
        wait "$runtime_diagnostic_pid" 2>/dev/null || true
    fi
    if [ -n "$workspace_diagnostic_pid" ]; then
        kill "$workspace_diagnostic_pid" 2>/dev/null || true
        wait "$workspace_diagnostic_pid" 2>/dev/null || true
    fi
    if [ -n "$diagnostic_pid" ]; then
        kill "$diagnostic_pid" 2>/dev/null || true
        wait "$diagnostic_pid" 2>/dev/null || true
    fi
    if [ -n "$bridge_pid" ]; then
        kill "$bridge_pid" 2>/dev/null || true
        wait "$bridge_pid" 2>/dev/null || true
    fi
    rm -rf /run/nod-browser-client /run/nod-workspace-client
    if [ -n "$ingress_pid" ]; then
        kill "$ingress_pid" 2>/dev/null || true
        wait "$ingress_pid" 2>/dev/null || true
    fi
    if [ -n "$server_pid" ]; then
        kill "$server_pid" 2>/dev/null || true
        wait "$server_pid" 2>/dev/null || true
    fi
    gosu postgres pg_ctl -D "$root/db" -m fast -w stop >/dev/null 2>&1 || true
    rm -rf -- "$socket"
}
trap cleanup EXIT
trap 'exit 0' TERM INT
if [ ! -f "$root/secrets" ]; then
    [ ! -e "$root/db" ] && [ ! -e "$root/nod" ] || { echo 'FAIL: missing persistent secrets'; exit 1; }
    temp=$(mktemp "$root/secrets.XXXXXX")
    { openssl rand -hex 32; openssl rand -hex 32; openssl rand -base64 32; } > "$temp"
    chmod 0600 "$temp"
    mv "$temp" "$root/secrets"
fi
chmod 0600 "$root/secrets"
{
    IFS= read -r password
    IFS= read -r token
    IFS= read -r vault
} < "$root/secrets"
printf '%s\n%s\n' "$password" "$token" | grep -Eq '^[0-9a-f]{64}$'
[ "${#password}" -eq 64 ] && [ "${#token}" -eq 64 ]
case "$password$token" in *[!0-9a-f]*) echo 'FAIL: malformed persistent credentials'; exit 1;; esac
printf '%s\n' "$vault" | grep -Eq '^[A-Za-z0-9+/]{43}=$'
installation_state=existing
if [ ! -e "$root/db" ]; then
    installation_state=new
    newdb=$(mktemp -d "$root/db-init.XXXXXX")
    chown postgres:postgres "$newdb"
    gosu postgres initdb -D "$newdb" --auth-local=peer --auth-host=scram-sha-256 -U postgres >/dev/null
    mv "$newdb" "$root/db"
    echo NOD_NATIVE_STORAGE_CREATED
else
    [ -f "$root/db/PG_VERSION" ] || { echo 'FAIL: incomplete persistent database'; exit 1; }
    echo NOD_NATIVE_STORAGE_REUSED
fi
mkdir -p "$root/nod"
chown node:node "$root/nod"
chmod 0700 "$root/nod"
gosu postgres pg_ctl -D "$root/db" -l "$root/db/server.log" -o "-h 127.0.0.1 -p 5432 -k $socket" -w start >/dev/null
# The OS upgrade can change libc sort order. Repair before serving requests.
# Each statement runs separately. A failed REINDEX leaves the previous
# version recorded so the next start retries instead of masking the error.
check_collation() {
    gosu postgres psql -X -h "$socket" -U postgres -v ON_ERROR_STOP=1 -q -d "$1" <<'SQL'
SELECT datcollversion IS DISTINCT FROM pg_database_collation_actual_version(oid) AS changed,
       current_database() AS dbname
FROM pg_database WHERE datname=current_database() \gset
\if :changed
\echo NOD_COLLATION_REINDEX_START :dbname
REINDEX DATABASE :"dbname";
ALTER DATABASE :"dbname" REFRESH COLLATION VERSION;
SELECT datcollversion IS NOT DISTINCT FROM pg_database_collation_actual_version(oid) AS repaired
FROM pg_database WHERE datname=current_database() \gset
\if :repaired
\echo NOD_COLLATION_REINDEX_OK :dbname
\else
DO $check$ BEGIN RAISE EXCEPTION 'Database collation version still mismatched'; END $check$;
\endif
\endif
SQL
}
# CREATE DATABASE copies template1. Leave the pristine template0 alone.
check_collation template1
check_collation postgres
{
    printf "SELECT 'CREATE ROLE nod LOGIN PASSWORD ''%s''' WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname='nod');\n" "$password"
    printf '\\gexec\n'
    printf "SELECT 'CREATE DATABASE nod OWNER nod' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname='nod');\n"
    printf '\\gexec\n'
} | gosu postgres psql -h "$socket" -U postgres -v ON_ERROR_STOP=1 -q postgres >/dev/null
check_collation nod
echo NOD_NATIVE_POSTGRES_OK
export NODE_ENV=production NOD_ENVIRONMENT=production NOD_HOST=127.0.0.1 PORT=4310 NOD_PUBLIC_URL=http://localhost:4310
export NOD_DATA_ROOT="$root/nod" NOD_AUTH_TOKEN="$token" NOD_VAULT_KEY="$vault"
export DATABASE_URL="postgresql://nod:$password@127.0.0.1:5432/nod"
export DOCKER_HOST=tcp://127.0.0.1:2375 WORKSPACE_CONTAINER=nod-workspace-unavailable BROWSER_CONTAINER=nod-browser-unavailable
export HOME=/home/node
pairing_status=$(node /app/pairing-state.mjs "$installation_state") || { echo "FAIL: invalid pairing migration state"; exit 1; }
echo "$pairing_status"
rm -rf /run/nod-browser-client
NOD_HA_BROWSER_REMOTE=
if [ "$pairing_status" != NOD_PAIRING_MIGRATION_PENDING ] && browser_flag=$(node /app/browser-config.mjs) && [ "$browser_flag" = 1 ]; then
    NOD_HA_BROWSER_REMOTE=1
    echo NOD_BROWSER_CLIENT_CONFIGURED
fi
export NOD_HA_BROWSER_REMOTE
rm -rf /run/nod-workspace-client
workspace_probe=
workspace_runtime_probe=
NOD_HA_WORKSPACE_REMOTE=
if [ "$pairing_status" != NOD_PAIRING_MIGRATION_PENDING ] && workspace_flag=$(node /app/workspace-config.mjs) && [ "$workspace_flag" = 1 ]; then
    workspace_probe=$(node -p 'JSON.parse(require("node:fs").readFileSync("/run/nod-workspace-client/settings.json","utf8")).probeEnabled ? "1" : ""')
    NOD_HA_WORKSPACE_REMOTE=$(node -p 'JSON.parse(require("node:fs").readFileSync("/run/nod-workspace-client/settings.json","utf8")).runtimeEnabled ? "1" : ""')
    workspace_runtime_probe=$(node -p 'JSON.parse(require("node:fs").readFileSync("/run/nod-workspace-client/settings.json","utf8")).runtimeProbe ? "1" : ""')
    echo NOD_WORKSPACE_CLIENT_CONFIGURED
fi
export NOD_HA_WORKSPACE_REMOTE
gosu node node --import tsx src/server/index.ts > "$root/server.log" 2>&1 &
server_pid=$!
for attempt in $(seq 1 90); do
    if gosu node node /app/healthcheck.mjs >/dev/null 2>&1; then
        echo NOD_NATIVE_SERVER_HEALTH_OK
        if [ "$NOD_HA_WORKSPACE_REMOTE" = 1 ]; then
            grep '^NOD_HA_WORKSPACE_RUNTIME_CONNECTED' "$root/server.log" || { echo 'FAIL: workspace runtime not connected'; exit 1; }
        fi
        env -i PATH=/usr/local/bin:/usr/bin:/bin gosu nodrelay node /app/ha-mcp-bridge.mjs &
        bridge_pid=$!
        for i in $(seq 1 10); do
            if node -e 'fetch("http://127.0.0.1:9591/mcp").then(r=>process.exit(r.status===401?0:1)).catch(()=>process.exit(1))'; then break; fi
            sleep 1
        done
        node -e 'fetch("http://127.0.0.1:9591/mcp").then(r=>process.exit(r.status===401?0:1)).catch(()=>process.exit(1))' || { echo 'FAIL: HA MCP bridge not listening'; exit 1; }
        printf '%s\n' "$token" | env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=/home/node NOD_UPSTREAM_ORIGIN="$NOD_PUBLIC_URL" gosu node node /app/ingress.mjs &
        ingress_pid=$!
        for i in $(seq 1 10); do
            if node -e 'fetch("http://127.0.0.1:8099/").then(r=>{process.exit(r.status===403?0:1)}).catch(()=>process.exit(1))'; then break; fi
            sleep 1
        done
        node -e 'fetch("http://127.0.0.1:8099/").then(r=>{process.exit(r.status===403?0:1)}).catch(()=>process.exit(1))' || { echo 'FAIL: ingress access restriction'; exit 1; }
        {
            env -i PATH=/usr/local/bin:/usr/bin:/bin node /app/pairing-receiver.mjs <&3 3<&- &
            pairing_pid=$!
        } 3<&0
        echo NOD_NATIVE_INGRESS_DIRECT_DENIED
        echo 'PASS: native Nod and PostgreSQL running persistently on loopback'
        # Public browser startup probing is retired; keep diagnostics synthetic.
        if [ "$workspace_probe" = 1 ]; then
            env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=/home/node gosu node node --import tsx /app/workspace-diagnostic.mjs &
            workspace_diagnostic_pid=$!
        fi
        if [ "$workspace_runtime_probe" = 1 ]; then
            env -i PATH=/usr/local/bin:/usr/bin:/bin HOME=/home/node NOD_HA_BROWSER_REMOTE="$NOD_HA_BROWSER_REMOTE" gosu node node --import tsx /app/check-workspace-runtime.mjs &
            runtime_diagnostic_pid=$!
        fi
        while kill -0 "$bridge_pid" 2>/dev/null && kill -0 "$server_pid" 2>/dev/null && kill -0 "$ingress_pid" 2>/dev/null && gosu postgres pg_ctl -D "$root/db" status >/dev/null 2>&1; do
            sleep 5 &
            wait $!
        done
        echo 'FAIL: persistent service stopped'
        exit 1
    fi
    kill -0 "$server_pid" 2>/dev/null || break
    sleep 2
done
echo 'FAIL: native server health check'
exit 1
