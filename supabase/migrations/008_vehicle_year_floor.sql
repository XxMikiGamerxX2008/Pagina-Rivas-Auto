-- ============================================================================
-- 008_vehicle_year_floor.sql — Piso de año 1970 y techo año actual
--
-- El negocio solo carga vehículos desde 1970 y nunca del año próximo: el
-- rango anterior (1950..año+1) aceptaba fichas imposibles.
-- Idempotente: se puede reejecutar.
-- ============================================================================

alter table public.vehicles drop constraint if exists vehicles_year_range;
alter table public.vehicles add constraint vehicles_year_range
  check (year between 1970 and (extract(year from now())::integer));
