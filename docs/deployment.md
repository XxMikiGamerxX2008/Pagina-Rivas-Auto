# Despliegue — Panel de administración y Supabase

Guía operativa para publicar el panel de administración (`apps/admin`) en Vercel y configurar Supabase en desarrollo y producción. Para el plan general ver [roadmap.md](roadmap.md); para el esquema y las políticas ver [database.md](database.md) y [architecture.md](architecture.md); para el contexto general ver [README.md](README.md).

> **Alcance.** Este documento cubre la demo (Fase 0). El despliegue definitivo del sitio público y los dominios propios se tratan en la Fase 7 de la [roadmap.md](roadmap.md).

## 0. Antes de desplegar: puesta en marcha local

Requisitos: Node.js 20+, una cuenta en [supabase.com](https://supabase.com) con un proyecto de desarrollo creado y una cuenta en [vercel.com](https://vercel.com).

```bash
# 1. Panel de administración
cd apps/admin
cp .env.example .env       # completar con la URL y la clave anon del proyecto DEV
npm install
npm run dev                # http://localhost:4320

# 2. Base de datos: aplicar en el proyecto dev, en este orden
#    supabase/migrations/001_init.sql   (enums, tablas, índices, trigger)
#    supabase/migrations/002_rls.sql    (políticas RLS)
#    supabase/migrations/003_catalog_fields.sql (slug, category, version, price nullable)
#    supabase/migrations/004_vehicle_images.sql (image_url + backfill)
#    supabase/migrations/005_vehicle_photos_storage.sql (bucket vehicle-photos + políticas)
#    supabase/migrations/006_vehicle_form_fields.sql (photos, marcas y precio privado)
#    supabase/migrations/007_remove_transmission_fuel.sql (quita transmisión y combustible)
#    supabase/migrations/008_vehicle_year_floor.sql (año 1970..actual)
#    supabase/migrations/009_two_branches.sql (2 sucursales: Principal y Chevrolet)
#    supabase/migrations/010_stock_business_rules.sql (dominio, estados, ubicaciones, roles)
#    supabase/migrations/011_is_admin_rls_fix.sql (is_admin(): corrige recursión RLS)
#    supabase/seed/001_seed.sql         (solo desarrollo: 2 sucursales + 30 vehículos)

#    supabase/seed/002_admin_user.sql  (solo dev: cuenta admin@eskina.local / 123456)

# 3. O crear la cuenta a mano en Authentication → Users del dashboard
```

Validar localmente: login correcto, grilla con los 22 vehículos del seed, edición de una celda con autoguardado y filtros operativos. Solo entonces continuar con el deploy.

## 1. Deploy de `apps/admin` en Vercel

El panel es una SPA de Vite (React 19 + TypeScript estricto). Datos de build:

| Parámetro | Valor |
| --- | --- |
| Root Directory | `apps/admin` |
| Framework preset | Vite |
| Build Command | `npm run build` (ejecuta `tsc --noEmit && vite build`) |
| Output Directory | `dist` |
| Node.js | 20 o superior (`engines` en `apps/admin/package.json`) |

> **Importante: dos proyectos Vite en un mismo repo.** El sitio público vive en `apps/web` (puerto dev 4310) y el panel en `apps/admin` (puerto dev 4320). La raíz solo orquesta scripts. Cada uno se despliega como un proyecto **separado** de Vercel con su propio Root Directory: `apps/admin` para el panel y `apps/web` para el sitio público. No comparten `package.json` ni build.

### 1.1 Vía A — Dashboard de Vercel (recomendada)

1. Ingresar a [vercel.com/new](https://vercel.com/new) con la cuenta del cliente (el proyecto debe quedar a su nombre).
2. Importar el repositorio `Pagina-Concesionaria`.
3. En **Configure Project**, editar **Root Directory** y seleccionar `apps/admin`.
4. Verificar que el Framework preset detecte **Vite**, el Build Command sea `npm run build` y el Output Directory sea `dist`.
5. Cargar las variables de entorno (ver sección 3) antes del primer deploy.
6. Pulsar **Deploy** y esperar el build de producción.
7. Vercel genera una URL `*.vercel.app`; repetir el deploy en cada push a la rama principal (Preview automática para el resto de las ramas).

### 1.2 Vía B — Vercel CLI

```bash
cd apps/admin
npm install
npx vercel login
npx vercel            # primer deploy (Preview); responder "apps/admin" como raíz
npx vercel --prod     # deploy de Producción
```

La CLI respeta el Root Directory desde donde se ejecuta. Cargar las variables con:

```bash
npx vercel env add VITE_SUPABASE_URL production
npx vercel env add VITE_SUPABASE_ANON_KEY production
```

Comprobar el resultado localmente antes de subir:

```bash
npm run build
npm run preview   # sirve dist/ en http://localhost:4320
```

## 2. Supabase: desarrollo vs. producción

Se recomiendan **dos proyectos Supabase separados** (por ejemplo `eskina-dev` y `eskina-prod`):

- Las migraciones y el seed se prueban en dev antes de tocar datos reales.
- Las pruebas E2E y de seguridad (Fase 4) escriben y borran datos sin riesgo.
- Un error de RLS o una migración fallida en dev nunca afecta al stock real.
- Las credenciales de cada entorno quedan aisladas y se pueden rotar por separado.

Cómo apuntar cada entorno:

| Entorno | Proyecto Supabase | Dónde se configura |
| --- | --- | --- |
| Desarrollo local (`npm run dev`) | `eskina-dev` | `apps/admin/.env` (copiado de `.env.example`, fuera de git) |
| Vercel Preview | `eskina-dev` | Variables del entorno *Preview* del proyecto Vercel |
| Vercel Production | `eskina-prod` | Variables del entorno *Production* del proyecto Vercel |

Las claves se obtienen en el dashboard de Supabase: **Project Settings → API Keys** (URL del proyecto, clave *publishable* `sb_publishable_…` o `anon` legacy, y clave `service_role`). El panel solo usa la clave pública; `service_role` nunca se copia al repo ni al bundle.

## 3. Variables de entorno

| Variable | Descripción | Local (`.env`) | Vercel Preview | Vercel Production |
| --- | --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | URL del proyecto: `https://tu-proyecto.supabase.co` | Sí (dev) | Sí (dev) | Sí (prod) |
| `VITE_SUPABASE_ANON_KEY` | Clave pública `publishable` (`sb_publishable_…`) o `anon` legacy; la RLS decide qué puede hacer | Sí (dev) | Sí (dev) | Sí (prod) |
| `VITE_SITE_URL` | Dominio público sin barra final, solo para `apps/web`: habilita la vista previa de enlaces (`og:image` absoluto) y genera `sitemap.xml` | Opcional | Opcional | Sí (prod) |

Ejemplo de `apps/admin/.env` (nunca versionar este archivo):

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key-aqui
```

### Advertencias de seguridad

- **`service_role` y la contraseña de la base NUNCA van al frontend.** La clave `service_role` bypasea RLS por completo: solo puede usarse en procesos de servidor (migraciones, jobs). Ninguna variable del bundle debe contenerla.
- **Todo `VITE_*` queda expuesto en el bundle de producción.** Vite inyecta estas variables en el JavaScript que descarga el navegador; cualquiera puede leer la URL y la clave `anon`. Esto es esperable y seguro **solo porque la seguridad depende de RLS** (`supabase/migrations/002_rls.sql`): `anon` únicamente lee vehículos `available` y sucursales activas, y no puede escribir. Si se debilita una política, se debilita todo el sistema.
- La cuenta de administrador se crea a mano en **Authentication → Users** del dashboard (no hay registro público en la app).

## 4. Migraciones en producción

Los archivos viven en `supabase/migrations/` y deben aplicarse **en orden numérico**: `001_init.sql` (enums, tablas, índices, trigger `set_updated_at`), `002_rls.sql` (políticas), `003_catalog_fields.sql` (`slug`, `category`, `version`, `price` nullable), `004_vehicle_images.sql` (`image_url` + backfill), `005_vehicle_photos_storage.sql` (bucket `vehicle-photos` + políticas), `006_vehicle_form_fields.sql` (`photos`, marcas permitidas y `price` privado) y `007_remove_transmission_fuel.sql` (elimina transmisión y combustible), `008_vehicle_year_floor.sql` (año 1970..actual), `009_two_branches.sql` (2 sucursales), `010_stock_business_rules.sql` (dominio, estados, ubicaciones físicas, roles y publicación) y `011_is_admin_rls_fix.sql` (función `is_admin()`; sin ella ningún admin autenticado puede escribir: 42P17). En el futuro, toda migración nueva seguirá el mismo orden. Ver también `supabase/README.md`.

### Vía A — SQL Editor del dashboard

1. Abrir el proyecto de producción → **SQL Editor**.
2. Pegar el contenido completo de `001_init.sql` y ejecutar.
3. Pegar el contenido completo de `002_rls.sql` y ejecutar.
4. Pegar `003_catalog_fields.sql`, `004_vehicle_images.sql`, `005_vehicle_photos_storage.sql`, `006_vehicle_form_fields.sql`, `007_remove_transmission_fuel.sql`, `008_vehicle_year_floor.sql`, `009_two_branches.sql`, `010_stock_business_rules.sql` y `011_is_admin_rls_fix.sql` y ejecutar.
5. Verificar en **Table Editor** que existan `branches` y `vehicles` con `slug`, `category`, `version` e `image_url`, en **Authentication → Policies** que las políticas estén activas, y en **Storage** que el bucket `vehicle-photos` esté creado y sea público.

### Vía B — Supabase CLI

```bash
supabase login
supabase link --project-ref <ref-del-proyecto>
supabase db push          # aplica las migraciones pendientes
# alternativa local:
supabase migration up
```

La CLI requiere que los archivos sigan la convención de nombres versionados; si el repo usa nombres simples (`001_init.sql`), enlazar primero el proyecto y verificar con `supabase migration list`.

### Seed en producción

**El seed (`supabase/seed/001_seed.sql`) NO se corre en producción.** Contiene 2 sucursales y 30 vehículos de demostración con precios ficticios que contaminarían el stock real y el sitio público. Los datos iniciales de producción se cargan por importación acordada con el cliente (Fase 7 de la [roadmap.md](roadmap.md)). En desarrollo, en cambio, el seed es idempotente (UUID fijos + `ON CONFLICT DO NOTHING`) y puede re-ejecutarse sin pisar cambios hechos desde la UI.

## 5. Auth en producción

En el proyecto Supabase de producción:

1. **Authentication → URL Configuration**:
   - *Site URL*: la URL de producción del panel (p. ej. `https://admin.tu-dominio.com` o, mientras tanto, `https://tu-proyecto.vercel.app`).
   - *Redirect URLs*: agregar todas las URL válidas del panel (producción, previews si se usan para validar login y `http://localhost:4320` en el proyecto dev).
2. **Authentication → Providers → Email**: mantener habilitado el proveedor Email y **desactivar los registros públicos** ("Allow new users to sign up" en off). La única cuenta se crea a mano en **Authentication → Users** con email `admin@eskina.local`; en el panel se ingresa solo `admin`. La contraseña temporal `123456` debe reemplazarse por una robusta antes de publicar.
3. Verificar que el email de confirmación no quede pendiente: al crear el usuario a mano, marcarlo como confirmado (opción *Auto Confirm User* o enviar invitación). En un proyecto de prueba se puede replicar la cuenta del entorno dev con `supabase/seed/002_admin_user.sql`, que crea `admin@eskina.local` con la contraseña temporal `123456` (idempotente; **no ejecutar en producción**).
4. Activar **Leaked Password Protection** en **Authentication → Providers → Email** antes de publicar: el Security Advisor avisa si está desactivada. En el proyecto de prueba se dejó desactivada porque la cuenta usa la contraseña temporal de la demo.

## 6. Smoke tests post-deploy

Ejecutar en orden después de cada deploy de producción:

1. Abrir la URL del panel: debe cargar la pantalla de login sin errores ni pantalla en blanco (si aparece el mensaje de variables de entorno faltantes, revisar la sección 3).
2. Iniciar sesión con la cuenta de administrador: debe redirigir a la grilla de vehículos.
3. Verificar el selector "Ubicación física" del panel de filtros: debe listar las ubicaciones activas cargadas (en el entorno dev, las 5 de la migración 010) más la opción "Todas".
4. Editar una celda (p. ej. el precio de una ficha), salir de la celda y esperar el toast de guardado; recargar la página con F5 y comprobar que el cambio persiste.
5. Comprobar que el usuario anónimo no puede escribir: sin sesión (pestaña de incógnito), ejecutar contra la API REST con la clave pública un `PATCH`/`POST` a `vehicles`; debe fallar con error 42501 (por falta de `GRANT` y, si se otorgara, por la política RLS). Verificar además que un `GET` anónimo solo devuelve filas con `status = 'available'`.
6. Revisar la consola del navegador (DevTools → Console): no debe haber errores de red, de CORS ni de autenticación.
7. Revisar los logs de Supabase (**Logs → API / Auth** en el dashboard): las consultas del deploy de prueba deben responder 2xx y no debe haber picos de 401/403 inesperados.

## 7. Rollback

### Frontend (Vercel)

1. Ir al proyecto de Vercel → pestaña **Deployments**.
2. Localizar el último deploy correcto, abrir el menú (⋯) y elegir **Promote to Production** (o **Redeploy** sobre ese commit).
3. Verificar con los smoke tests 1–4 de la sección 6.

Los deploys de Vercel son inmutables: promover un build anterior no recompila ni toca la base.

### Base de datos (migraciones)

Si una migración rompe producción:

1. **Detener el uso del panel** (avisar al cliente; si el fallo es de RLS que bloquea escritura, el panel ya mostrará toasts de error y no corrompe datos).
2. Identificar el objeto problemático en los logs de Postgres (**Logs → Database**) y en el error que traduce el panel (`describeSupabaseError` da pistas: 42501 políticas, 23503 claves foráneas, 23514 restricciones CHECK).
3. Corregir hacia adelante con una migración nueva (preferido): por ejemplo `DROP POLICY` + `CREATE POLICY` corregida, o `ALTER TABLE` que ajuste la restricción. Las migraciones del repo son idempotentes (`drop policy if exists`), así que re-aplicar la versión corregida es seguro.
4. Si la migración dejó la base inutilizable, restaurar el backup: **Database → Backups** en el dashboard (los planes pagos incluyen restauración a punto en el tiempo; el plan gratuito exige recurrir a la última descarga manual, motivo por el que la Fase 7 define una política de backups verificada).
5. Nunca "arreglar" producción editando datos a mano sin registrar el cambio; documentar el incidente y su resolución junto a la migración correctiva.

## 8. Dominio personalizado (Fase 7)

Cuando el cliente disponga del dominio definitivo (p. ej. `tudominio.com`):

1. En Vercel → **Settings → Domains**: agregar `admin.tu-dominio.com` al proyecto del panel y el dominio principal al proyecto del sitio público; seguir las instrucciones para crear los registros DNS (`A` / `CNAME`) en el proveedor del dominio.
2. En Supabase → **Authentication → URL Configuration**: actualizar la *Site URL* y agregar el nuevo dominio a las *Redirect URLs*; retirar las URL `*.vercel.app` de producción si dejan de usarse.
3. Verificar el certificado TLS emitido por Vercel y repetir los smoke tests de la sección 6 sobre el dominio definitivo.

## 9. Solución de problemas frecuentes

| Síntoma | Causa probable | Acción |
| --- | --- | --- |
| Pantalla con el mensaje "Faltan variables de entorno" | Variables `VITE_*` ausentes en el entorno de Vercel correspondiente | Cargarlas en **Settings → Environment Variables** y redeployar (los cambios de variables no se aplican a builds anteriores) |
| Login redirige a `localhost` o falla tras el deploy | *Site URL* / *Redirect URLs* desactualizadas en Supabase | Corregir en **Authentication → URL Configuration** (sección 5) |
| Toast "La base rechazó la operación (política de seguridad RLS)" al editar | Sesión expirada o políticas RLS no aplicadas | Volver a iniciar sesión; si persiste, verificar que `002_rls.sql` se aplicó (smoke test 5) |
| Toast "El valor no cumple las reglas de la base" | Restricciones `CHECK` de año/km/precio (`001_init.sql`) | Corregir el dato; no relajar las restricciones sin migración registrada |
| Build de Vercel falla en `tsc --noEmit` | Error de tipos introducido en el último push | Corregir localmente con `npm run typecheck` y volver a subir; no deshabilitar el chequeo de tipos en el build |
| La grilla carga vacía en producción | Seed no aplicado (correcto en prod) o claves apuntando al proyecto equivocado | Confirmar qué proyecto consumen las variables del entorno (sección 2) |

---

*Documentación de la demo Fase 0. Los procedimientos definitivos (dominios, backups, monitoreo y manual de operación) corresponden a la Fase 7 de la [roadmap.md](roadmap.md).*
