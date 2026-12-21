# Supabase — esquema, seguridad y datos de la demo

Backend compartido por la página pública y por el panel de administración
(`/apps/admin`). Todo el modelo de datos vive en este directorio como SQL
versionado: nada se configura "a mano" en el dashboard salvo la creación del
usuario administrador.

```text
supabase/
├── migrations/
│   ├── 001_init.sql   # enums, tablas branches y vehicles, índices, trigger updated_at
│   ├── 002_rls.sql    # políticas Row Level Security (anon vs authenticated)
│   ├── 003_catalog_fields.sql # slug, category, version, price nullable
│   ├── 004_vehicle_images.sql # image_url + backfill de catálogo
│   ├── 005_vehicle_photos_storage.sql # bucket público vehicle-photos + políticas
│   ├── 006_vehicle_form_fields.sql    # photos, marcas permitidas y precio privado
│   ├── 007_remove_transmission_fuel.sql # elimina transmisión y combustible
│   ├── 008_vehicle_year_floor.sql    # año 1970..actual
│   ├── 009_two_branches.sql          # 2 sucursales: Principal y Chevrolet
│   ├── 010_stock_business_rules.sql   # dominio, estados, ubicaciones, roles, publicación
│   └── 011_is_admin_rls_fix.sql       # función is_admin(): corrige recursión RLS
├── seed/
│   ├── 001_seed.sql        # 2 sucursales + 30 vehículos de demostración (idempotente)
│   └── 002_admin_user.sql  # cuenta demo admin@eskina.local / 123456 (solo dev)
├── local/             # base Podman para validar SQL/RLS sin Supabase Auth
│   ├── setup.sh
│   ├── roles.sql
│   ├── verify.sql
│   └── README.md
```

| Archivo | Qué crea | ¿Se corre en producción? |
| --- | --- | --- |
| `migrations/001_init.sql` | Tipos enum, tablas, restricciones, índices, trigger `set_updated_at` | Sí |
| `migrations/002_rls.sql` | Habilita RLS, crea las 9 políticas y otorga los grants mínimos al Data API | Sí |
| `migrations/003_catalog_fields.sql` | `slug`, `category`, `version`, `price` nullable + checks | Sí |
| `migrations/004_vehicle_images.sql` | `image_url` + backfill de slug/categoría/versión del seed | Sí |
| `migrations/005_vehicle_photos_storage.sql` | Bucket `vehicle-photos` (público) + políticas RLS: `anon` lee, `authenticated` escribe | Sí |
| `migrations/006_vehicle_form_fields.sql` | `photos` (galería), check de marcas permitidas y `price` privado para `anon` | Sí |
| `migrations/007_remove_transmission_fuel.sql` | Elimina `transmission`, `fuel_type` y sus enums | Sí |
| `migrations/008_vehicle_year_floor.sql` | Año entre 1970 y el año actual | Sí |
| `migrations/009_two_branches.sql` | 2 sucursales (Principal y Chevrolet), stock reasignado | Sí |
| `migrations/010_stock_business_rules.sql` | Dominio/VIN, `unavailable`, fecha ingreso, titular, publicación, 5 ubicaciones, roles y RLS por rol | Sí |
| `migrations/011_is_admin_rls_fix.sql` | Función `is_admin()` y políticas sin recursión (corrige 42P17) | Sí |
| `seed/001_seed.sql` | Datos de demostración con UUID fijos | No (solo dev/preview) |
| `seed/002_admin_user.sql` | Usuario administrador de la demo | No (solo dev/preview) |
| `local/setup.sh` | Postgres local + roles + verificación RLS | No (solo desarrollo) |

## Base local con Podman

Si todavía no hay proyecto Supabase, se puede validar todo el SQL sin Auth:

```bash
bash supabase/local/setup.sh
```

Crea `eskina-supabase-local` en `localhost:5433`, aplica migraciones, roles,
RLS y seed, y corre la verificación. No permite login: para eso hace falta el
proyecto real. Detalle en [`local/README.md`](local/README.md).

## Requisitos previos

