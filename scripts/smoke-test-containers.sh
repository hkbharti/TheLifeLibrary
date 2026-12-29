#!/usr/bin/env bash
set -euo pipefail

PROJECT_NAME="${SMOKE_PROJECT:-thelifelibrary-smoke}"
API_PORT="${SMOKE_API_PORT:-18080}"
WEB_PORT="${SMOKE_WEB_PORT:-13000}"
API_BASE="http://127.0.0.1:${API_PORT}"
WEB_BASE="http://127.0.0.1:${WEB_PORT}"

cleanup() {
  echo "==> Tearing down ephemeral smoke-test stack (${PROJECT_NAME})"
  docker compose -p "${PROJECT_NAME}" -f docker-compose.smoke.yml down -v --remove-orphans || true
}
trap cleanup EXIT

echo "==> Starting ephemeral smoke-test containers (API=${API_IMAGE:-latest}, WEB=${WEB_IMAGE:-latest})"
SMOKE_API_PORT="${API_PORT}" SMOKE_WEB_PORT="${WEB_PORT}" \
  docker compose -p "${PROJECT_NAME}" -f docker-compose.smoke.yml up -d

echo "==> Waiting for Spring Boot API health..."
for i in $(seq 1 35); do
  if curl -fsS "${API_BASE}/actuator/health" >/dev/null 2>&1; then
    echo "    API healthy on ${API_BASE}"
    break
  fi
  if [[ "${i}" -eq 35 ]]; then
    echo "ERROR: API container failed to become healthy" >&2
    docker compose -p "${PROJECT_NAME}" -f docker-compose.smoke.yml logs --tail=80 api
    exit 1
  fi
  sleep 2
done

echo "==> Checking public API endpoints & Flyway seed data..."
PROJECTS_JSON="$(curl -fsS "${API_BASE}/api/public/projects")"
echo "${PROJECTS_JSON}" | grep -q "cpu-scheduling-visualizer" || {
  echo "ERROR: Expected cpu-scheduling-visualizer in /api/public/projects" >&2
  exit 1
}

SEARCH_JSON="$(curl -fsS "${API_BASE}/api/public/search?q=cpu+scheduling+round+robin")"
echo "${SEARCH_JSON}" | grep -q "cpu-scheduling-visualizer" || {
  echo "ERROR: Expected cpu-scheduling-visualizer in search results" >&2
  exit 1
}

curl -fsS "${API_BASE}/api/public/books" | grep -q "Designing Data-Intensive Applications" || {
  echo "ERROR: Expected seeded books in /api/public/books" >&2
  exit 1
}

curl -fsS "${API_BASE}/api/public/habits/heatmap" | grep -q '"dsa":' || {
  echo "ERROR: Expected heatmap payload from /api/public/habits/heatmap" >&2
  exit 1
}

curl -fsS "${API_BASE}/api/public/telemetry" | grep -q '"latestMigration":"V26"' || {
  echo "ERROR: Expected Flyway V26 telemetry from /api/public/telemetry" >&2
  exit 1
}

echo "==> Checking Owner RBAC gates (unauthenticated must return 401)..."
for owner_path in "/api/owner/notes" "/api/owner/study" "/api/owner/journal" "/api/owner/export"; do
  OWNER_STATUS="$(curl -s -o /dev/null -w '%{http_code}' "${API_BASE}${owner_path}")"
  if [[ "${OWNER_STATUS}" != "401" ]]; then
    echo "ERROR: Expected 401 on ${owner_path}, got ${OWNER_STATUS}" >&2
    exit 1
  fi
done

echo "==> Waiting for Next.js web container..."
for i in $(seq 1 30); do
  if curl -fsS "${WEB_BASE}/" >/dev/null 2>&1; then
    echo "    Web ready on ${WEB_BASE}"
    break
  fi
  if [[ "${i}" -eq 30 ]]; then
    echo "ERROR: Web container failed to become ready" >&2
    docker compose -p "${PROJECT_NAME}" -f docker-compose.smoke.yml logs --tail=60 web
    exit 1
  fi
  sleep 2
done

echo "==> Checking public Next.js SSR pages & PWA manifest..."
for path in "/" "/projects" "/projects/cpu-scheduling-visualizer" "/labs" "/vault" "/books" "/login" "/search?q=java" "/resume" "/sitemap.xml" "/manifest.webmanifest"; do
  STATUS="$(curl -fsS -o /dev/null -w '%{http_code}' --retry 5 --retry-delay 2 --retry-all-errors "${WEB_BASE}${path}")"
  if [[ "${STATUS}" != "200" ]]; then
    echo "ERROR: Expected 200 for ${WEB_BASE}${path}, got ${STATUS}" >&2
    docker compose -p "${PROJECT_NAME}" -f docker-compose.smoke.yml logs --tail=60 web
    exit 1
  fi
  echo "    ${path} -> ${STATUS}"
done

echo "==> Checking Owner-only workspace tabs redirect cleanly when logged out..."
for owner_tab in "/habits" "/study" "/journal" "/review"; do
  STATUS="$(curl -s -o /dev/null -w '%{http_code}' "${WEB_BASE}${owner_tab}")"
  if [[ "${STATUS}" != "307" && "${STATUS}" != "302" ]]; then
    echo "ERROR: Expected 307/302 redirect on logged-out ${WEB_BASE}${owner_tab}, got ${STATUS}" >&2
    exit 1
  fi
  echo "    ${owner_tab} (logged out) -> ${STATUS} redirect"
done

HEALTH_PROXY="$(curl -fsS "${WEB_BASE}/api/health")"
echo "${HEALTH_PROXY}" | grep -q '"ready":true' || {
  echo "ERROR: Expected ready:true from ${WEB_BASE}/api/health, got: ${HEALTH_PROXY}" >&2
  exit 1
}

WEB_OWNER_STATUS="$(curl -s -o /dev/null -w '%{http_code}' "${WEB_BASE}/api/owner/notes")"
if [[ "${WEB_OWNER_STATUS}" != "401" ]]; then
  echo "ERROR: Expected 401 on anonymous ${WEB_BASE}/api/owner/notes, got ${WEB_OWNER_STATUS}" >&2
  exit 1
fi
echo "    /api/health -> ready:true, anonymous /api/owner/notes -> 401"

echo "==> All container smoke tests passed!"
