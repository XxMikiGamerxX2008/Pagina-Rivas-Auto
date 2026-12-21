-- ============================================================================
-- 004_vehicle_images.sql — Foto cargable desde el panel + contenido real
--
-- La web ya sabía derivar /img/ig/stock/<slug>-1200.webp, pero el panel no
-- tenía forma de cargar fotos. Se agrega `image_url` (URL https opcional):
-- si hay URL, la web la prefiere; si no, usa el slug local; si tampoco hay
-- slug, muestra el arte SVG.
--
-- Además se rellenan slug/category/version del seed para que el catálogo
-- público tenga chips y fotos donde ya existen WebP (amarok, territory,
-- etios). Idempotente: solo toca filas con slug IS NULL.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Columna nueva
-- ----------------------------------------------------------------------------
alter table public.vehicles add column if not exists image_url text;

alter table public.vehicles drop constraint if exists vehicles_image_url_format;
alter table public.vehicles add constraint vehicles_image_url_format
  check (image_url is null or image_url ~ '^https://[^[:space:]]+$');

comment on column public.vehicles.image_url is 'Foto cargada desde el panel (URL https). La web la prefiere sobre el slug local.';

-- ----------------------------------------------------------------------------
-- Backfill de catálogo (solo donde falta slug)
-- ----------------------------------------------------------------------------
update public.vehicles set
  slug = case id::text
    when '00000000-0000-4000-8000-00000000a001' then 'toyota-hilux'
    when '00000000-0000-4000-8000-00000000a002' then 'volkswagen-amarok'
    when '00000000-0000-4000-8000-00000000a003' then 'ford-territory'
    when '00000000-0000-4000-8000-00000000a004' then 'jeep-renegade'
    when '00000000-0000-4000-8000-00000000a005' then 'volkswagen-polo'
    when '00000000-0000-4000-8000-00000000a006' then 'fiat-toro'
    when '00000000-0000-4000-8000-00000000a007' then 'renault-duster'
    when '00000000-0000-4000-8000-00000000a008' then 'toyota-corolla-cross'
    when '00000000-0000-4000-8000-00000000a009' then 'fiat-cronos'
    when '00000000-0000-4000-8000-00000000a010' then 'chevrolet-tracker'
    when '00000000-0000-4000-8000-00000000a011' then 'toyota-corolla'
    when '00000000-0000-4000-8000-00000000a012' then 'ford-ranger'
    when '00000000-0000-4000-8000-00000000a013' then 'nissan-versa'
    when '00000000-0000-4000-8000-00000000a014' then 'hyundai-hb20s'
    when '00000000-0000-4000-8000-00000000a015' then 'peugeot-208'
    when '00000000-0000-4000-8000-00000000a016' then 'renault-kangoo'
    when '00000000-0000-4000-8000-00000000a017' then 'toyota-etios'
    when '00000000-0000-4000-8000-00000000a018' then 'chevrolet-onix'
    when '00000000-0000-4000-8000-00000000a019' then 'toyota-yaris'
    when '00000000-0000-4000-8000-00000000a020' then 'fiat-mobi'
    when '00000000-0000-4000-8000-00000000a021' then 'nissan-leaf'
    when '00000000-0000-4000-8000-00000000a022' then 'volkswagen-nivus'
    else slug
  end,
  category = case id::text
    when '00000000-0000-4000-8000-00000000a001' then 'Pickup'
    when '00000000-0000-4000-8000-00000000a002' then 'Pickup'
    when '00000000-0000-4000-8000-00000000a003' then 'SUV'
    when '00000000-0000-4000-8000-00000000a004' then 'SUV'
    when '00000000-0000-4000-8000-00000000a005' then 'Hatchback'
    when '00000000-0000-4000-8000-00000000a006' then 'Pickup'
    when '00000000-0000-4000-8000-00000000a007' then 'SUV'
    when '00000000-0000-4000-8000-00000000a008' then 'SUV'
    when '00000000-0000-4000-8000-00000000a009' then 'Sedán'
    when '00000000-0000-4000-8000-00000000a010' then 'SUV'
    when '00000000-0000-4000-8000-00000000a011' then 'Sedán'
    when '00000000-0000-4000-8000-00000000a012' then 'Pickup'
    when '00000000-0000-4000-8000-00000000a013' then 'Sedán'
    when '00000000-0000-4000-8000-00000000a014' then 'Sedán'
    when '00000000-0000-4000-8000-00000000a015' then 'Hatchback'
    when '00000000-0000-4000-8000-00000000a016' then 'Utilitario'
    when '00000000-0000-4000-8000-00000000a017' then 'Sedán'
    when '00000000-0000-4000-8000-00000000a018' then 'Hatchback'
    when '00000000-0000-4000-8000-00000000a019' then 'Hatchback'
    when '00000000-0000-4000-8000-00000000a020' then 'Hatchback'
    when '00000000-0000-4000-8000-00000000a021' then 'Hatchback'
    when '00000000-0000-4000-8000-00000000a022' then 'SUV'
    else category
  end,
  version = case id::text
    when '00000000-0000-4000-8000-00000000a001' then 'CD 4x4 SRV'
    when '00000000-0000-4000-8000-00000000a002' then 'Comfort 3.0 V6 AT'
    when '00000000-0000-4000-8000-00000000a003' then 'SEL'
    when '00000000-0000-4000-8000-00000000a004' then 'Sport 1.8'
    when '00000000-0000-4000-8000-00000000a005' then 'Highline 1.6 MSI'
    when '00000000-0000-4000-8000-00000000a006' then 'Freedom 1.8 AT'
    when '00000000-0000-4000-8000-00000000a007' then 'Intens 1.6'
    when '00000000-0000-4000-8000-00000000a008' then 'SEG Hybrid'
    when '00000000-0000-4000-8000-00000000a009' then 'Drive 1.3'
    when '00000000-0000-4000-8000-00000000a010' then 'LT 1.2T'
    when '00000000-0000-4000-8000-00000000a011' then 'XEI 2.0 CVT'
    when '00000000-0000-4000-8000-00000000a012' then 'Limited 3.0 V6 AT'
    when '00000000-0000-4000-8000-00000000a013' then 'Advance CVT'
    when '00000000-0000-4000-8000-00000000a014' then 'Comfort 1.6'
    when '00000000-0000-4000-8000-00000000a015' then 'Feline 1.6 AT'
    when '00000000-0000-4000-8000-00000000a016' then 'Express 1.6'
    when '00000000-0000-4000-8000-00000000a017' then 'XLS 1.5'
    when '00000000-0000-4000-8000-00000000a018' then 'LT 1.2'
    when '00000000-0000-4000-8000-00000000a019' then 'XL 1.5'
    when '00000000-0000-4000-8000-00000000a020' then 'Like 1.0'
    when '00000000-0000-4000-8000-00000000a021' then 'e+'
    when '00000000-0000-4000-8000-00000000a022' then 'Highline 200 TSI'
    else version
  end
where slug is null;
