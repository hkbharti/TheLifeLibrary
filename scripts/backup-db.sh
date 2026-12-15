#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/opt/thelifelibrary/backups}"
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"
ENV_FILE="${ENV_FILE:-.env}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

mkdir -p "${BACKUP_DIR}"
TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
OUT_FILE="${BACKUP_DIR}/thelifelibrary-${TIMESTAMP}.sql.gz"

# Load POSTGRES_DB / POSTGRES_USER from ENV_FILE if present
if [[ -f "${ENV_FILE}" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "${ENV_FILE}"
  set +a
fi

DB_NAME="${POSTGRES_DB:-hub}"
DB_USER="${POSTGRES_USER:-hub}"

echo "==> Backing up PostgreSQL database '${DB_NAME}' to ${OUT_FILE}"
docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" exec -T postgres \
  pg_dump -U "${DB_USER}" -d "${DB_NAME}" --clean --if-exists | gzip -9 > "${OUT_FILE}"

echo "==> Pruning backups older than ${RETENTION_DAYS} days"
find "${BACKUP_DIR}" -name "thelifelibrary-*.sql.gz" -type f -mtime +"${RETENTION_DAYS}" -delete

echo "==> Backup completed: $(du -h "${OUT_FILE}" | cut -f1)"
