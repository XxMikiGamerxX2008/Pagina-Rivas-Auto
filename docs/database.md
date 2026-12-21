# Base de datos — referencia del modelo

Motor: **PostgreSQL** gestionado por Supabase. Toda la definición vive como SQL
versionado en [`/supabase`](../supabase/README.md); este documento es la
referencia de lectura rápida.

| Script | Contenido |
| --- | --- |
| `supabase/migrations/001_init.sql` | Enums, tablas `branches` y `vehicles`, restricciones, índices, trigger `updated_at` |
| `supabase/migrations/002_rls.sql` | Habilitación de RLS, políticas por rol y grants del Data API |
| `supabase/migrations/003_catalog_fields.sql` | `slug`, `category`, `version`, `price` nullable |
| `supabase/migrations/004_vehicle_images.sql` | `image_url` + backfill de catálogo |
| `supabase/migrations/005_vehicle_photos_storage.sql` | Bucket público `vehicle-photos` + políticas Storage (anon lee, authenticated escribe) |
| `supabase/migrations/006_vehicle_form_fields.sql` | `photos` (galería), check de marcas permitidas y `price` privado para `anon` |
| `supabase/migrations/007_remove_transmission_fuel.sql` | Elimina `transmission`, `fuel_type` y sus enums |
| `supabase/seed/001_seed.sql` | 2 sucursales y 30 vehículos de demostración |

## Diagrama entidad-relación

```mermaid
erDiagram
    BRANCHES ||--o{ VEHICLES : "tiene stock"

    BRANCHES {
        uuid        id PK
        text        code UK "clave corta (principal, chevrolet)"
        text        name UK "nombre comercial"
        text        address
        text        city
        text        province
        text        phone
        boolean     is_active "default true"
        timestamptz created_at
        timestamptz updated_at
    }

    VEHICLES {
        uuid               id PK
        uuid               branch_id FK "NOT NULL"
        text               vin UK "opcional"
        text               brand "NOT NULL"
        text               model "NOT NULL"
        text               version "opcional"
        integer            year "NOT NULL, 1970..año actual"
        integer            mileage "NOT NULL, >= 0"
        numeric            price "opcional, >= 0, (12,2)"
        text               color
        vehicle_status     status "enum, NOT NULL, default available"
        text               category "opcional, check 5 valores"
        text               slug UK "opcional, minúsculas y guiones"
        text               image_url "opcional, URL https"
        jsonb              photos "default []"
        text               notes
        timestamptz        created_at
        timestamptz        updated_at
    }
```

Relación **1 a muchos**: una sucursal tiene muchos vehículos y cada vehículo
pertenece a exactamente una sucursal. La clave foránea usa
`on delete restrict` para que no se pueda borrar una sucursal con stock
asociado (protección deliberada: en la Fase 2 se evaluará reasignación masiva).

## Tipos enumerados

```sql
create type vehicle_status as enum ('available', 'reserved', 'unavailable', 'sold', 'in_service');
```

| Enum | Valores | Etiqueta en la UI |
| --- | --- | --- |
| `vehicle_status` | `available`, `reserved`, `unavailable`, `sold`, `in_service` | Disponible, Reservado, No disponible, Vendido, En servicio |

El panel edita `available`, `unavailable`, `reserved` y `sold` (migración `010`);
`in_service` queda como valor histórico de filas viejas. La transmisión y el
combustible se eliminaron con la migración `007`.

**Las notas son opcionales** (DECISIÓN TEMPORAL a revisar): la migración `010`
retira el check `vehicles_status_notes_required`, así que no se exige detalle
por estado. El pedido original pedía "especificar en notas"; queda pendiente
confirmar con el cliente si debe volver a ser obligatorio.

La base guarda los valores en inglés (contrato estable, sin acentos ni espacios)
y el panel los muestra en español mediante `STATUS_LABELS` en
`apps/admin/src/schemas/vehicle.ts`. Los mismos valores se repiten en el esquema
Zod, de modo que lo que acepta la grilla es exactamente lo que acepta Postgres.

## Tabla `branches`

