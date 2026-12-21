#!/usr/bin/env bash
# ============================================================================
# Base local de la Fase 0 con Podman (sin Supabase Auth).
#
# Crea/arranca un contenedor Postgres 16, aplica esquema + roles + RLS + seed
# y corre la verificación. Es idempotente: se puede ejecutar las veces quieras.
#
# Variables opcionales:
#   ESKINA_DB_CONTAINER   nombre del contenedor (default: eskina-supabase-local)
#   ESKINA_DB_VOLUME      volumen de datos (default: eskina-supabase-local-data)
#   ESKINA_DB_PORT        puerto host (default: 5433)
#   ESKINA_DB_PASSWORD    password de postgres (default: eskina_dev)
# ============================================================================
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
CONTAINER="${ESKINA_DB_CONTAINER:-eskina-supabase-local}"
VOLUME="${ESKINA_DB_VOLUME:-eskina-supabase-local-data}"
PORT="${ESKINA_DB_PORT:-5433}"
POSTGRES_PASSWORD="${ESKINA_DB_PASSWORD:-eskina_dev}"
IMAGE="${ESKINA_DB_IMAGE:-docker.io/library/postgres:16-alpine}"

psql_exec() {
  podman exec -i "$CONTAINER" psql -v ON_ERROR_STOP=1 -U postgres -d postgres "$@"
}

if podman container exists "$CONTAINER"; then
  podman start "$CONTAINER" >/dev/null 2>&1 || true
  echo "Contenedor $CONTAINER ya existía: iniciado."
else
  podman run -d --name "$CONTAINER" \
    -e "POSTGRES_PASSWORD=${POSTGRES_PASSWORD}" \
    -p "${PORT}:5432" \
    -v "${VOLUME}:/var/lib/postgresql/data" \
    "$IMAGE" >/dev/null
  echo "Contenedor $CONTAINER creado (Postgres en localhost:${PORT})."
fi

echo "Esperando a Postgres…"
for _ in $(seq 1 90); do
  if podman exec "$CONTAINER" pg_isready -h 127.0.0.1 -U postgres -d postgres >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

if ! podman exec "$CONTAINER" pg_isready -h 127.0.0.1 -U postgres -d postgres >/dev/null 2>&1; then
  echo "Postgres no arrancó a tiempo. Revisá: podman logs $CONTAINER" >&2
  exit 1
fi

echo "Aplicando esquema, roles, RLS y seed…"
psql_exec < "$ROOT_DIR/supabase/migrations/001_init.sql"
psql_exec < "$ROOT_DIR/supabase/local/roles.sql"
psql_exec < "$ROOT_DIR/supabase/migrations/002_rls.sql"
psql_exec < "$ROOT_DIR/supabase/migrations/003_catalog_fields.sql"
psql_exec < "$ROOT_DIR/supabase/migrations/004_vehicle_images.sql"
psql_exec < "$ROOT_DIR/supabase/migrations/006_vehicle_form_fields.sql"
psql_exec < "$ROOT_DIR/supabase/migrations/007_remove_transmission_fuel.sql"
psql_exec < "$ROOT_DIR/supabase/migrations/008_vehicle_year_floor.sql"
psql_exec < "$ROOT_DIR/supabase/migrations/009_two_branches.sql"
psql_exec < "$ROOT_DIR/supabase/seed/001_seed.sql"

echo "Verificando…"
psql_exec < "$ROOT_DIR/supabase/local/verify.sql"

echo "Listo. Base local en localhost:${PORT} (usuario postgres)."
