-- ============================================================================
-- Verificación de humo de la Fase 0 sobre Postgres local.
-- Falla con error si RLS, el seed o las restricciones no están como se espera.
-- Todo corre dentro de una transacción que se revierte: el seed queda intacto.
-- ============================================================================

begin;

\echo '== Roles creados =='
select rolname, rolcanlogin, rolbypassrls
from pg_roles
where rolname in ('anon', 'authenticated', 'service_role')
order by rolname;

\echo '== RLS habilitado =='
select relname, relrowsecurity as rls
from pg_class
where relnamespace = 'public'::regnamespace
  and relname in ('branches', 'vehicles')
order by relname;

\echo '== Cantidades del seed =='
select 'branches' as tabla, count(*) as filas from public.branches
union all
select 'vehicles', count(*) from public.vehicles;

\echo '== anon solo ve disponibles; authenticated ve todo =='
do $$
declare
  v_public_total integer;
  v_available integer;
  v_admin_total integer;
begin
  execute 'set local role anon';
  select count(*) into v_public_total from public.vehicles;
  select count(*) into v_available from public.vehicles where status = 'available';
  if v_public_total <> v_available then
    raise exception 'RLS anon: se ven % filas pero solo % son available', v_public_total, v_available;
  end if;
  reset role;

  execute 'set local role authenticated';
  select count(*) into v_admin_total from public.vehicles;
  reset role;

  if v_admin_total <= v_public_total then
    raise exception 'RLS authenticated: debería ver todas las filas (%)', v_admin_total;
  end if;

  raise notice 'anon ve % filas (todas disponibles); authenticated ve % filas', v_public_total, v_admin_total;
end $$;

\echo '== anon NO puede insertar =='
do $$
begin
  execute 'set local role anon';
  begin
    insert into public.vehicles (branch_id, brand, model, year, mileage, price)
    values ('00000000-0000-4000-8000-00000000b001', 'Fiat', 'Cronos', 2024, 0, 20000000);
    raise exception 'RLS anon: el INSERT debería haber sido rechazado';
  exception
    when insufficient_privilege then null;
  end;
  reset role;
  raise notice 'INSERT con anon rechazado correctamente';
end $$;

\echo '== authenticated inserta y la FK/RLS rechaza una sucursal inexistente =='
do $$
declare
  v_id uuid;
begin
  execute 'set local role authenticated';

  insert into public.vehicles (branch_id, brand, model, year, mileage, price)
  values ('00000000-0000-4000-8000-00000000b001', 'Fiat', 'Temporal', 2024, 0, 1000)
  returning id into v_id;

  delete from public.vehicles where id = v_id;

  begin
    insert into public.vehicles (branch_id, brand, model, year, mileage, price)
    values ('00000000-0000-4000-8000-000000009999', 'Fiat', 'Sucursal inexistente', 2024, 0, 1000);
    raise exception 'El INSERT con sucursal inexistente debería haber fallado';
  exception
    when insufficient_privilege or foreign_key_violation or check_violation then null;
  end;

  reset role;
  raise notice 'INSERT válido confirmado; sucursal inexistente rechazada';
end $$;

\echo '== updated_at se actualiza solo =='
do $$
declare
  v_before timestamptz;
  v_after timestamptz;
  v_id uuid;
begin
  select id, updated_at into v_id, v_before
  from public.vehicles
  order by updated_at
  limit 1;

  update public.vehicles set notes = coalesce(notes, '') where id = v_id;
  select updated_at into v_after from public.vehicles where id = v_id;

  if v_after <= v_before then
    raise exception 'El trigger updated_at no actualizó la marca de tiempo';
  end if;

  raise notice 'updated_at: % -> %', v_before, v_after;
end $$;

rollback;
\echo 'Verificación finalizada (cambios revertidos).'