| Columna | Tipo | Nulo | Default | Notas |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | No | `gen_random_uuid()` | Clave primaria |
| `code` | `text` | No | — | Único. Clave corta y estable para referencias internas |
| `name` | `text` | No | — | Único. Nombre comercial que se muestra en el selector |
| `address` | `text` | Sí | — | Dirección de calle |
| `city` | `text` | Sí | — | Localidad |
| `province` | `text` | Sí | — | Provincia |
| `phone` | `text` | Sí | — | Teléfono de contacto |
| `is_active` | `boolean` | No | `true` | Permite "apagar" una sucursal sin borrarla ni romper el histórico |
| `created_at` | `timestamptz` | No | `now()` | |
| `updated_at` | `timestamptz` | No | `now()` | Mantenida por trigger |

**Restricciones**: `branches_code_key` y `branches_name_key` (unicidad) y
`branches_code_allowed` (migración `010`): la base solo acepta las 5 ubicaciones
físicas del negocio — `agencia`, `local-lavalle`, `galpon`, `agencia-litoral`,
`agencia-buenos-aires` — que el panel muestra como "Ubicación física".
`is_active = false` oculta la ubicación de la lectura pública y bloquea
asignarle vehículos nuevos (ver políticas de inserción).

## Tabla `vehicles`

| Columna | Tipo | Nulo | Default | Notas |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | No | `gen_random_uuid()` | Clave primaria. La usa AG Grid como `getRowId` para actualizaciones inmutables |
| `branch_id` | `uuid` | **No** | — | FK → `branches(id)`, `on delete restrict` |
| `vin` | `text` | Sí | — | Único cuando se informa (índice funcional sobre `upper(vin)`). **Obligatorio si no hay dominio** (migración `010`) |
| `domain` | `text` | Sí | — | Dominio (patente argentina): `AAA999`, `AA999BB` o `A999AAA` (migración `010`). **Nunca se expone a la web** |
| `owner_name` | `text` | Sí | — | Titular del vehículo (columna del Excel del cliente). Migración `010` |
| `brand` | `text` | **No** | — | Sin espacios en blanco (`btrim(brand) <> ''`) |
| `model` | `text` | **No** | — | Sin espacios en blanco |
| `version` | `text` | Sí | — | Versión comercial. Migración `003` |
| `year` | `integer` | **No** | — | `check (year between 1970 and año_actual)` |
| `mileage` | `integer` | **No** | — | Kilómetros. `check (mileage >= 0)` |
| `price` | `numeric(12,2)` | Sí | — | Pesos argentinos. `check (price >= 0)`. `NULL` = "consultar precio" (migración `003`). **Privado para `anon`**: la migración `006` revoca el `SELECT` de esta columna |
| `color` | `text` | Sí | — | Texto libre |
| `status` | `vehicle_status` | **No** | `'available'` | Condición del vehículo. **Nunca se expone a la web** (el `anon` no puede leer la columna) |
| `listed_at` | `date` | **No** | `current_date` | Fecha ingreso: día en que el vehículo entró al listado. Alimenta el semáforo de colores del panel (blanco <30 días, naranja 30–90, rojo >90, verde vendido, amarillo fuera del local). Migración `010` |
| `published` | `boolean` | **No** | `false` | Estado "Publicado / Sin Publicar" del panel. La web solo muestra filas con `published = true` y `status = 'available'`. Migración `010` |
| `published_at` | `date` | Sí | — | Fecha de publicación en la web (columna "Fecha" del Excel del cliente). Migración `010` |
| `category` | `text` | Sí | — | Categoría del catálogo público. `check` contra `SUV`, `Pickup`, `Sedán`, `Hatchback`, `Utilitario` (migración `003`) |
| `slug` | `text` | Sí | — | Slug de la foto: deriva `/img/ig/stock/<slug>-1200.webp` y la entrada de `credits.json`. Único cuando se informa (migración `003`) |
| `image_url` | `text` | Sí | — | Portada del vehículo: URL pública del bucket `vehicle-photos` (subida desde el panel) o URL https externa. La web la prefiere sobre el slug local (migración `004`) |
| `photos` | `jsonb` | **No** | `'[]'` | Galería de la ficha: array de URLs https. La primera foto es la portada (`image_url`). Migración `006` |
| `notes` | `text` | Sí | — | Observaciones internas; **opcionales** (decisión temporal a revisar, migración `010`) |
| `created_at` | `timestamptz` | No | `now()` | |
| `updated_at` | `timestamptz` | No | `now()` | Mantenida por trigger. Base del optimistic locking de la Fase 2 |

