#!/usr/bin/env bash
# Positio — weekly ingestion job (intended for cron).
# CFTC COT reports are released Fridays ~15:30 ET for the prior Tuesday.
# Example crontab (UTC):
#   30 21 * * 5 /opt/positio/scripts/run-weekly-ingestion.sh >> /var/log/positio-weekly.log 2>&1
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE="docker compose -f ${ROOT}/infra/docker-compose.yml"

# MODE=mock for the demo, MODE=cftc for real data (default).
MODE="${MODE:-cftc}"

echo "==> [$(date -u +%FT%TZ)] Positio weekly ingestion (mode=${MODE})"

if [[ "${MODE}" == "mock" ]]; then
  ${COMPOSE} exec -T pipeline positio run-weekly --mock
else
  ${COMPOSE} exec -T pipeline positio run-weekly
fi

echo "==> [$(date -u +%FT%TZ)] Done."