- Un proyecto en [Supabase](https://supabase.com) (plan Free alcanza para la demo).
- Opción A: acceso al **SQL Editor** del proyecto (no requiere instalar nada).
- Opción B: **Supabase CLI** ≥ 1.200 y Docker para el flujo local.

```bash
# Opción B — instalación de la CLI
npm install -g supabase
supabase --version
```

## Opción A — SQL Editor (la más rápida para la demo)

1. Entrar al proyecto en Supabase → **SQL Editor** → **New query**.
2. Pegar el contenido completo de `migrations/001_init.sql` y ejecutar (**Run**).
3. Repetir con `migrations/002_rls.sql`. **El orden importa**: las políticas
   necesitan que las tablas ya existan.
4. Repetir con `migrations/003_catalog_fields.sql` y `migrations/004_vehicle_images.sql`.
   Sin ellas la web no tiene `slug`/`category`/`version`/`image_url` y el panel
   no puede cargar fotos.
5. Repetir con `migrations/005_vehicle_photos_storage.sql`: crea el bucket público
   `vehicle-photos` para subir las fotos desde el panel.
6. Repetir con `migrations/006_vehicle_form_fields.sql`: agrega la galería
   `photos`, el check de marcas permitidas y oculta `price` a `anon`.
7. Repetir con `migrations/007_remove_transmission_fuel.sql`: elimina la
   transmisión y el combustible.
8. Repetir con `migrations/008_vehicle_year_floor.sql`: limita el año a
   1970..año actual.
9. Repetir con `migrations/009_two_branches.sql`: 2 sucursales (Principal y
   Chevrolet) y reasignación del stock.
10. Repetir con `migrations/010_stock_business_rules.sql`: dominio, estados,
   ubicaciones físicas, roles, fecha de ingreso y publicación.
11. Repetir con `migrations/011_is_admin_rls_fix.sql`: función `is_admin()` y
   políticas sin recursión (sin ella, ningún admin puede escribir).
12. Repetir con `seed/001_seed.sql` (solo en el proyecto de demo).
13. Repetir con `seed/002_admin_user.sql` (solo en el proyecto de demo; también
   se puede crear la cuenta desde **Authentication → Users**, ver más abajo).
14. Verificar:

```sql
select b.name, v.status, count(*) as unidades
from public.vehicles v
join public.branches b on b.id = v.branch_id
group by 1, 2
order by 1, 2;
```

El resultado esperado son 2 sucursales y 30 unidades repartidas entre los
cuatro estados (`available`, `reserved`, `sold`, `in_service`).

> Los archivos son **idempotentes**: usan `create table if not exists`,
> `drop policy if exists`, `on conflict do nothing` y un `if not exists` antes de
> crear el usuario. Re-ejecutarlos no duplica datos ni rompe el esquema.

## Opción B — Supabase CLI

### Flujo local (Docker)

```bash
cd supabase/..          # raíz del repositorio
supabase init           # solo la primera vez; crea supabase/config.toml
supabase start          # levanta Postgres + Auth + Studio en local
supabase db reset       # aplica migrations/ y luego seed/ desde cero
```

`supabase db reset` busca los archivos en `supabase/migrations/` y, al final,
los de `supabase/seed/`. Con la estructura de este repositorio funciona tal
cual; si la CLI no detectara `seed/001_seed.sql`, aplicarlo a mano:

```bash
supabase db execute --file supabase/seed/001_seed.sql
```

El Studio local queda en `http://127.0.0.1:54323`, con la URL de API en
`http://127.0.0.1:54321` y las claves impresas por `supabase start`.

### Contra el proyecto alojado (dev o prod)

```bash
supabase login
supabase link --project-ref tu-project-ref       # el subdominio de tu proyecto
supabase db push                                 # aplica las migraciones pendientes
```

`supabase db push` registra qué migraciones ya se aplicaron en la tabla
`supabase_migrations.schema_migrations`, por lo que es seguro correrlo varias
veces. Para el seed en un proyecto alojado:

```bash
# Recomendado: pegar seed/001_seed.sql en el SQL Editor del proyecto dev.
# Alternativa con CLI (ejecuta el archivo contra la base enlazada):
psql "$SUPABASE_DB_URL" -f supabase/seed/001_seed.sql
```

`SUPABASE_DB_URL` es la cadena de conexión que se obtiene en
**Project Settings → Database → Connection string**.

> **No correr el seed en producción.** En el proyecto productivo las sucursales
> se cargan con los datos reales acordados con el cliente y el stock se migra
> desde la planilla actual (Fase 5 del roadmap).

## Crear el usuario administrador (supuesto S1)

La demo no tiene registro público: la cuenta se crea a mano (o con
`seed/002_admin_user.sql` en un proyecto de prueba).

1. Supabase → **Authentication** → **Users** → **Add user** → *Create new user*.
2. Completar **Email** con `admin@eskina.local` y **Password** con la temporal
   `123456`. La app pide solo `admin` como usuario y lo convierte a ese email
   (`resolveAuthEmail`). Cambiar la contraseña al terminar la demo.
3. Marcar **Auto Confirm User**. Si se deja desmarcado, el usuario debe
   confirmar por correo antes de poder iniciar sesión y el login devuelve
   "Email not confirmed". Si se crea con SQL en vez del dashboard, los campos
   `confirmation_token`, `recovery_token`, `email_change_token_new` y
   `email_change` deben ir como `''` (no `NULL`): GoTrue los escanea como string
   y un `NULL` produce "Database error querying schema" al hacer login.
4. **Project Settings → API Keys**: copiar la *Project URL* y la clave
   *publishable* (`sb_publishable_…`; la `anon` legacy también funciona)
   para el `.env` del panel:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key-aqui
```

5. **Authentication → Providers → Email**: dejar habilitado *Email* y
   **desactivar** *Enable Sign ups* cuando la demo pase a un entorno público.
   Así nadie puede crear cuentas aunque conozca la URL.
6. **Authentication → URL Configuration**: en *Site URL* y *Redirect URLs*
   cargar la URL donde se sirva el panel (`http://localhost:4320` en local y el
   dominio de Vercel en producción).

