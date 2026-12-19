#!/usr/bin/env bash
set -euo pipefail

# Neon on Vercel may expose POSTGRES_PRISMA_URL before DATABASE_URL during Preview builds.
if [ -z "${DATABASE_URL:-}" ] && [ -n "${POSTGRES_PRISMA_URL:-}" ]; then
  export DATABASE_URL="$POSTGRES_PRISMA_URL"
fi

if [ -z "${DATABASE_URL:-}" ]; then
  echo "ERROR: DATABASE_URL is not set for this Vercel build."
  echo "Link a Neon Storage resource to this project for the target environment (Vercel → Storage)."
  exit 1
fi

# Migrations take advisory locks, which Neon's pooled (PgBouncer) endpoint does
# not support; use the direct connection for them when Neon provides one.
MIGRATE_URL="${DATABASE_URL_UNPOOLED:-${POSTGRES_URL_NON_POOLING:-$DATABASE_URL}}"
DATABASE_URL="$MIGRATE_URL" pnpm --filter api exec prisma migrate deploy
pnpm --filter api build
