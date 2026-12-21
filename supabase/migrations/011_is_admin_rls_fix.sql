-- ============================================================================
-- 011_is_admin_rls_fix.sql — Corrige la recursión infinita de RLS de la 010
--
-- Las políticas profiles_admin_read / profiles_admin_update de la migración
-- 010 consultaban public.profiles dentro de políticas SOBRE profiles: Postgres
-- lo detecta como recursión infinita (42P17) y falla cualquier escritura de un
-- admin autenticado (vehículos, ubicaciones, fotos y el propio profiles).
--
-- Solución (patrón recomendado por Supabase): función SECURITY DEFINER
-- public.is_admin() que lee profiles sin pasar por RLS, y todas las políticas
-- de rol la usan en lugar de la subconsulta inline.
--
-- Idempotente: se puede reejecutar.
-- ============================================================================

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

comment on function public.is_admin is 'Rol admin del usuario actual. SECURITY DEFINER: evita la recursión de RLS al leer profiles desde políticas.';

grant execute on function public.is_admin() to authenticated, anon;

-- ----------------------------------------------------------------------------
-- 1) Profiles: las políticas recursivas se reescriben con is_admin().
-- ----------------------------------------------------------------------------
drop policy if exists profiles_self_read on public.profiles;
create policy profiles_self_read
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_admin_read on public.profiles;
create policy profiles_admin_read
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_admin_update on public.profiles;
create policy profiles_admin_update
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 2) Vehículos: la comprobación de rol pasa por is_admin().
-- ----------------------------------------------------------------------------
drop policy if exists vehicles_admin_insert on public.vehicles;
create policy vehicles_admin_insert
  on public.vehicles for insert
  to authenticated
  with check (
    public.is_admin()
    and exists (
      select 1 from public.branches b
      where b.id = branch_id and b.is_active = true
    )
  );

drop policy if exists vehicles_admin_update on public.vehicles;
create policy vehicles_admin_update
  on public.vehicles for update
  to authenticated
  using (public.is_admin())
  with check (
    public.is_admin()
    and exists (
      select 1 from public.branches b
      where b.id = branch_id and b.is_active = true
    )
  );

drop policy if exists vehicles_admin_delete on public.vehicles;
create policy vehicles_admin_delete
  on public.vehicles for delete
  to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- 3) Ubicaciones: misma sustitución.
-- ----------------------------------------------------------------------------
drop policy if exists branches_admin_insert on public.branches;
create policy branches_admin_insert
  on public.branches for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists branches_admin_update on public.branches;
create policy branches_admin_update
  on public.branches for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists branches_admin_delete on public.branches;
create policy branches_admin_delete
  on public.branches for delete
  to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- 4) Fotos del bucket vehicle-photos: misma sustitución.
-- ----------------------------------------------------------------------------
drop policy if exists vehicle_photos_admin_insert on storage.objects;
create policy vehicle_photos_admin_insert
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'vehicle-photos' and public.is_admin());

drop policy if exists vehicle_photos_admin_update on storage.objects;
create policy vehicle_photos_admin_update
  on storage.objects for update
  to authenticated
  using (bucket_id = 'vehicle-photos' and public.is_admin())
  with check (bucket_id = 'vehicle-photos' and public.is_admin());

drop policy if exists vehicle_photos_admin_delete on storage.objects;
create policy vehicle_photos_admin_delete
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'vehicle-photos' and public.is_admin());
