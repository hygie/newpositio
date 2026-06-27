#!/usr/bin/env bash
# =========================================================================
# setup-web-env.sh — Prépare l'environnement (idempotent) pour Claude Code
# on the web ou toute CI à réseau restreint :
#   - dépendances npm (avec repli --ignore-scripts si un postinstall réseau échoue)
#   - moteurs Prisma (téléchargés manuellement si le downloader Prisma échoue)
#   - client Prisma généré
#   - base SQLite synchronisée
#
# Sûr à relancer : chaque étape est sautée si déjà faite.
# =========================================================================
set -u
cd "$(dirname "$0")/.." || exit 0

# CA du proxy d'agent (si présent) + désactivation de la télémétrie Prisma
# (l'appel checkpoint.prisma.io est souvent bloqué et fait échouer generate).
[ -f /root/.ccr/ca-bundle.crt ] && export NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt
export CHECKPOINT_DISABLE=1 PRISMA_HIDE_UPDATE_MESSAGE=1

TARGET="debian-openssl-3.0.x"
ENGDIR="node_modules/@prisma/engines"

echo "[setup] dépendances npm…"
if [ ! -d node_modules ] || [ ! -x node_modules/.bin/next ]; then
  npm config set fetch-retries 5 >/dev/null 2>&1 || true
  npm install --ignore-scripts >/dev/null 2>&1 || npm install --ignore-scripts || true
fi

# Moteurs Prisma : téléchargement manuel si absents (le downloader interne
# Prisma peut être réinitialisé par certains proxys).
QE="${ENGDIR}/libquery_engine-${TARGET}.so.node"
SE="${ENGDIR}/schema-engine-${TARGET}"
if [ ! -f "$QE" ] || [ ! -f "$SE" ]; then
  echo "[setup] téléchargement des moteurs Prisma…"
  mkdir -p "$ENGDIR"
  HASH="$(node -e "console.log(require('@prisma/engines-version').enginesVersion)" 2>/dev/null)"
  if [ -n "${HASH:-}" ]; then
    BASE="https://binaries.prisma.sh/all_commits/${HASH}/${TARGET}"
    [ -f "$QE" ] || curl -fsS --retry 5 -o "${QE}.gz" "${BASE}/libquery_engine.so.node.gz" && gunzip -f "${QE}.gz" 2>/dev/null
    [ -f "$SE" ] || curl -fsS --retry 5 -o "${SE}.gz" "${BASE}/schema-engine.gz" && gunzip -f "${SE}.gz" 2>/dev/null
    chmod +x "$SE" 2>/dev/null || true
  fi
fi
export PRISMA_QUERY_ENGINE_LIBRARY="$(pwd)/${QE}"
export PRISMA_SCHEMA_ENGINE_BINARY="$(pwd)/${SE}"

echo "[setup] génération du client Prisma…"
[ -f node_modules/.prisma/client/index.js ] || node_modules/.bin/prisma generate >/dev/null 2>&1 || true

if [ ! -f .env ]; then
  echo "[setup] création de .env depuis .env.example"
  cp .env.example .env 2>/dev/null || true
fi

echo "[setup] synchronisation de la base SQLite…"
[ -f prisma/dev.db ] || node_modules/.bin/prisma db push --skip-generate >/dev/null 2>&1 || true

echo "[setup] terminé."
