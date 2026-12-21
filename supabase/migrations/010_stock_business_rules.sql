-- ============================================================================
-- 010_stock_business_rules.sql — Cambios de stock pedidos por el cliente
--
--  1. Dominio (patente) nuevo campo; 0km (kilometraje = 0) lo tiene opcional.
--  2. VIN obligatorio cuando no hay dominio.
--  3. "Sucursales" pasa a "Ubicación física" con 5 valores fijos.
--  4. Roles en un solo panel: operario (solo lectura) y administrador (todo).
--  5. Estados del vehículo: Disponible / No disponible / Reservado (+ Vendido
--     editable); cada estado exige especificar en notas.
--  6. Columna "Fecha ingreso" (listed_at) para el semáforo de colores.
--  7. Titular del vehículo (owner_name).
--  8. Publicación en la web: published / published_at (Estado y Fecha del
--     Excel). La web solo lee filas published = true y status = 'available'.
--
-- Idempotente: se puede reejecutar.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1) Dominio (patente)
-- ----------------------------------------------------------------------------
alter table public.vehicles add column if not exists domain text;

-- Formato de patente argentina: autos viejos AAA999, autos nuevos AA999BB
-- y motos A999AAA.
alter table public.vehicles drop constraint if exists vehicles_domain_format;
alter table public.vehicles add constraint vehicles_domain_format
  check (
    domain is null
    or upper(domain) ~ '^[A-Z]{3}[0-9]{3}$'
    or upper(domain) ~ '^[A-Z]{2}[0-9]{3}[A-Z]{2}$'
    or upper(domain) ~ '^[A-Z][0-9]{3}[A-Z]{3}$'
  );

comment on column public.vehicles.domain is 'Dominio (patente argentina). Obligatorio salvo para 0km; si falta, el VIN es obligatorio.';

-- ----------------------------------------------------------------------------
-- 2) VIN obligatorio cuando no hay dominio (0km incluido)
--
-- Regla del cliente: "si el auto es 0km el dominio es opcional" y "el VIN es
-- obligatorio si el auto no tiene dominio". Combinadas: nunca puede faltar
-- dominio y VIN a la vez.
--
-- NOT VALID: el stock existente quedó cargado sin patente ni VIN; la regla se
-- aplica a partir de ahora (nuevos cargos y ediciones desde el panel).
-- ----------------------------------------------------------------------------
alter table public.vehicles drop constraint if exists vehicles_domain_or_vin_required;
alter table public.vehicles add constraint vehicles_domain_or_vin_required
  check (domain is not null or vin is not null)
  not valid;

-- ----------------------------------------------------------------------------
-- 3) Estado nuevo: No disponible (unavailable).
--
--    TEMPORAL: "sold" pasa a ser editable desde el panel como solución temporal
--    para registrar unidades vendidas; a revisar cuando se defina el archivo
--    definitivo de ventas. "in_service" queda solo como valor histórico.
-- ----------------------------------------------------------------------------
do $$ begin
  alter type vehicle_status add value if not exists 'unavailable' after 'reserved';
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- 4) Notas OPCIONALES (DECISIÓN TEMPORAL a revisar).
--
--    El pedido original decía "cada estado se especifica en notas", pero se
--    decidió (2026-12) que las notas sean opcionales y no se exija detalle por
--    estado. Se retira el check anterior (por idempotencia) y no se re-crea.
--    REVISAR a posteriori con el cliente.
-- ----------------------------------------------------------------------------
alter table public.vehicles drop constraint if exists vehicles_status_notes_required;

-- ----------------------------------------------------------------------------
-- 5) Fecha ingreso (listed_at): día en que el vehículo fue listado. La base
--    no calcula colores: los calcula el panel a partir de esta fecha.
-- ----------------------------------------------------------------------------
alter table public.vehicles add column if not exists listed_at date not null default current_date;

update public.vehicles
set listed_at = (created_at at time zone 'utc')::date;

comment on column public.vehicles.listed_at is 'Fecha ingreso: día en que el vehículo entró al listado. El panel pinta la celda según días desde esta fecha.';

