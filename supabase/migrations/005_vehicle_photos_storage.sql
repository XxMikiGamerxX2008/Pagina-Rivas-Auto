-- ============================================================================
-- 005_vehicle_photos_storage.sql — Bucket público para las fotos del stock
--
-- El panel sube las fotos de los vehículos desde el gestor de archivos y
-- guarda en `vehicles.image_url` la URL pública del objeto. El bucket es
-- público para que la página pública muestre la imagen sin token; la escritura
-- queda restringida al rol `authenticated` (el administrador con sesión).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Bucket (idempotente). Límite: 10 MB, solo imágenes.
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vehicle-photos', 'vehicle-photos', true, 10485760,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update set
  public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- ----------------------------------------------------------------------------
-- Políticas RLS sobre storage.objects, acotadas a este bucket.
-- ----------------------------------------------------------------------------
drop policy if exists vehicle_photos_public_read on storage.objects;
create policy vehicle_photos_public_read
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'vehicle-photos');

drop policy if exists vehicle_photos_admin_insert on storage.objects;
create policy vehicle_photos_admin_insert
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'vehicle-photos');

drop policy if exists vehicle_photos_admin_update on storage.objects;
create policy vehicle_photos_admin_update
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'vehicle-photos')
  with check (bucket_id = 'vehicle-photos');

drop policy if exists vehicle_photos_admin_delete on storage.objects;
create policy vehicle_photos_admin_delete
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'vehicle-photos');
