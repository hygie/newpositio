#!/usr/bin/env bash
# Positio — quick stack healthcheck (web + db + data freshness).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE="docker compose -f ${ROOT}/infra/docker-compose.yml"
APP_URL="${NEXT_PUBLIC_APP_URL:-http://localhost:3000}"

status=0

echo "==> Web /api/health"
if curl -fsS "${APP_URL}/api/health" >/dev/null; then
  echo "    OK"
else
  echo "    FAIL"; status=1
fi

echo "==> Pipeline / DB"
if ${COMPOSE} exec -T pipeline positio healthcheck; then
  echo "    OK"
else
  echo "    FAIL"; status=1
fi

exit "${status}"