### Por qué `numeric(12,2)` y no `float`

El dinero no se guarda en punto flotante: `numeric` evita errores de redondeo al
sumar o comparar precios. PostgREST lo serializa como número JSON, y el esquema
Zod usa `z.coerce.number()` para tolerar tanto `42900000` como `"42900000.00"`.
Con 12 dígitos y 2 decimales el máximo representable es 9.999.999.999,99.

### `updated_at` automático

```sql
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger vehicles_set_updated_at
  before update on public.vehicles
  for each row execute function public.set_updated_at();
```

El cliente nunca envía `updated_at`: lo fija el servidor. Eso lo convierte en
una marca confiable para detectar conflictos de edición concurrente (Fase 2) y
en un dato auditable de "última modificación" (Fase 5).

## Índices

| Índice | Definición | Motivo |
| --- | --- | --- |
| `vehicles_branch_id_idx` | `(branch_id)` | Filtro por sucursal del panel |
| `vehicles_status_idx` | `(status)` | Lectura pública (`status = 'available'`) |
| `vehicles_branch_status_idx` | `(branch_id, status)` | Vista "stock disponible de una sucursal" |
| `vehicles_brand_idx` | `(lower(brand))` | Filtro y futura búsqueda por marca sin distinguir mayúsculas |
| `vehicles_price_idx` | `(price)` | Rangos de precio |
| `vehicles_mileage_idx` | `(mileage)` | Rangos de kilometraje |
| `vehicles_created_at_idx` | `(created_at desc)` | Orden por defecto de la grilla ("más recientes primero") |
| `vehicles_vin_upper_uidx` | `unique (upper(vin)) where vin is not null` | Evita VIN duplicados sin obligar a cargarlo |

Con 22 filas estos índices no se notan; están puestos ahora porque el costo de
agregarlos después (migración + bloqueo de tabla) es mayor que el de dejarlos
desde el día uno. La paginación server-side de la Fase 3 los usa directamente.

## Seguridad: Row Level Security

RLS está **habilitado** en las dos tablas. Sin políticas, Postgres niega todo:
por eso cada acceso está explícitamente autorizado.

| Rol | `profiles` | `branches` | `vehicles` |
| --- | --- | --- | --- |
| `anon` (visitante, clave pública) | sin acceso | SELECT de ubicaciones con `is_active = true` | SELECT solo con `status = 'available'` **y** `published = true` |
| `authenticated` con rol `operario` | lee su propio perfil | solo SELECT | solo SELECT (ve el stock completo) |
| `authenticated` con rol `admin` | lee y edita perfiles | SELECT, INSERT, UPDATE, DELETE | SELECT total, INSERT, UPDATE, DELETE |
| `service_role` | Bypasea RLS | Bypasea RLS | Bypasea RLS. **Nunca en el frontend** |

Los roles viven en la tabla `profiles` (migración `010`): un `uuid` que referencia
a `auth.users`, un `role` entre `operario` y `admin` y RLS propia. El trigger
`on_auth_user_created` crea el perfil como `operario` al darse de alta en
Authentication; la promoción a administrador es manual en la base:

```sql
update public.profiles set role = 'admin' where id = '<uid del usuario>';
```

Todas las políticas de escritura exigen un perfil `admin`:

```sql
exists (
  select 1 from public.profiles me
  where me.id = auth.uid() and me.role = 'admin'
)
```

Las políticas de un mismo comando se combinan con `OR`, por lo que el
administrador ve el stock completo aunque también exista la política pública.

