#!/bin/sh
set -eu
OPTIONS=/data/options.json
if [ ! -f "$OPTIONS" ]; then
  echo "Missing Home Assistant options" >&2
  exit 1
fi
MOONRAKER_URL="$(jq -er '.moonraker_url | select(type=="string" and length>0)' "$OPTIONS")"
export MOONRAKER_URL
MOONRAKER_API_KEY="$(jq -er 'if .moonraker_api_key == null then "" else .moonraker_api_key | select(type=="string") end' "$OPTIONS")"
export MOONRAKER_API_KEY
MCP_HTTP_TOKEN="$(jq -er 'if .mcp_http_token == null then "" else .mcp_http_token | select(type=="string") end' "$OPTIONS")"
export MCP_HTTP_TOKEN
MCP_ENABLE_TUNNEL="$(jq -r 'if .enable_tunnel == null then "false" elif (.enable_tunnel | type) == "boolean" then (.enable_tunnel | tostring) else error("enable_tunnel must be boolean") end' "$OPTIONS")"
MCP_TUNNEL_ID="$(jq -er 'if .tunnel_id == null then "" else .tunnel_id | select(type=="string") end' "$OPTIONS")"
export MCP_TUNNEL_ID
if [ -z "$MCP_HTTP_TOKEN" ]; then
  echo "Configure a nonempty MCP HTTP token" >&2
  exit 1
fi
MCP_WRITE_ENABLED="$(jq -er 'if .enable_write_actions == null then "false" elif (.enable_write_actions | type) == "boolean" then (.enable_write_actions | tostring) else error("enable_write_actions must be boolean") end' "$OPTIONS")"
MCP_ALLOWED_PROFILES="$(jq -ecr --argjson master "$MCP_WRITE_ENABLED" '[["jobqueue", .enable_jobqueue], ["files", .enable_files], ["objects", .enable_objects], ["history", .enable_history], ["sensors", .enable_sensors], ["spoolman", .enable_spoolman], ["power", .enable_power], ["u1_status", .enable_u1_status], ["print_pause", .allow_print_pause], ["print_resume", .allow_print_resume], ["print_cancel", .allow_print_cancel], ["print_start", .allow_print_start], ["gcode_upload", .allow_gcode_upload]] | if all(.[]; .[1] == null or (.[1] | type) == "boolean") then map(select(.[1] == true and ($master or ((.[0] | startswith("print_") | not) and .[0] != "gcode_upload"))) | .[0]) else error("Optional MCP profiles must be boolean") end' "$OPTIONS")"
export MCP_ALLOWED_PROFILES
# Fail before starting the gateway if the optional tunnel cannot authenticate.
# The tunnel process runs as UID 65534; do not loosen private key permissions.
if [ "$MCP_ENABLE_TUNNEL" = "true" ]; then
  # Install verified bundled tunnel-client and securely import the HA password field.
  # Existing DEV4 private assets remain valid if the new password field is blank.
  python3 /opt/moonraker-mcp/tunnel_autosetup.py || exit 1
  if [ -z "$MCP_TUNNEL_ID" ] ||
     [ ! -f /data/tunnel/api-key ] ||
     [ ! -f /data/tunnel/bin/tunnel-client ] ||
     ! su-exec 65534:65534 test -r /data/tunnel/api-key ||
     ! su-exec 65534:65534 test -x /data/tunnel/bin/tunnel-client; then
    echo "Tunnel configuration incomplete or inaccessible to runtime UID" >&2
    exit 1
  fi
  if ! python3 -c 'import os,stat; p="/data/tunnel/api-key"; s=os.stat(p); assert stat.S_ISREG(s.st_mode) and not (s.st_mode & 0o077) and s.st_uid == 65534'; then
    echo "Tunnel API key must be a private regular file owned by UID 65534" >&2
    exit 1
  fi
fi
# Provision staging only when BOTH write gates are enabled. Read-only
# deployments (including read-only rootfs smoke tests) must never mutate /data.
if [ "$MCP_WRITE_ENABLED" = "true" ] &&
   printf '%s' "$MCP_ALLOWED_PROFILES" | jq -e 'index("gcode_upload") != null' >/dev/null; then
  STAGING_DIR=/data/safe-gcode-staging
  if [ -L "$STAGING_DIR" ]; then
    echo "Unsafe G-code staging directory symlink" >&2
    exit 1
  fi
  if [ ! -e "$STAGING_DIR" ]; then
    (umask 077; mkdir "$STAGING_DIR")
  fi
  if [ ! -d "$STAGING_DIR" ] || [ -L "$STAGING_DIR" ]; then
    echo "Unsafe G-code staging directory" >&2
    exit 1
  fi
  chown 65534:65534 "$STAGING_DIR"
  chmod 700 "$STAGING_DIR"
