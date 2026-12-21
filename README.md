# Eskina — repositorio del sitio y el panel de stock

Este repositorio contiene **dos aplicaciones independientes** y la documentación compartida:

| Carpeta | Qué es | Stack | Puerto dev |
| --- | --- | --- | --- |
| [`apps/web/`](apps/web/README.md) | Sitio público de Concesionaria Eskina | Vite + JavaScript vanilla, sin framework | 4310 |
| [`apps/admin/`](docs/README.md) | Panel de administración de stock (demo local o Supabase real) | React 19 + Vite 7 + TypeScript + AG Grid | 4320 |
| [`supabase/`](supabase/README.md) | Esquema SQL, migraciones, RLS y seed | PostgreSQL / Supabase | — |
| [`docs/`](docs/README.md) | Documentación técnica del panel y del backend | Markdown | — |
| `odd/` | Especificación viva e histórica del sitio | Markdown | — |

La raíz **no compila código**: solo orquesta comandos. No hay workspaces de npm; cada app tiene su
propio `package.json` y su propio `npm install`.

## Estructura en GitHub

```text
Pagina-Concesionaria/
├── README.md              ← este archivo: índice general
├── AGENTS.md              ← reglas de proyecto (web, panel y separación)
├── package.json           ← orquestador de scripts; sin dependencias
├── apps/
│   ├── web/               ← sitio público (antes en la raíz)
│   │   ├── index.html
│   │   ├── src/           ← css, js y tests unitarios
│   │   ├── public/        ← imágenes WebP, fuentes y data/vehicles-fallback.json
│   │   ├── assets-src/    ← fuentes de imagen (no se sirven)
│   │   ├── scripts/       ← optimize-images.py, fetch-stock-cars.mjs
│   │   ├── tests/e2e/     ← Playwright
│   │   ├── package.json
│   │   └── README.md      ← guía completa del sitio
│   └── admin/             ← panel (antes admin-app/)
│       ├── src/
│       ├── package.json
│       └── .env.example
├── supabase/
│   ├── migrations/        ← 001_init.sql … 011_is_admin_rls_fix.sql
│   ├── seed/              ← 001_seed.sql, 002_admin_user.sql
│   └── local/             ← soporte Podman para validar SQL
└── docs/                  ← README, arquitectura, base de datos, roadmap, etc.
```

## Arranque rápido

Requisitos: Node.js 20+ y npm 10+. La primera vez, instalar dependencias **en cada app**:

```bash
cd apps/web && npm ci
cd ../admin && npm install
```

Desde la raíz:

```bash
npm run dev:web        # sitio en http://localhost:4310
npm run dev:admin      # panel en http://localhost:4320
```

El panel arranca en **demo local** sin Supabase: usa `admin` / `123456` y guarda los cambios en
`localStorage` del navegador. Para conectarlo a Supabase, completar `apps/admin/.env` a partir de
`.env.example`. La clave `service_role` nunca se versiona ni se incluye en el bundle.

