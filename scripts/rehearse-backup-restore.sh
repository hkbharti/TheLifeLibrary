#!/usr/bin/env bash
set -euo pipefail

# Automated PostgreSQL backup & restore rehearsal against an ephemeral postgres:16 container.
CONTAINER_NAME="thelifelibrary-restore-rehearsal-$$"
DUMP_FILE="$(mktemp /tmp/thelifelibrary-rehearsal-XXXXXX.dump)"

cleanup() {
  docker rm -f "${CONTAINER_NAME}" >/dev/null 2>&1 || true
  rm -f "${DUMP_FILE}"
}
trap cleanup EXIT

echo "==> 1. Starting ephemeral postgres:16 container (${CONTAINER_NAME})"
docker run -d --name "${CONTAINER_NAME}" \
  -e POSTGRES_USER=hub \
  -e POSTGRES_PASSWORD=rehearsal \
  -e POSTGRES_DB=hub_source \
  postgres:16-alpine >/dev/null

for i in $(seq 1 20); do
  if docker exec "${CONTAINER_NAME}" pg_isready -U hub -d hub_source >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

echo "==> 2. Applying Flyway SQL migrations (V1..V11) to hub_source"
for f in $(ls api/src/main/resources/db/migration/V*.sql | sort -V); do
  docker exec -i "${CONTAINER_NAME}" psql -v ON_ERROR_STOP=1 -U hub -d hub_source < "${f}" >/dev/null
done

SRC_PROJECTS="$(docker exec "${CONTAINER_NAME}" psql -tAc "SELECT COUNT(*) FROM project_item" -U hub -d hub_source)"
SRC_BOOKS="$(docker exec "${CONTAINER_NAME}" psql -tAc "SELECT COUNT(*) FROM book_item" -U hub -d hub_source)"
SRC_HABITS="$(docker exec "${CONTAINER_NAME}" psql -tAc "SELECT COUNT(*) FROM habit_track" -U hub -d hub_source)"
echo "    Source row counts: projects=${SRC_PROJECTS}, books=${SRC_BOOKS}, habits=${SRC_HABITS}"

echo "==> 3. Taking custom-format pg_dump backup"
docker exec "${CONTAINER_NAME}" pg_dump -U hub -d hub_source --format=custom > "${DUMP_FILE}"
ls -lh "${DUMP_FILE}"

echo "==> 4. Creating fresh target database hub_restored & restoring backup"
docker exec "${CONTAINER_NAME}" psql -U hub -d postgres -c "CREATE DATABASE hub_restored;" >/dev/null
docker exec -i "${CONTAINER_NAME}" pg_restore -U hub -d hub_restored --no-owner < "${DUMP_FILE}"

DST_PROJECTS="$(docker exec "${CONTAINER_NAME}" psql -tAc "SELECT COUNT(*) FROM project_item" -U hub -d hub_restored)"
DST_BOOKS="$(docker exec "${CONTAINER_NAME}" psql -tAc "SELECT COUNT(*) FROM book_item" -U hub -d hub_restored)"
DST_HABITS="$(docker exec "${CONTAINER_NAME}" psql -tAc "SELECT COUNT(*) FROM habit_track" -U hub -d hub_restored)"
echo "    Restored row counts: projects=${DST_PROJECTS}, books=${DST_BOOKS}, habits=${DST_HABITS}"

if [[ "${SRC_PROJECTS}" != "${DST_PROJECTS}" || "${SRC_BOOKS}" != "${DST_BOOKS}" || "${SRC_HABITS}" != "${DST_HABITS}" ]]; then
  echo "ERROR: Restored counts do not match source!" >&2
  exit 1
fi

echo "==> Backup & restore rehearsal succeeded cleanly!"