-- ----------------------------------------------------------------------------
-- 6) Titular del vehículo
-- ----------------------------------------------------------------------------
alter table public.vehicles add column if not exists owner_name text;

alter table public.vehicles drop constraint if exists vehicles_owner_name_notblank;
alter table public.vehicles add constraint vehicles_owner_name_notblank
  check (owner_name is null or btrim(owner_name) <> '');

-- ----------------------------------------------------------------------------
-- 7) Publicación en la web (Estado y Fecha del Excel del cliente)
-- ----------------------------------------------------------------------------
alter table public.vehicles add column if not exists published boolean not null default false;
alter table public.vehicles add column if not exists published_at date;

-- El stock que hoy se ve en la web queda publicado con su fecha de ingreso.
update public.vehicles
set published = true,
    published_at = (created_at at time zone 'utc')::date
where published = false
  and status = 'available';

comment on column public.vehicles.published is 'Estado "Publicado / Sin Publicar" del panel. La web solo muestra filas published = true con status = ''available''.';
comment on column public.vehicles.published_at is 'Fecha de publicación en la web (columna "Fecha" del Excel).';

-- ----------------------------------------------------------------------------
-- 8) Ubicación física: los 5 valores fijos reemplazan a las sucursales.
--    La tabla sigue siendo `branches` (la capa de datos la reusa), pero su
--    contenido y su etiqueta en la UI son "Ubicación física".
-- ----------------------------------------------------------------------------
insert into public.branches (id, code, name, city, is_active)
values
  ('00000000-0000-4000-8000-00000000b101', 'agencia',              'Agencia',              'Gualeguaychú', true),
  ('00000000-0000-4000-8000-00000000b102', 'local-lavalle',        'Local Lavalle',        'Gualeguaychú', true),
  ('00000000-0000-4000-8000-00000000b103', 'galpon',               'Galpón',               'Gualeguaychú', true),
  ('00000000-0000-4000-8000-00000000b104', 'agencia-litoral',      'Agencia Litoral',      'Gualeguaychú', true),
  ('00000000-0000-4000-8000-00000000b105', 'agencia-buenos-aires', 'Agencia Buenos Aires', 'Buenos Aires', true)
on conflict (id) do update set
  code = excluded.code,
  name = excluded.name,
  city = excluded.city,
  is_active = true;

-- El stock que apuntaba a las sucursales viejas pasa a la Agencia.
update public.vehicles
set branch_id = '00000000-0000-4000-8000-00000000b101'
where branch_id not in (select id from public.branches where is_active = true)
   or branch_id in ('00000000-0000-4000-8000-00000000b001', '00000000-0000-4000-8000-00000000b002');

-- Las sucursales históricas de la demo se retiran (ya no son ubicaciones).
delete from public.branches
where id in ('00000000-0000-4000-8000-00000000b001', '00000000-0000-4000-8000-00000000b002');

-- DECISIÓN A REVISAR: las 5 ubicaciones son un contrato de negocio temporal
-- (Concepción del Uruguay queda fuera por ahora y el conjunto puede cambiar).
-- Mientras tanto la base rechaza otras ubicaciones.
alter table public.branches drop constraint if exists branches_code_allowed;
alter table public.branches add constraint branches_code_allowed
  check (code in (
    'agencia', 'local-lavalle', 'galpon', 'agencia-litoral', 'agencia-buenos-aires'
  ));

-- ----------------------------------------------------------------------------
-- 9) Roles del panel: perfiles con rol operario / administrador.
--
--    Operario: solo ve el listado (SELECT).
--    Administrador: lee, crea, edita y borra vehículos, ubicaciones y fotos.
--    El alta en Supabase Auth crea el perfil como operario; el administrador
--    se asigna manualmente en la base:
--      update public.profiles set role = 'admin' where id = '<uid del usuario>';
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id         uuid        primary key references auth.users (id) on delete cascade,
  role       text        not null default 'operario'
                         check (role in ('operario', 'admin')),
  full_name  text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Rol de cada usuario del panel: operario (lectura) o admin (escritura).';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

drop policy if exists profiles_self_read on public.profiles;
create policy profiles_self_read
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

drop policy if exists profiles_admin_read on public.profiles;
create policy profiles_admin_read
  on public.profiles for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'admin'
    )
  );