La web pública lee el stock desde Supabase cuando existe `apps/web/.env`; sin esas credenciales
usa el respaldo local (ver más abajo). Para conectarla, seguí
[Conectar la web pública a Supabase](#conectar-la-web-pública-a-supabase).

## Conectar la web pública a Supabase

La web lee el stock publicado (`status = 'available'`) por PostgREST con la clave
pública y **no** usa `@supabase/supabase-js`. Pasos:

1. Crear un proyecto en [supabase.com](https://supabase.com) (el plan Free alcanza
   para la demo).
2. En **SQL Editor**, aplicar en orden las migraciones de `supabase/migrations/`:
   `001_init.sql`, `002_rls.sql`, `003_catalog_fields.sql`,
   `004_vehicle_images.sql`, `005_vehicle_photos_storage.sql`,
   `006_vehicle_form_fields.sql`, `007_remove_transmission_fuel.sql`,
   `008_vehicle_year_floor.sql`, `009_two_branches.sql`,
   `010_stock_business_rules.sql` y `011_is_admin_rls_fix.sql`. El orden
   importa: las políticas y las columnas nuevas dependen de las tablas.
3. (Solo desarrollo) Ejecutar `supabase/seed/001_seed.sql` para las 2 sucursales y
   el stock de ejemplo, y `supabase/seed/002_admin_user.sql` para la cuenta
   `admin@eskina.local` / `123456`.
4. Copiar `apps/web/.env.example` a `apps/web/.env` y completar:

   ```env
   VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
   VITE_SUPABASE_ANON_KEY=sb_publishable_...
   ```

   Usar **siempre** la clave pública (`anon` / `publishable`). La `service_role`
   bypasea RLS y **nunca** va al frontend ni al repositorio.
5. Reiniciar `npm run dev:web`: Vite congela las variables al arrancar y en cada
   `build`, así que un cambio de `.env` no se toma en caliente.
6. Verificar la lectura:

   ```bash
   npm --prefix apps/web run check:supabase
   ```

   Debe listar el stock publicado con foto y categoría.
7. Para el panel, repetir las dos variables en `apps/admin/.env` (mismo proyecto)
   e iniciar sesión con la cuenta de Supabase.

La RLS limita la lectura pública a `status = 'available'` y a sucursales activas;
la clave `anon` es pública por diseño y el filtrado ocurre en la base.

**El precio es interno.** La migración `006` revoca el `SELECT` de
`vehicles.price` a `anon` y lo otorga por columnas: la web no recibe la cifra,
muestra "Consultar precio" y solo el panel autenticado la consulta y edita.

## Respaldo provisional ante fallas de Supabase

La branch `demo` incluye una base de respaldo muy simple:
`apps/web/public/data/vehicles-fallback.json`, con una foto del stock disponible.

- Se usa **solo** si Supabase no responde (sin `.env`, red caída o error de la
  API). Si Supabase contesta, el respaldo se ignora.
- Si tampoco existe el JSON, la página muestra un error; nunca inventa vehículos.
- El HTML queda con `data-stock-source="supabase"` o `"fallback"` para distinguir
  el origen.

Para regenerarlo con el stock actual (con las variables exportadas o usando los
valores de `apps/web/.env`):

```bash
curl "$VITE_SUPABASE_URL/rest/v1/vehicles?select=id,brand,model,version,year,mileage,category,slug,image_url,photos,status&status=eq.available&order=created_at.desc,id.asc" \
  -H "apikey: $VITE_SUPABASE_ANON_KEY" > apps/web/public/data/vehicles-fallback.json
```

## Comandos desde la raíz

| Comando | Qué hace |
| --- | --- |
| `npm run dev:web` / `npm run dev:admin` | Servidores de desarrollo |
| `npm run preview:web` / `npm run preview:admin` | Sirven los builds |
| `npm run build:web` / `npm run build:admin` | Builds de producción |
| `npm run lint:web` / `npm run lint:admin` | ESLint de cada app |
| `npm run test:web` / `npm run test:e2e:web` | Vitest y Playwright del sitio |
| `npm run typecheck:admin` | TypeScript estricto del panel |
| `npm run verify:web` | Lint + unitarios + build + e2e del sitio |
| `npm run verify:admin` | Typecheck + lint + tests + build del panel |
| `npm run verify` | Todo lo anterior |
| `npm run images` | Regenera WebP desde `apps/web/assets-src/` |

También se pueden ejecutar los scripts directamente dentro de cada carpeta `apps/*`.

## Documentación

- [Sitios y convenciones de la web pública](apps/web/README.md)
- [Panel: índice técnico, arquitectura y puesta en marcha](docs/README.md)
- [Supabase: esquema, RLS, storage de fotos y seeds](supabase/README.md)
- [Modelo de datos, migraciones y RLS](docs/database.md)
- [Roadmap: demo local → Fase 1 con Supabase](docs/roadmap.md)
- [Guion de demo](docs/demo-guide.md)
- [Preguntas abiertas con el cliente](docs/client-questions.md)
- [Especificación viva del sitio](odd/tasks/concesionaria-premium.md)

## Nota sobre la reorganización

Las carpetas `apps/web/` y `apps/admin/` se crearon moviendo el código existente con `git mv`, por lo
que GitHub conserva el historial de cada archivo como un *rename*. Las rutas relativas internas de
cada app (por ejemplo `/src/js/main.js` e `/img/...` en el HTML del sitio) no cambiaron: Vite sigue
teniendo como root la carpeta de la app.
