#!/bin/sh
# Offline by default. Optional authenticated fixed-command probe, no general execution.
set -eu
export XTABLES_LOCKFILE=/tmp/nod-workspace-xtables.lock
workspace_uid=$(id -u node)
[ "$(ls /sys/class/net | sort | tr '\n' ' ')" = 'eth0 lo ' ] || { echo 'FAIL: unexpected workspace network interfaces'; exit 1; }
rm -rf /run/nod-workspace-gateway /run/nod-workspace
peer_config=$(timeout --kill-after=5s 160s node /app/prepare-config.mjs) || exit 1
peer=${peer_config%% *}
mode=${peer_config#* }
command_flag=
if [ "$mode" = commands ]; then command_flag=--commands; fi
ip6tables-restore --wait 10 <<'RULES'
*filter
:INPUT DROP [0:0]
:FORWARD DROP [0:0]
:OUTPUT DROP [0:0]
-A INPUT -i lo -j ACCEPT
-A OUTPUT -o lo -j ACCEPT
COMMIT
RULES
{
    printf '%s\n' '*filter' ':INPUT DROP [0:0]' ':FORWARD DROP [0:0]' ':OUTPUT DROP [0:0]' '-A INPUT -i lo -j ACCEPT' '-A OUTPUT -o lo -j ACCEPT'
    if [ -n "$peer" ]; then
        printf '%s\n' "-A INPUT -s $peer/32 -p tcp --dport 9593 -m conntrack --ctstate NEW,ESTABLISHED -j ACCEPT" "-A OUTPUT -d $peer/32 -p tcp --sport 9593 -m conntrack --ctstate ESTABLISHED -j ACCEPT"
    fi
    printf '%s\n' COMMIT
} | iptables-restore --wait 10
echo NOD_WORKSPACE_OFFLINE_FIREWALL_READY
[ -d /data ] && [ ! -L /data ] || exit 1
chown 0:0 /data
chmod 0711 /data
if [ -e /data/options.json ]; then
    [ -f /data/options.json ] && [ ! -L /data/options.json ] || exit 1
    chown 0:0 /data/options.json
    chmod 0600 /data/options.json
fi
for dir in /data/workspaces /data/workspace-home; do
    [ ! -L "$dir" ] || exit 1
    mkdir -p "$dir"
    chmod 0700 "$dir"
done
# This runs before starting the worker. Follow neither symlinks nor mounts,
# and preserve group ownership. An interrupted migration can run again.
migration=/data/.workspace-uid-61043
[ ! -L "$migration" ] || exit 1
if [ ! -f "$migration" ]; then
    find /data/workspaces /data/workspace-home -xdev -uid 1000 -exec chown -h -- "$workspace_uid" {} +
    (umask 077; : > "$migration")
fi
chown "$workspace_uid:1000" /data/workspaces /data/workspace-home
# Bots use distinct kernel UIDs. Allow traversal of known task paths,
# but no listing of the task root and no access to private HOME.
chmod 0711 /data/workspaces
chmod 0700 /data/workspace-home
if [ -L /workspace ]; then
    [ "$(readlink /workspace)" = /data/workspaces ] || exit 1
else
    [ -d /workspace ] || exit 1
    rmdir /workspace
    ln -s /data/workspaces /workspace
fi
[ -d /home/node ] && [ ! -L /home/node ] || exit 1
# Preserve the image home; use a separate private persistent HOME.
cd /workspace
as_worker() {
    env -i PATH=/opt/nod-artifacts/bin:/usr/local/bin:/usr/bin:/bin HOME=/data/workspace-home LANG=C.UTF-8 setpriv --reuid="$workspace_uid" --regid=1000 --clear-groups --no-new-privs --bounding-set=-all --inh-caps=-all --ambient-caps=-all "$@"
}
if [ -z "$peer" ]; then
    {
        node /app/pairing-receiver.mjs <&3 3<&- &
        pairing_pid=$!
    } 3<&0
    trap 'kill "$pairing_pid" 2>/dev/null || true' EXIT
    trap 'exit 0' TERM INT
    as_worker /opt/nod-artifacts/bin/python /opt/nod-workspace-selftest.py
    exit $?
fi
as_worker /opt/nod-artifacts/bin/python /opt/nod-workspace-selftest.py --once
mkdir -m 0750 /run/nod-workspace
# With command execution enabled, the broker owns the socket directory so
# ordinary command users cannot replace the broker endpoint.
if [ -n "$command_flag" ]; then
    chown 0:1000 /run/nod-workspace
else
    chown "$workspace_uid:1000" /run/nod-workspace
fi
worker_pid=
gateway_pid=
pairing_pid=
cleanup() {
    [ -z "$pairing_pid" ] || kill "$pairing_pid" 2>/dev/null || true
    [ -z "$pairing_pid" ] || wait "$pairing_pid" 2>/dev/null || true
    [ -z "$gateway_pid" ] || kill "$gateway_pid" 2>/dev/null || true
    [ -z "$worker_pid" ] || kill "$worker_pid" 2>/dev/null || true
    [ -z "$gateway_pid" ] || wait "$gateway_pid" 2>/dev/null || true
    [ -z "$worker_pid" ] || wait "$worker_pid" 2>/dev/null || true
    rm -rf /run/nod-workspace-gateway /run/nod-workspace
}
trap cleanup EXIT
trap 'exit 0' TERM INT
{
    node /app/pairing-receiver.mjs <&3 3<&- &
    pairing_pid=$!
} 3<&0
# A narrow root identity broker is needed to spawn per-bot processes with
# uid>=100000. It only accepts pinned command protocol through a private socket;
# actual commands always drop to node or to the validated bot UID.
if [ -n "$command_flag" ]; then
    # Drop network-administration capability after the offline firewall is set.
    env -i PATH=/opt/nod-artifacts/bin:/usr/local/bin:/usr/bin:/bin HOME=/data/workspace-home LANG=C.UTF-8 \
      setpriv --bounding-set=-net_admin --inh-caps=-all --ambient-caps=-all \
      node /app/probe-worker.mjs "$command_flag" &
else
    as_worker node /app/probe-worker.mjs &
fi
worker_pid=$!
for i in $(seq 1 15); do
    if as_worker test -S /run/nod-workspace/control.sock; then break; fi
    kill -0 "$worker_pid" || exit 1
    sleep 1
done
as_worker test -S /run/nod-workspace/control.sock || exit 1
env -i PATH=/usr/local/bin:/usr/bin:/bin setpriv --reuid=1001 --regid=1000 --clear-groups --no-new-privs --bounding-set=-all --inh-caps=-all --ambient-caps=-all node /app/transport.mjs gateway /run/nod-workspace-gateway/settings.json &
gateway_pid=$!
while kill -0 "$worker_pid" && kill -0 "$gateway_pid"; do
    sleep 2 & wait $!
done
exit 1
