#!/usr/bin/env bash

set -euo pipefail

DB_CONTAINER="postgress-schooladmissions-local"
mode="${1:-all}"

if [[ "$mode" != all && "$mode" != api ]]; then
  printf 'Usage: %s [all|api]\n' "$0" >&2
  exit 1
fi

command -v podman >/dev/null 2>&1 || {
  printf 'Error: podman is required.\n' >&2
  exit 1
}

if [[ "$mode" == all ]]; then
  printf 'Stopping API and UI...\n'
else
  printf 'Stopping API...\n'
fi
pkill -f 'SchoolAdmissions.API/bin/.*SchoolAdmissions.API' 2>/dev/null || true
if [[ "$mode" == all ]]; then
  pkill -f 'ng serve --proxy-config proxy.conf.json' 2>/dev/null || true
fi

printf 'Stopping PostgreSQL...\n'
podman stop "$DB_CONTAINER" 2>/dev/null || true

if [[ "$mode" == all ]]; then
  printf 'UI, API, and PostgreSQL stopped. Database volume was preserved.\n'
else
  printf 'API and PostgreSQL stopped. Database volume was preserved.\n'
fi