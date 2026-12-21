-- ============================================================================
-- 003_catalog_fields.sql — Campos que el catálogo público necesita
--
-- El catálogo de apps/web no se puede alimentar del esquema de 001_init.sql:
-- le faltan la categoría de filtro, el slug de la foto y la versión, y el
-- precio es obligatorio mientras la web admite "consultar precio".
--
-- Idempotente: se puede reejecutar sin duplicar columnas ni constraints.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Columnas nuevas
-- ----------------------------------------------------------------------------
-- slug: nombre estable para derivar /img/ig/stock/<slug>-1200.webp y su
-- entrada en credits.json. Opcional: sin foto, el catálogo usa el arte SVG.
alter table public.vehicles add column if not exists slug text;

-- category: alimenta los chips de filtro de la web. Se valida en la base
-- porque es una regla de negocio, no un detalle de presentación.
alter table public.vehicles add column if not exists category text;

-- version: subtítulo de la card y fila "Versión" de la ficha técnica.
alter table public.vehicles add column if not exists version text;

-- ----------------------------------------------------------------------------
-- Precio opcional ("Consultar precio")
-- ----------------------------------------------------------------------------
alter table public.vehicles alter column price drop not null;

-- ----------------------------------------------------------------------------
-- Validaciones
-- ----------------------------------------------------------------------------
alter table public.vehicles drop constraint if exists vehicles_slug_format;
alter table public.vehicles add constraint vehicles_slug_format
  check (slug is null or slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

alter table public.vehicles drop constraint if exists vehicles_category_check;
alter table public.vehicles add constraint vehicles_category_check
  check (
    category is null
    or category in ('SUV', 'Pickup', 'Sedán', 'Hatchback', 'Utilitario')
  );

-- Un slug repetido pisaría la foto de otra ficha. Índice parcial: los NULL
-- no compiten entre sí, así se puede cargar el stock sin fotos primero.
create unique index if not exists vehicles_slug_unique
  on public.vehicles (slug)
  where slug is not null;
