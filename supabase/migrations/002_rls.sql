-- ============================================================================
-- 002_rls.sql — Row Level Security (supuesto S5)
--
--   anon          → SELECT de vehicles solo con status = 'available'
--                   SELECT de branches activas (para mostrar la sucursal)
--   authenticated → SELECT total + INSERT / UPDATE / DELETE (un único admin, S1)
--   service_role  → bypasea RLS. NUNCA se usa desde el frontend.
--
-- Las políticas de un mismo comando se combinan con OR: el admin lee todo
-- aunque también exista la política pública de 'available'.
-- ============================================================================

alter table public.branches enable row level security;
alter table public.vehicles enable row level security;

-- ----------------------------------------------------------------------------
-- branches
-- ----------------------------------------------------------------------------
drop policy if exists branches_public_read on public.branches;
create policy branches_public_read
  on public.branches
  for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists branches_admin_insert on public.branches;
create policy branches_admin_insert
  on public.branches
  for insert
  to authenticated
  with check (true);

drop policy if exists branches_admin_update on public.branches;
create policy branches_admin_update
  on public.branches
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists branches_admin_delete on public.branches;
create policy branches_admin_delete
  on public.branches
  for delete
  to authenticated
  using (true);

-- ----------------------------------------------------------------------------
-- vehicles — lectura pública (solo stock disponible)
-- ----------------------------------------------------------------------------
drop policy if exists vehicles_public_read_available on public.vehicles;
create policy vehicles_public_read_available
  on public.vehicles
  for select
  to anon
  using (status = 'available');

-- ----------------------------------------------------------------------------
-- vehicles — lectura y escritura del admin autenticado
-- ----------------------------------------------------------------------------
drop policy if exists vehicles_admin_read on public.vehicles;
create policy vehicles_admin_read
  on public.vehicles
  for select
  to authenticated
  using (true);

drop policy if exists vehicles_admin_insert on public.vehicles;
create policy vehicles_admin_insert
  on public.vehicles
  for insert
  to authenticated
  with check (
    -- El branch_id declarado debe existir y estar activo: impide colgar stock
    -- de una sucursal dada de baja.
    exists (
      select 1 from public.branches b
      where b.id = branch_id and b.is_active = true
    )
  );

drop policy if exists vehicles_admin_update on public.vehicles;
create policy vehicles_admin_update
  on public.vehicles
  for update
  to authenticated
  using (true)
  with check (
    exists (
      select 1 from public.branches b
      where b.id = branch_id and b.is_active = true
    )
  );

drop policy if exists vehicles_admin_delete on public.vehicles;
create policy vehicles_admin_delete
  on public.vehicles
  for delete
  to authenticated
  using (true);

-- ----------------------------------------------------------------------------
-- Verificación rápida (documentada en docs/database.md):
--   Con la anon key, esto debe devolver SOLO disponibles:
--     select status, count(*) from vehicles group by status;
--   Con la anon key, esto debe fallar con "new row violates row-level security":
--     insert into vehicles (branch_id, brand, model, year, mileage, price)
--     values ('...', 'Fiat', 'Cronos', 2024, 0, 20000000);
-- ----------------------------------------------------------------------------

-- ----------------------------------------------------------------------------
-- Data API: permisos explícitos (cambio de plataforma 2026-10-30: las tablas
-- nuevas ya no reciben SELECT/INSERT/UPDATE/DELETE automáticamente).
-- RLS sigue siendo quien decide qué filas ve cada rol.
-- ----------------------------------------------------------------------------
grant select on public.branches, public.vehicles to anon, authenticated;
grant insert, update, delete on public.branches, public.vehicles to authenticated;

-- Los defaults de Supabase también dan TRUNCATE/REFERENCES/TRIGGER; el Data
-- API no los usa y el panel tampoco, así que se retiran (menor privilegio).
revoke truncate, references, trigger on public.branches, public.vehicles from anon, authenticated;
