-- ============================================================================
-- Roles de Supabase en un Postgres local (supuesto S5)
--
-- En Supabase estos roles ya existen. Acá los creamos para poder ejecutar las
-- migraciones y probar RLS con `set role` sin depender de un proyecto remoto.
-- Se aplica DESPUÉS de 001_init.sql (necesita las tablas para los GRANT) y
-- ANTES de 002_rls.sql (las políticas referencian a anon/authenticated).
-- ============================================================================

do $$ begin
  create role anon nologin;
exception when duplicate_object then null; end $$;

do $$ begin
  create role authenticated nologin;
exception when duplicate_object then null; end $$;

do $$ begin
  create role service_role nologin;
exception when duplicate_object then null; end $$;

-- service_role bypasea RLS en Supabase. Nunca se usa desde el frontend.
alter role service_role bypassrls;

grant usage on schema public to anon, authenticated, service_role;

grant select on public.branches to anon, authenticated, service_role;
grant select, insert, update, delete on public.branches to authenticated, service_role;

grant select on public.vehicles to anon, service_role;
grant select, insert, update, delete on public.vehicles to authenticated, service_role;