La `service_role` key no se usa en ningún punto de esta demo y **nunca** debe
copiarse a un archivo `.env` del frontend ni a Vercel: bypasea RLS por completo.

## Verificación de seguridad (RLS)

Con la sesión **cerrada** (clave `anon`), desde el SQL Editor con el rol
`anon` o desde la consola del navegador:

```sql
-- 1) Lectura pública: solo debe devolver 'available'.
select status, count(*) from public.vehicles group by status;

-- 2) Escritura pública: debe fallar con "new row violates row-level security policy".
insert into public.vehicles (branch_id, brand, model, year, mileage, price, status)
values ('00000000-0000-4000-8000-00000000b001', 'Fiat', 'Cronos', 2024, 0, 20000000, 'available');

-- 3) Borrado público: debe devolver 0 filas afectadas.
delete from public.vehicles where brand = 'Toyota';
```

Para ejecutarlas como `anon` en el SQL Editor:

```sql
set role anon;
-- ... consultas anteriores ...
reset role;
```

Las tres comprobaciones forman parte de los smoke tests de
[`../docs/deployment.md`](../docs/deployment.md) y de la Fase 4 del roadmap.

## Reiniciar los datos de la demo

El seed no pisa cambios hechos desde el panel (`on conflict do nothing`). Para
volver exactamente al estado inicial, descomentar el bloque **RESET** al final
de `seed/001_seed.sql`:

```sql
delete from public.vehicles where id::text like '00000000-0000-4000-8000-00000000a%';
delete from public.branches where id::text like '00000000-0000-4000-8000-00000000b%';
```

y volver a ejecutar el seed. En local, `supabase db reset` hace lo mismo de una
sola vez.

## Documentación relacionada

- [`../docs/database.md`](../docs/database.md) — referencia de tablas, tipos, índices y políticas.
- [`../docs/architecture.md`](../docs/architecture.md) — cómo se conectan el sitio público y el panel.
- [`../docs/deployment.md`](../docs/deployment.md) — migraciones en producción y variables por entorno.
