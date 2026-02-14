#!/usr/bin/env bash
set -euo pipefail

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "DATABASE_URL is required"
  exit 1
fi

echo "Running email lifecycle verification SQL..."
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/verify-email-lifecycle.sql

echo
echo "Verification complete."
echo "Next: inspect output for duplicate idempotency rows and failed sends."