drop policy if exists profiles_admin_update on public.profiles;
create policy profiles_admin_update
  on public.profiles for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'admin'
    )
  );

grant select, update on public.profiles to authenticated;

-- Perfil automático al registrarse: siempre operario hasta que un admin
-- lo promueva.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, role)
  values (new.id, 'operario')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 10) RLS de vehículos y ubicaciones por rol
-- ----------------------------------------------------------------------------
drop policy if exists vehicles_admin_read on public.vehicles;
create policy vehicles_admin_read
  on public.vehicles for select
  to authenticated
  using (true);

drop policy if exists vehicles_admin_insert on public.vehicles;
create policy vehicles_admin_insert
  on public.vehicles for insert
  to authenticated
  with check (
    exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'admin'
    )
    and exists (
      select 1 from public.branches b
      where b.id = branch_id and b.is_active = true
    )
  );

drop policy if exists vehicles_admin_update on public.vehicles;
create policy vehicles_admin_update
  on public.vehicles for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'admin'
    )
    and exists (
      select 1 from public.branches b
      where b.id = branch_id and b.is_active = true
    )
  );

drop policy if exists vehicles_admin_delete on public.vehicles;
create policy vehicles_admin_delete
  on public.vehicles for delete
  to authenticated
  using (
    exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'admin'
    )
  );

drop policy if exists branches_admin_insert on public.branches;
create policy branches_admin_insert
  on public.branches for insert
  to authenticated
  with check (
    exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'admin'
    )
  );

drop policy if exists branches_admin_update on public.branches;
create policy branches_admin_update
  on public.branches for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'admin'
    )
  );

drop policy if exists branches_admin_delete on public.branches;
create policy branches_admin_delete
  on public.branches for delete
  to authenticated
  using (
    exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'admin'
    )
  );

-- Lectura de ubicaciones activas: cualquier usuario del panel (también operario).
drop policy if exists branches_public_read on public.branches;
create policy branches_public_read
  on public.branches for select
  to anon, authenticated
  using (is_active = true);

-- ----------------------------------------------------------------------------
-- 11) Publicación y lectura pública
--
-- La web solo ve lo publicado y disponible, y NUNCA recibe dominio, VIN,
-- precio, titular, fecha ingreso, estado ni datos de publicación.
-- ----------------------------------------------------------------------------
drop policy if exists vehicles_public_read_available on public.vehicles;
create policy vehicles_public_read_available
  on public.vehicles for select
  to anon
  using (status = 'available' and published = true);

revoke select on public.vehicles from anon;
grant select (
  id, brand, model, version, year, mileage, category, slug,
  image_url, photos, created_at
) on public.vehicles to anon;

-- ----------------------------------------------------------------------------
-- 12) Subida de fotos: solo administrador
-- ----------------------------------------------------------------------------
drop policy if exists vehicle_photos_admin_insert on storage.objects;
create policy vehicle_photos_admin_insert
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'vehicle-photos'
    and exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'admin'
    )
  );

drop policy if exists vehicle_photos_admin_update on storage.objects;
create policy vehicle_photos_admin_update
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'vehicle-photos'
    and exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'admin'
    )
  )
  with check (
    bucket_id = 'vehicle-photos'
    and exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'admin'
    )
  );

drop policy if exists vehicle_photos_admin_delete on storage.objects;
create policy vehicle_photos_admin_delete
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'vehicle-photos'
    and exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'admin'
    )
  );

-- ----------------------------------------------------------------------------
-- Verificación (docs/database.md):
--   * Con la anon key solo se leen las columnas publicadas y solo filas
--     published = true y status = 'available'.
--   * Un operario autenticado ve el stock pero falla cualquier UPDATE.
--   * Insertar un vehículo sin dominio y sin VIN falla con
--     "new row violates check constraint vehicles_domain_or_vin_required".
--   * Guardar un estado sin notas es válido: las notas son opcionales
--     (decisión temporal a revisar, no hay check de notas).
--   * Crear una ubicación fuera de las 5 falla con branches_code_allowed.
-- ----------------------------------------------------------------------------
