# Catálogo público alimentado por Supabase

Objetivo: la web pública lee el stock desde la misma base que edita el panel, sin
migrar a React y sin romper el catálogo estático mientras no haya credenciales.
Branch: `app-y-supabase`. Delivery: `ask-on-risk`. Runner: Vitest + Playwright.

## Specs

- **S1** — «el catalogo va a estar conectado a una base de supabase que sea manipulada
  desed desde la webapp de admin». El catálogo público lee de la misma base que edita
  el panel; el panel es el único que escribe.
- **S2** — «No te preocupes por lo que haya en el catalogo, eso se cargara
  posteriormente». El contenido (fotos, créditos, fichas) no es parte de esta tarea:
  el adapter debe tolerar vehículo sin foto y sin categoría sin romper el layout.
- **S3** — Sin credenciales el sitio funciona exactamente como hoy: catálogo estático,
  cero regresión. Asunción: es el modo en que corre la demo actual.
- **S4** — La lectura pública usa solo la clave `anon`; la protección son las políticas
  RLS de `002_rls.sql` (`status = 'available'`, sucursales activas).
- **S5** — El catálogo no agrega `@supabase/supabase-js`: la lectura es `fetch` contra
  PostgREST.

## Tasks

- **T1** Migración `003_catalog_fields.sql`: `slug`, `category`, `version`, `price`
  nullable. Specs: S1. **Hecho** — pendiente aplicar en Supabase (tu compañero).
- **T2** Adapter `apps/web/src/js/data/vehicles.js` + arranque en `main.js`. Specs: S1, S3, S5.
  **Hecho**.
- **T3** Guardas de render para vehículo sin foto/categoría/badge. Specs: S2. **Hecho**
  (`catalog.js`, `vehicle-page.js`).
- **T4** Tests del adapter y del mapeo. Specs: S1-S3. **Hecho** — 15 tests nuevos,
  48 en total en la web.
- **T5** Campos nuevos en el panel (Zod, columnas). Specs: S1. **Hecho**. Sin cambios en
  `seed.json`: no se inventan datos, el contenido se carga después (L3).
- **T6** Infra de tests del panel: `vitest` + `npm run test`. **Hecho** — cubre precio
  nullable, slug, categoría y `applyFilters`.
- **T7** Cobertura faltante. **Hecho** — web: `filterVehicles`, `collectCategories`,
  `imageSet` y `formatPrice`. Panel: `localClient` (login, sesión, alta, edición, baja y
  validaciones) y definición de columnas.
- **T8** Documentación de cara al cliente. **Hecho** — `demo-guide.md`,
  `client-questions.md` y el riesgo R1 de `developer-notes.md` ya no afirman que el
  catálogo público sea estático por falta de desarrollo.

## Log

- **L1** «El tema de la conexion se lo dejo a mi compañero de trabajo, ataquemos ambas.»
- **L2** «El catalogo va a estar conectado a una base de supabase que sea manipulada
  desed desde la webapp de admin».
- **L3** «No te preocupes por lo que haya en el catalogo, eso se cargara posteriormente.»
- **L4** Relevamiento: `main.js:141` ya expone `getVehicles` como único punto de
  inyección; `initCatalog` lo acepta (`catalog.js:422`). Conectar la base no requiere
  tocar catálogo, ficha, router ni CSS.
- **L5** Huecos del esquema detectados: `category`, `slug`, `version` ausentes y `price`
  `NOT NULL` (el catálogo usa `price: null` para "consultar"). De ahí T1.
- **L6** Faltan 13 de 22 fotos en `public/img/ig/stock`. Fuera de alcance por L3;
  el adapter cae al arte SVG cuando no hay imagen.
- **L7** Decisión: no migrar la web pública a React. El punto de integración ya existe
  y la migración no agrega funcionalidad. Ver `main.js:141`.
- **L8** Verificación del 2026-11-21: web 48/48 unitarios, `lint` y `build` limpios,
  168/168 e2e (Playwright). Panel: `typecheck`, `lint`, 18/18 tests y `build` en verde.
- **L9** El typecheck del panel destapó una consecuencia real de `price` nullable:
  `applyFilters` comparaba `null < min`. Ahora una unidad "a consultar" queda fuera
  cuando hay rango de precio, en vez de contarse como cero.
- **L10** `subagent` está denegado por permisos en este runtime: la delegación a otro
  modelo no está disponible aunque se pida explícitamente.
- **L11** Escribir el test de `formatPrice` destapó un defecto real: `Intl` formatea
  `null` como cero. Con `price` nullable, la grilla del panel mostraba **$ 0** en una
  unidad "a consultar". Se agregó la guarda en la web y en el panel.
- **L12** Verificación del 2026-11-21 (segunda pasada): web 62/62 unitarios y 168/168
  e2e; panel 43/43 tests, `typecheck`, `lint` y `build` limpios.
