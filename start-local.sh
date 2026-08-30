#!/usr/bin/env bash

set -euo pipefail

UI_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SYSTEM_DIR="$(cd "$UI_DIR/.." && pwd)"
API_DIR="$SYSTEM_DIR/School-Management-System-Api/api"
COMPOSE_FILE="$API_DIR/docker/docker-compose.local.yml"
COMPOSE_PROJECT="school-management-local"
DB_CONTAINER="postgress-schooladmissions-local"
ENV_FILE="$API_DIR/docker/.env"
mode="${1:-all}"

api_pid=""
ui_pid=""
db_started_by_script=false

fail() {
  printf 'Error: %s\n' "$1" >&2
  exit 1
}

case "$mode" in
  all|api) ;;
  *) fail "Usage: $0 [all|api]" ;;
esac

cleanup() {
  trap - INT TERM EXIT

  if [[ -n "$api_pid" ]] && kill -0 "$api_pid" 2>/dev/null; then
    kill "$api_pid" 2>/dev/null || true
  fi

  if [[ -n "$ui_pid" ]] && kill -0 "$ui_pid" 2>/dev/null; then
    kill "$ui_pid" 2>/dev/null || true
  fi

  if [[ "$db_started_by_script" == true ]]; then
    podman compose -p "$COMPOSE_PROJECT" -f "$COMPOSE_FILE" down
    if podman container exists "$DB_CONTAINER"; then
      podman stop "$DB_CONTAINER" >/dev/null || true
    fi
  fi
}

command -v podman >/dev/null 2>&1 || fail "podman is required."
command -v dotnet >/dev/null 2>&1 || fail ".NET SDK (dotnet) is required."
[[ -f "$COMPOSE_FILE" ]] || fail "Cannot find $COMPOSE_FILE."

if [[ "$mode" == all ]]; then
  command -v npm >/dev/null 2>&1 || fail "npm is required."
  [[ -d "$UI_DIR/node_modules" ]] || fail "UI dependencies are missing. Run 'npm install' in $UI_DIR."
fi

if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

if ! podman info >/dev/null 2>&1; then
  printf 'Starting the Podman machine...\n'
  podman machine start || fail "Podman is not running. Start a Podman machine and try again."
fi

podman compose version >/dev/null 2>&1 || fail "Podman Compose is required (try 'podman compose version')."

trap cleanup INT TERM EXIT

printf 'Starting PostgreSQL with Podman...\n'
if podman container exists "$DB_CONTAINER"; then
  db_state="$(podman inspect --format '{{.State.Status}}' "$DB_CONTAINER")"
  if [[ "$db_state" != "running" ]]; then
    podman start "$DB_CONTAINER" >/dev/null
    db_started_by_script=true
  fi
else
  podman compose -p "$COMPOSE_PROJECT" -f "$COMPOSE_FILE" up -d
  db_started_by_script=true
fi

printf 'Waiting for PostgreSQL to become healthy...\n'
for attempt in {1..30}; do
  health="$(podman inspect --format '{{.State.Health.Status}}' "$DB_CONTAINER" 2>/dev/null || true)"
  [[ "$health" == "healthy" ]] && break
  [[ "$health" == "unhealthy" ]] && fail "PostgreSQL container is unhealthy."
  [[ "$attempt" -eq 30 ]] && fail "Timed out waiting for PostgreSQL."
  sleep 1
done

printf 'Starting API on http://localhost:5005...\n'
(
  cd "$API_DIR/src/SchoolAdmissions.API" || exit
  ASPNETCORE_ENVIRONMENT=Development \
  ASPNETCORE_URLS=http://localhost:5005 \
  ConnectionStrings__PostgreSQL="Host=localhost;Port=5432;Database=${POSTGRES_DB:-SchoolAdmissionDb};Username=${POSTGRES_USER:-postgres};Password=${POSTGRES_PASSWORD:-postgres}" \
  dotnet run --no-launch-profile
) &
api_pid=$!

if [[ "$mode" == all ]]; then
  printf 'Starting UI on http://localhost:4200...\n'
  (
    cd "$UI_DIR" || exit
    npm start
  ) &
  ui_pid=$!
  printf 'All services are running. Press Ctrl+C to stop the UI, API, and PostgreSQL.\n'
  while kill -0 "$api_pid" 2>/dev/null && kill -0 "$ui_pid" 2>/dev/null; do
    sleep 1
  done
else
  printf 'API and PostgreSQL are running. Press Ctrl+C to stop them.\n'
  while kill -0 "$api_pid" 2>/dev/null; do
    sleep 1
  done
fi

exit 1