```sql
alter table public.branches enable row level security;
alter table public.vehicles enable row level security;

-- Lectura pública -----------------------------------------------------------
create policy branches_public_read on public.branches
  for select to anon, authenticated
  using (is_active = true);

create policy vehicles_public_read_available on public.vehicles
  for select to anon
  using (status = 'available' and published = true);

-- Administración autenticada ------------------------------------------------
-- Escribir exige perfil admin; leer el stock completo vale para operario.
create policy vehicles_admin_read on public.vehicles
  for select to authenticated
  using (true);

create policy vehicles_admin_insert on public.vehicles
  for insert to authenticated
  with check (
    exists (select 1 from public.profiles me
            where me.id = auth.uid() and me.role = 'admin')
    and exists (select 1 from public.branches b
            where b.id = branch_id and b.is_active = true)
  );

create policy vehicles_admin_update on public.vehicles
  for update to authenticated
  using (
    exists (select 1 from public.profiles me
            where me.id = auth.uid() and me.role = 'admin')
  )
  with check (
    exists (select 1 from public.profiles me
            where me.id = auth.uid() and me.role = 'admin')
    and exists (select 1 from public.branches b
            where b.id = branch_id and b.is_active = true)
  );

create policy vehicles_admin_delete on public.vehicles
  for delete to authenticated
  using (
    exists (select 1 from public.profiles me
            where me.id = auth.uid() and me.role = 'admin')
  );

-- Escritura sobre ubicaciones físicas (alta, edición y baja lógica) ---------
-- Las 5 ubicaciones son fijas: solo un admin podría tocarlas.
create policy branches_admin_insert on public.branches
  for insert to authenticated
  with check (
    exists (select 1 from public.profiles me
            where me.id = auth.uid() and me.role = 'admin')
  );
create policy branches_admin_update on public.branches
  for update to authenticated
  using (
    exists (select 1 from public.profiles me
            where me.id = auth.uid() and me.role = 'admin')
  )
  with check (
    exists (select 1 from public.profiles me
            where me.id = auth.uid() and me.role = 'admin')
  );
create policy branches_admin_delete on public.branches
  for delete to authenticated
  using (
    exists (select 1 from public.profiles me
            where me.id = auth.uid() and me.role = 'admin')
  );
```

La condición `exists (… profiles … role = 'admin')` se repite en cada política:
no hay función auxiliar, así que cada política es autónoma y auditable.

Decisiones de diseño:

1. **El filtro de visibilidad pública vive en la base, no en el cliente.** La
   página pública podría pedir todo el stock y filtrar en JavaScript, pero eso
   expondría unidades vendidas, reservas y notas internas a cualquiera que abra
   la consola del navegador. Con RLS el dato sensible no sale del servidor.
2. **`with check` sobre la sucursal activa.** Impide colgar stock de una
   sucursal dada de baja o de un `branch_id` inexistente, incluso si alguien
   construye la petición a mano.
3. **No hay políticas de escritura para `anon`.** Un visitante no puede crear,
   modificar ni borrar nada: la denegación es el comportamiento por defecto.
4. **Dos rangos en un solo panel.** Un mismo usuario `authenticated` puede ser
   `operario` (solo ve el listado) o `admin` (edita el stock). El rol lo decide
   la tabla `profiles`, no el cliente: aunque el panel oculte botones, la base
   rechaza cualquier escritura de un operario.

### Permisos del Data API

Además de RLS, los roles necesitan `GRANT` sobre las tablas: desde octubre 2026 Supabase ya no expone automáticamente las tablas nuevas. `002_rls.sql` da `SELECT` a `anon` y `SELECT, INSERT, UPDATE, DELETE` a `authenticated`, y revoca los privilegios por defecto `TRUNCATE`, `REFERENCES` y `TRIGGER` que el panel no usa. RLS sigue decidiendo qué filas ve cada rol.

La migración `006` ajusta el acceso público a nivel columna: revoca el `SELECT` de la tabla a `anon` y lo otorga solo sobre las columnas que la web consume. `price` queda afuera, así que la cifra no sale de la base para un visitante; el panel autenticado conserva el `SELECT` completo.

La migración `010` endurece esa lista: `anon` tampoco recibe `status`, `domain`,
`vin`, `owner_name`, `listed_at`, `published` ni `published_at`. El visitante no
puede ver el estado del vehículo, ni su dominio, ni su VIN, ni cuándo fue
listado o publicado: la web pública solo recibe los datos del catálogo.

### Prueba de humo de RLS

```sql
set role anon;
select status, count(*) from public.vehicles group by status;
-- ERROR: permiso denegado para la columna status (migración 010)
insert into public.vehicles (branch_id, brand, model, year, mileage, price, status)
values ('00000000-0000-4000-8000-00000000b101', 'Fiat', 'Cronos', 2024, 0, 20000000, 'available');
-- ERROR: new row violates row-level security policy for table "vehicles"
reset role;
```

