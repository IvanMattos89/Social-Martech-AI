#!/usr/bin/env bash
# Aplica todos os scripts SQL duas vezes num Postgres com pgvector e falha
# se a segunda aplicação não for idempotente. Usado pelo job
# postgres-migrations do CI; o banco é descartável (serviço do GitHub).
set -euo pipefail
export PGHOST="${PGHOST:-localhost}" PGUSER="${PGUSER:-postgres}" PGDATABASE="${PGDATABASE:-socialmatch}"
psql -v ON_ERROR_STOP=1 -c "create role anon nologin; create role authenticated nologin;"
psql -v ON_ERROR_STOP=1 -c "create schema if not exists auth; create schema if not exists extensions;"
psql -v ON_ERROR_STOP=1 -c "create table if not exists auth.users(id uuid primary key);"
psql -v ON_ERROR_STOP=1 -c "create or replace function auth.uid() returns uuid language sql stable as \$\$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid \$\$;"
apply() {
  for f in sql/setup.sql sql/upgrade_v05.sql sql/upgrade_v08.sql sql/upgrade_v09.sql sql/upgrade_v10.sql \
           supabase/migrations/20261203002012_integrity_and_review.sql sql/upgrade_v11.sql; do
    echo "== $f"
    psql -v ON_ERROR_STOP=1 -f "$f"
  done
}
apply
apply
psql -v ON_ERROR_STOP=1 -c "select count(*) from public.sm_companies;"
echo "OK: scripts aplicados duas vezes num Postgres real com pgvector."
