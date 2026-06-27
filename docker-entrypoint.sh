#!/bin/sh
# Entrypoint : synchronise le schéma DB (SQLite ou Postgres selon DATABASE_URL
# et le provider de prisma/schema.prisma) puis lance la commande fournie.
set -e

echo "[entrypoint] Synchronisation du schéma Prisma…"
npx prisma db push --skip-generate || {
  echo "[entrypoint] prisma db push a échoué — la commande continue malgré tout."
}

echo "[entrypoint] Démarrage : $*"
exec "$@"