Pruebas de humo de las reglas de stock (migración `010`):

```sql
insert into public.vehicles (branch_id, brand, model, year, mileage, notes)
values ('00000000-0000-4000-8000-00000000b101', 'Fiat', 'Cronos', 2024, 0, 'Detalle');
-- ERROR: check constraint "vehicles_domain_or_vin_required" (sin dominio y sin VIN)

insert into public.vehicles (branch_id, brand, model, year, mileage, domain, notes)
values ('00000000-0000-4000-8000-00000000b101', 'Fiat', 'Cronos', 2024, 0, 'AB123CD', null);
-- OK: las notas son opcionales (decisión temporal a revisar, migración 010)

insert into public.branches (code, name) values ('deposito', 'Depósito');
-- ERROR: check constraint "branches_code_allowed" (solo 5 ubicaciones fijas)

-- Con sesión de operario, esto falla:
update public.vehicles set notes = 'x' where id = '<uuid>';
-- ERROR: new row violates row-level security policy (rol operario, solo lectura)
```

## Almacenamiento de fotos (Storage)

Las fotos subidas desde el panel viven en el bucket público **`vehicle-photos`**
(migración `005_vehicle_photos_storage.sql`). El navegador las convierte a WebP
(máx. 1600 px, calidad 0.82) antes de subirlas. El objeto se guarda en
`vehicles/<id>/photo.webp` y su URL pública se copia a `vehicles.image_url`.

- Lectura: **`anon`** puede ver cualquier objeto del bucket (por eso la web
  pública muestra la imagen sin token).
- Escritura: solo **`authenticated`** (el administrador con sesión) sube,
  reemplaza o borra objetos.
- Límite: 10 MB y solo `image/jpeg`, `image/png`, `image/webp`, `image/gif`.

La página pública prefiere `image_url` (el bucket) sobre el `slug` local; sin
ninguno, muestra el arte SVG de silueta.

## Datos de demostración

`seed/001_seed.sql` carga 2 sucursales y 30 vehículos con UUID fijos y
`on conflict do nothing`, de modo que se puede re-ejecutar sin duplicar ni
pisar cambios hechos desde el panel.

| Sucursal | `code` | Unidades |
| --- | --- | --- |
| Eskina Principal | `principal` | 15 |
| Eskina Chevrolet | `chevrolet` | 15 |

Las dos están en Gualeguaychú (Entre Ríos): casa central y sucursal Chevrolet.

Distribución pensada para ejercitar todos los filtros: años 2017–2025,
kilometraje 5.900–118.400, precios 9.850.000–68.900.000 ARS, 11 marcas,
los cuatro estados y las marcas del catálogo. Algunas filas tienen `vin` y
`notes` en `NULL` para verificar el comportamiento de los campos opcionales.

Los UUID de las sucursales son estables y se usan en los ejemplos de esta
documentación:

```text
00000000-0000-4000-8000-00000000b001  Eskina Principal
00000000-0000-4000-8000-00000000b002  Eskina Chevrolet
```

## Evolución prevista del esquema

| Fase | Cambio | Impacto |
| --- | --- | --- |
| 1 | Campos que pida el cliente (patente, versión, fotos, precio financiado, vendedor) | Columnas nuevas, nullable, sin migración de datos |
| 2 | `deleted_at` para soft delete + políticas que lo contemplen | Migración aditiva; las políticas públicas agregan `and deleted_at is null` |
| 3 | Búsqueda full-text (`tsvector` generado + índice GIN) | Migración aditiva |
| 5 | Tabla `vehicle_history` de auditoría (trigger de historial) | Tabla nueva, sin tocar `vehicles` |
| 6 | Tablas `roles`, `user_branches` y políticas por usuario | Migración aditiva + reescritura de políticas de escritura |

Todas las migraciones son aditivas: ninguna requiere reescribir datos
existentes, lo que mantiene el riesgo bajo durante la operación.

## Documentación relacionada

- [`README.md`](README.md) — cómo levantar la demo completa.
- [`architecture.md`](architecture.md) — flujo de datos y decisiones técnicas.
- [`../supabase/README.md`](../supabase/README.md) — ejecución de migraciones y seed.
