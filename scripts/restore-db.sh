#!/usr/bin/env bash
# Positio — restore the Postgres database from a gzipped dump.
# Usage: scripts/restore-db.sh backups/positio-YYYYmmdd-HHMMSS.sql.gz
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE="docker compose -f ${ROOT}/infra/docker-compose.yml"

DUMP="${1:-}"
if [[ -z "${DUMP}" || ! -f "${DUMP}" ]]; then
  echo "Usage: $0 <backup.sql.gz>" >&2
  exit 1
fi

POSTGRES_USER="${POSTGRES_USER:-positio}"
POSTGRES_DB="${POSTGRES_DB:-positio}"

read -r -p "This will overwrite ${POSTGRES_DB}. Continue? [y/N] " confirm
[[ "${confirm}" == "y" || "${confirm}" == "Y" ]] || { echo "Aborted."; exit 1; }

echo "==> Restoring ${DUMP} -> ${POSTGRES_DB}"
gunzip -c "${DUMP}" | ${COMPOSE} exec -T postgres psql -U "${POSTGRES_USER}" -d "${POSTGRES_DB}"

echo "==> Restore complete."
