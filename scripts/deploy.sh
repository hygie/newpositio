#!/usr/bin/env bash
# Positio — build and (re)deploy the stack on a VPS.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE="docker compose -f ${ROOT}/infra/docker-compose.yml"

cd "${ROOT}"

if [[ ! -f .env ]]; then
  echo "Missing .env. Copy .env.example to .env and fill it in." >&2
  exit 1
fi

echo "==> Pulling base images and building"
${COMPOSE} pull postgres caddy || true
${COMPOSE} build web pipeline

echo "==> Starting core services"
${COMPOSE} up -d postgres web pipeline

echo "==> Waiting for Postgres"
until ${COMPOSE} exec -T postgres pg_isready >/dev/null 2>&1; do sleep 2; done

echo "==> Applying migrations and seeding markets"
${COMPOSE} exec -T pipeline positio db migrate
${COMPOSE} exec -T pipeline positio db seed-markets

echo "==> Deploy complete. Initialise data with:"
echo "    ${COMPOSE} exec pipeline positio ingest --mock   # or ingest-cot-history"
echo "    ${COMPOSE} exec pipeline positio compute"
echo "    ${COMPOSE} exec pipeline positio generate-narratives"
