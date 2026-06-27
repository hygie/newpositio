#!/usr/bin/env bash
# Positio — dump the Postgres database to backups/ (gzip).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE="docker compose -f ${ROOT}/infra/docker-compose.yml"
BACKUP_DIR="${ROOT}/backups"
mkdir -p "${BACKUP_DIR}"

POSTGRES_USER="${POSTGRES_USER:-positio}"
POSTGRES_DB="${POSTGRES_DB:-positio}"
STAMP="$(date +%Y%m%d-%H%M%S)"
OUT="${BACKUP_DIR}/positio-${STAMP}.sql.gz"

echo "==> Dumping ${POSTGRES_DB} -> ${OUT}"
${COMPOSE} exec -T postgres pg_dump -U "${POSTGRES_USER}" "${POSTGRES_DB}" | gzip > "${OUT}"

echo "==> Done ($(du -h "${OUT}" | cut -f1))"
# Keep the 14 most recent backups.
ls -1t "${BACKUP_DIR}"/positio-*.sql.gz | tail -n +15 | xargs -r rm -f
