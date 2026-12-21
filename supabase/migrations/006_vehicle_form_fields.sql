-- ============================================================================
-- 006_vehicle_form_fields.sql — Campos del formulario de alta
--
--  - photos: galería del vehículo (array JSON de URLs https). La primera foto
--    se usa como `image_url` (portada) y el resto completa la ficha pública.
--  - brand: el panel deja de aceptar marcas libres; la base valida la lista.
--
-- Idempotente.
-- ============================================================================

alter table public.vehicles add column if not exists photos jsonb not null default '[]'::jsonb;

alter table public.vehicles drop constraint if exists vehicles_photos_array;
alter table public.vehicles add constraint vehicles_photos_array
  check (jsonb_typeof(photos) = 'array');

-- Marcas admitidas (espejo de BRAND_VALUES en apps/admin/src/schemas/vehicle.ts).
alter table public.vehicles drop constraint if exists vehicles_brand_allowed;
alter table public.vehicles add constraint vehicles_brand_allowed
  check (
    brand in (
      'Toyota', 'Volkswagen', 'Ford', 'Fiat', 'Chevrolet', 'Renault',
      'Peugeot', 'Nissan', 'Jeep', 'Hyundai', 'Honda', 'Citroën',
      'Kia', 'Mitsubishi', 'Mercedes-Benz', 'BMW', 'Audi', 'RAM',
      'Chery', 'BAIC', 'DFSK'
    )
  );

-- ----------------------------------------------------------------------------
-- El precio es información interna: `anon` no puede leer la columna.
-- El Data API exige permisos de columna además de la política RLS.
-- ----------------------------------------------------------------------------
revoke select on public.vehicles from anon;
grant select (
  id, brand, model, version, year, mileage, category, slug,
  image_url, photos, status, created_at
) on public.vehicles to anon;
