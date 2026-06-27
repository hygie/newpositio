#!/usr/bin/env bash
# Positio — daily EOD price ingestion (Phase 3, intended for cron).
# Requires PRICE_PROVIDER=mock|databento in .env.
# Example crontab (UTC), weekdays after US close:
#   30 22 * * 1-5 /opt/positio/scripts/run-daily-prices.sh >> /var/log/positio-prices.log 2>&1
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE="docker compose -f ${ROOT}/infra/docker-compose.yml"

echo "==> [$(date -u +%FT%TZ)] Positio daily prices"
${COMPOSE} exec -T pipeline positio ingest-prices
${COMPOSE} exec -T pipeline positio compute
echo "==> [$(date -u +%FT%TZ)] Done."
