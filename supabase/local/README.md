# Base local de la Fase 0 (Podman)

Permite ejecutar las migraciones, el seed y la prueba de RLS sin depender de un
proyecto Supabase remoto. **No reemplaza a Supabase**: acá no hay Auth ni
PostgREST, así que el panel no puede iniciar sesión contra esta base. Su función
es validar SQL y seguridad antes de apuntar `apps/admin` al proyecto real.

Para la demo que se muestra hoy **no hace falta este contenedor**: el panel
arranca en modo local con `VITE_*` vacías y datos en `localStorage`
(`apps/admin/src/demo/`). Este SQL queda como verificación de la futura base.

## Uso

```bash
bash supabase/local/setup.sh
```

El script:

1. Crea o arranca el contenedor `eskina-supabase-local` (Postgres 16 alpine).
2. Aplica `migrations/001_init.sql`, `local/roles.sql`, `migrations/002_rls.sql` y
   `seed/001_seed.sql`, en ese orden.
3. Corre `local/verify.sql` dentro de una transacción que se revierte:
   comprueba RLS por rol, el seed de 2 sucursales / 30 vehículos, el rechazo de
   inserts con `anon` y con sucursal inexistente, y el trigger `updated_at`.

Es idempotente. Para empezar de cero:

```bash
podman rm -f eskina-supabase-local
podman volume rm eskina-supabase-local-data
bash supabase/local/setup.sh
```

## Configuración

| Variable | Default | Para qué |
| --- | --- | --- |
| `ESKINA_DB_CONTAINER` | `eskina-supabase-local` | Nombre del contenedor |
| `ESKINA_DB_VOLUME` | `eskina-supabase-local-data` | Volumen persistente |
| `ESKINA_DB_PORT` | `5433` | Puerto host de Postgres |
| `ESKINA_DB_PASSWORD` | `eskina_dev` | Password del usuario `postgres` |

Conexión de prueba:

```bash
podman exec -it eskina-supabase-local psql -U postgres -d postgres
```

## Cuenta de administrador (para el proyecto Supabase real)

El login de la demo pide **usuario** `admin`, no email. La app convierte
`admin` en `admin@eskina.local` antes de llamar a Supabase Auth
(`resolveAuthEmail` en `features/auth/useAuth.ts`).

En Supabase: **Authentication → Add user** con email `admin@eskina.local`,
contraseña temporal `123456` y **Auto Confirm User** activado. Desactivar
también *Allow new users to sign up* en Authentication → Providers → Email.
La contraseña se cambia después de la demo.
