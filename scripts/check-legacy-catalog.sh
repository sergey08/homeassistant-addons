#!/usr/bin/env bash
set -euo pipefail
# Run from a clean clone. Fetch refs without changing local branches.
git fetch --no-tags origin main feat/moonraker-safeprint-beta-catalog feat/nod-home-assistant
status=0
check() {
  local branch="$1"; shift
  local path canonical legacy
  for path in "$@"; do
    canonical=$(git rev-parse --verify "origin/main:$path")
    legacy=$(git rev-parse --verify "origin/$branch:$path")
    if [[ "$canonical" == "$legacy" ]]; then
      printf 'OK %s %s\n' "$branch" "$path"
    else
      printf 'DRIFT %s %s\n' "$branch" "$path"
      git diff --stat "origin/$branch" origin/main -- "$path"
      status=1
    fi
  done
}
check feat/moonraker-safeprint-beta-catalog moonraker_mcp_safeprint_beta
check feat/nod-home-assistant nod_native_preflight nod_browser_preflight nod_workspace_preflight
exit "$status"
