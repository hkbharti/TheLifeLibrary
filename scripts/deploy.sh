#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="${ENV_FILE:-.env}"
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"
PROFILE_ARGS="${COMPOSE_PROFILES_ARGS:-}"

if [[ ! -f "${ENV_FILE}" ]]; then
  echo "ERROR: Environment file '${ENV_FILE}' not found. Copy .env.example and fill in secrets." >&2
  exit 1
fi

echo "==> Deploying TheLifeLibrary using ${COMPOSE_FILE} (${ENV_FILE})"
docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" ${PROFILE_ARGS} up -d --build --remove-orphans

echo "==> Waiting for Spring Boot API healthcheck..."
for i in $(seq 1 30); do
  if curl -fsS http://127.0.0.1:8080/actuator/health >/dev/null 2>&1; then
    echo "    API is healthy."
    break
  fi
  if [[ "${i}" -eq 30 ]]; then
    echo "ERROR: API failed to become healthy within 60s." >&2
    docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" logs --tail=60 api
    exit 1
  fi
  sleep 2
done

echo "==> Verifying Next.js frontend..."
curl -fsS --retry 10 --retry-delay 2 http://127.0.0.1:3000/ >/dev/null
echo "==> Deployment complete! Running containers:"
docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" ps