fi
# Private persistent journal, only for enabled physical control profiles.
if printf '%s' "$MCP_ALLOWED_PROFILES" | jq -e 'any(.[]; startswith("print_"))' >/dev/null; then
  JOURNAL_DIR=/data/safe-print-journal
  if [ -L "$JOURNAL_DIR" ]; then
    echo "Unsafe print journal directory" >&2
    exit 1
  fi
  if [ ! -e "$JOURNAL_DIR" ]; then
    (umask 077; mkdir "$JOURNAL_DIR")
  fi
  if [ ! -d "$JOURNAL_DIR" ] || [ -L "$JOURNAL_DIR" ]; then
    echo "Unsafe print journal directory" >&2
    exit 1
  fi
  chown 65534:65534 "$JOURNAL_DIR"
  chmod 700 "$JOURNAL_DIR"
fi
export MCP_HTTP_HOST=127.0.0.1
export MCP_HTTP_PORT=8766
export MOONRAKER_ENABLE_ADMIN=false
export MOONRAKER_TOKEN_FILE=/data/moonraker-token.json
# Keep upstream bound to loopback. Never expose its unfiltered tool set.
# Keep stdin open: upstream serves both stdio and HTTP and exits when stdio closes.
mkfifo /run/moonraker-stdin
chown 65534:65534 /run/moonraker-stdin
# Redirections are executed by the shell, so run the shells as the
# unprivileged FIFO owner as well. Supervisor containers may lack DAC override.
su-exec 65534:65534 sh -c 'exec tail -f /dev/null > /run/moonraker-stdin' &
KEEPALIVE_PID=$!
su-exec 65534:65534 sh -c 'exec /usr/local/bin/mcp-raker < /run/moonraker-stdin' &
UPSTREAM_PID=$!
TUNNEL_PID=""
GATEWAY_PID=""
HOUSEKEEPER_PID=""
cleanup() {
  if [ -n "$HOUSEKEEPER_PID" ]; then
    kill "$HOUSEKEEPER_PID" 2>/dev/null || true
  fi
  if [ -n "$GATEWAY_PID" ]; then
    kill "$GATEWAY_PID" 2>/dev/null || true
  fi
  if [ -n "$TUNNEL_PID" ]; then
    kill "$TUNNEL_PID" 2>/dev/null || true
  fi
  kill "$UPSTREAM_PID" "$KEEPALIVE_PID" 2>/dev/null || true
  wait 2>/dev/null || true
}
trap cleanup EXIT
trap 'exit 143' INT TERM
cd /opt/moonraker-mcp
if [ "$MCP_ENABLE_TUNNEL" = "true" ]; then
  # Dedicated loopback bridge injects the bearer token without passing it in
  # tunnel-client command arguments or exposing an unauthenticated HA port.
  su-exec 65534:65534 python3 -u tunnel_runtime.py &
  TUNNEL_PID=$!
fi
su-exec 65534:65534 python3 -u gateway.py &
GATEWAY_PID=$!
if [ "$MCP_WRITE_ENABLED" = "true" ] &&
   printf '%s' "$MCP_ALLOWED_PROFILES" | jq -e 'index("gcode_upload") != null' >/dev/null; then
  su-exec 65534:65534 python3 -u staging_housekeeper.py &
  HOUSEKEEPER_PID=$!
fi

# Fail closed if any required child exits, including a successfully exiting
# tunnel-client. BusyBox ash wait -n has known edge cases in version 1.37,
# so inspect live child process states without relying on its exit status.
while :; do
  for pid in "$UPSTREAM_PID" "$KEEPALIVE_PID" "$GATEWAY_PID" ${TUNNEL_PID:+"$TUNNEL_PID"} ${HOUSEKEEPER_PID:+"$HOUSEKEEPER_PID"}; do
    if ! kill -0 "$pid" 2>/dev/null; then
      echo "Required Moonraker MCP process exited; stopping add-on" >&2
      exit 1
    fi
    # A zombie still answers kill -0 until reaped; treat it as an exit.
    if [ -r "/proc/$pid/stat" ] && [ "$(cut -d ' ' -f 3 "/proc/$pid/stat")" = "Z" ]; then
      echo "Required Moonraker MCP process stopped; stopping add-on" >&2
      exit 1
    fi
  done
  sleep 1
done
