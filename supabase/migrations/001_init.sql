-- ============================================================================
-- 001_init.sql — Esquema inicial: sucursales y vehículos
-- Proyecto: Concesionaria multi-sucursal (demo Fase 0)
-- Idempotente: puede re-ejecutarse sin romper un esquema existente.
-- ============================================================================

-- gen_random_uuid() vive en pgcrypto; en Supabase ya suele estar habilitada.
create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Enums (supuesto S3)
-- ----------------------------------------------------------------------------
do $$ begin
  create type vehicle_transmission as enum ('manual', 'automatic');
exception when duplicate_object then null; end $$;

do $$ begin
  create type vehicle_fuel_type as enum ('gasoline', 'diesel', 'hybrid', 'electric', 'gnc');
exception when duplicate_object then null; end $$;

do $$ begin
  create type vehicle_status as enum ('available', 'reserved', 'sold', 'in_service');
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- Tabla: branches (sucursales)
-- ----------------------------------------------------------------------------
create table if not exists public.branches (
  id          uuid        primary key default gen_random_uuid(),
  code        text        not null unique,              -- clave corta y estable ("gchu", "gchu-n")
  name        text        not null unique,              -- nombre comercial
  address     text,                                     -- dirección de calle
  city        text,
  province    text,
  phone       text,
  is_active   boolean     not null default true,        -- permite "apagar" una sucursal sin borrarla
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.branches is 'Sucursales de la concesionaria. Cada vehículo pertenece a exactamente una.';

-- ----------------------------------------------------------------------------
-- Tabla: vehicles
-- ----------------------------------------------------------------------------
create table if not exists public.vehicles (
  id            uuid                 primary key default gen_random_uuid(),
  branch_id     uuid                 not null references public.branches (id) on delete restrict,
  vin           text                 unique,            -- opcional, único si se informa
  brand         text                 not null,
  model         text                 not null,
  year          integer              not null,
  mileage       integer              not null,
  price         numeric(12, 2)       not null,
  color         text,
  transmission  vehicle_transmission,
  fuel_type     vehicle_fuel_type,
  status        vehicle_status       not null default 'available',
  notes         text,
  created_at    timestamptz          not null default now(),
  updated_at    timestamptz          not null default now(),

  -- Restricciones de dominio: mejor un rechazo claro en la base que datos sucios.
  constraint vehicles_year_range    check (year between 1950 and (extract(year from now())::integer + 1)),
  constraint vehicles_mileage_min   check (mileage >= 0),
  constraint vehicles_price_min     check (price >= 0),
  constraint vehicles_brand_notblank check (btrim(brand) <> ''),
  constraint vehicles_model_notblank check (btrim(model) <> '')
);

comment on table public.vehicles is 'Stock de vehículos. La página pública solo expone status = ''available''.';
comment on column public.vehicles.price is 'Precio en pesos argentinos. numeric para no perder precisión; PostgREST lo serializa como número JSON.';

-- ----------------------------------------------------------------------------
-- Índices: los accesos reales de la demo (por sucursal, por estado, por rango)
-- ----------------------------------------------------------------------------
create index if not exists vehicles_branch_id_idx        on public.vehicles (branch_id);
create index if not exists vehicles_status_idx           on public.vehicles (status);
create index if not exists vehicles_branch_status_idx    on public.vehicles (branch_id, status);
create index if not exists vehicles_brand_idx            on public.vehicles (lower(brand));
create index if not exists vehicles_price_idx            on public.vehicles (price);
create index if not exists vehicles_mileage_idx          on public.vehicles (mileage);
create index if not exists vehicles_created_at_idx       on public.vehicles (created_at desc);

-- Único "amigable" para búsquedas por patente/VIN en mayúsculas (fase 3).
create unique index if not exists vehicles_vin_upper_uidx
  on public.vehicles (upper(vin))
  where vin is not null;

-- ----------------------------------------------------------------------------
-- updated_at automático: evita que el cliente tenga que mandarlo
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists branches_set_updated_at on public.branches;
create trigger branches_set_updated_at
  before update on public.branches
  for each row execute function public.set_updated_at();

drop trigger if exists vehicles_set_updated_at on public.vehicles;
create trigger vehicles_set_updated_at
  before update on public.vehicles
  for each row execute function public.set_updated_at();
