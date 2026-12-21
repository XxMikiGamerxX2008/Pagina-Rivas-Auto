# AGENTS.md — CONCESIONARIA ESKINA

Reglas de proyecto para cualquier agente que trabaje en este repositorio.

## Producto

Dos aplicaciones independientes bajo `apps/`:

- **Web pública** (`apps/web/`): sitio de Eskina, concesionaria de autos en
  Gualeguaychú. Español (`lang="es"`), tono formal. El catálogo lee el stock
  publicado desde Supabase (`status = 'available'`); si la base no responde usa
  el respaldo local y, si tampoco está, muestra skeletons y error. El contacto es
  un enlace a WhatsApp.
- **Panel de administración** (`apps/admin/`): alta, edición y filtrado de
  stock, incluida la foto por URL (`image_url`). Es el único escritor de la
  base. Sin Supabase arranca en demo local. No forma parte del build de la
  web pública.

La raíz del repositorio **no compila código**: contiene este archivo, el `README.md`
general, los scripts orquestadores y las carpetas `supabase/`, `docs/` y `odd/`.

## Arquitectura de `apps/web`

Todas las rutas son relativas a `apps/web/`:

- `index.html` — markup semántico único. Nada de lógica inline.
- `src/css/variables.css` — tokens, `@font-face` autoalojadas y los dos ejes del tema: `[data-accent]` (blue/red/gold) y `[data-mode]` (dark/light). Los hex son contrato.
- `src/css/components.css` — piezas: botones, chips, cards, promo, modal, formularios, theme dock.
- `src/css/layout.css` — reset, contenedores, navegación (barra fija), secciones, footer, responsive y `@media` de ajuste.
- `src/css/intro.css` — escenario de bienvenida: es la primera sección de la página (no un overlay), con el fundido hacia la foto del salón.
- `src/js/theme-switcher.js` — acento + modo, persistidos en `ms-accent` / `ms-mode`.
- `src/js/router.js` — hash router: `#/`, `#/vehiculo/:id`, `#/nosotros` (fallback histórico), `#/legal/:slug`. El menú trata Nosotros como sección de la home (`#nosotros`).
- `src/js/catalog.js` — `filterCatalog` (puro), `imageSet`, render de cards con foto, skeleton, promo y chips. La lista llega solo de `data/vehicles.js`.
- `src/js/categories.js` — `collectCategories`, compartido por catálogo y menú.
- `src/js/vehicle-page.js` — ficha técnica con galería y CTA de WhatsApp.
- `src/js/contact-dialog.js` — diálogo centrado que pide nombre y vehículo antes de abrir WhatsApp.
- `src/js/whatsapp.js` — número, `consultMessage`, `buildWhatsAppLink`, `vehicleMessage`.
- `src/js/intro.js` — destello del logo y entrada de la bienvenida (botones de sección, logo y leyenda); sin botón de entrada y sin bloquear el scroll.
- `src/js/tilt.js` — tilt 3D con pointer events; respeta reduced-motion.
- `src/js/maps.js` — mapa OpenStreetMap con Leaflet (importado en diferido), atribución obligatoria y fallback estático si las tiles no llegan.
- `src/js/main.js` — único punto de entrada; inicializa todo y carga el mapa en diferido.

## Recursos de `apps/web`

- `assets-src/` — fuentes de imagen (JPG/PNG de alta calidad). **No se sirven**: `scripts/optimize-images.py` las convierte a WebP en `public/img/`.
- `public/img/` — fotos servidas por el sitio, todas en WebP (guarda
  `assert_webp_only` en `scripts/optimize-images.py`; únicas excepciones:
  `favicon.svg` vectorial y `og-eskina.jpg` para la previsualización social).
  Las fotos del catálogo viven en `public/img/ig/stock/*.webp` en dos anchos:
  `-600.webp` (cards) y `-1200.webp` (ficha).
- `public/img/silueta-auto.webp` — silueta de respaldo cuando una foto no carga; se pinta con una máscara CSS del color del tema.
- `public/img/ig/eskina-logo-pro@2x.webp` — logo usado como máscara CSS con `--logo-metal`.
- `public/fonts/` — subset latino de Roboto (archivo variable 100–900), precargado en `<head>`.
- `public/favicon.svg` — ícono de pestaña, publicado por `scripts/optimize-images.py` desde `assets-src/icono-eskina-super-pro.svg` (maestro vectorial trazado). Sin fondo: solo se pinta la marca, y el `fill` sigue `prefers-color-scheme` para leerse en barras claras y oscuras.
- `public/img/ig/stock/credits.json` — atribución obligatoria; se enlaza desde el footer.

## Reglas duras de la web pública

1. **Nunca** insertar datos de usuario con `innerHTML`. Usar `textContent` o `document.createElement`.
2. Los temas se aplican con `data-accent` / `data-mode` en `<html>`; nunca duplicar hex en componentes (usar las custom properties).
3. Accesibilidad: `label` por campo, `aria-invalid` + `aria-describedby` en errores, foco visible, modales con `<dialog>` y foco devuelto al disparador, contraste AA.
4. Tests unitarios en `apps/web/src/tests/`, sin dependencias de DOM externas.
5. La navegación principal es una **barra fija arriba** (`.top-nav` dentro de `#site-nav`) con los botones de sección (Catálogo, Nosotros, Contacto, Ubicación), siempre visible al scrollear. **Sin burger ni panel lateral**: el burger solo duplicaba esos botones y se retiró a pedido del cliente (2026-12). Las secciones usan `--nav-hover` al pasar el cursor.
6. Dos tonos por modo, sin excepciones: `--bg-primary` y `--bg-secondary`. `--surface-2` y `--surface-inset` apuntan a esos dos.
7. El float de WhatsApp se oculta mientras el logo grande de la bienvenida esté
   en pantalla (`data-at-intro`, `IntersectionObserver` sobre `.intro__hero-logo`):
   **nunca hay dos logos de Eskina a la vez** — sobre la bienvenida el logo
   grande es el único, y la barra fija no muestra la marca chica (los botones
   de sección van centrados como un solo grupo). Al scrollear más allá de la
   bienvenida, la marca chica **aparece deslizándose hacia la izquierda** de la
   barra (misma señal `data-at-intro`); no hay logo flotante que acompañe al
   scroll. En **todas** las pantallas, mientras `data-at-intro` está activo la
   marca queda oculta (el logo grande es el único) y aparece deslizándose al
   pasar la bienvenida. En el **footer** el float de WhatsApp **sigue visible**, porque es el momento
   en que el visitante decide escribir.
8. Tipografía: **Roboto** autoalojada en los tres roles (`--font-display`, `--font-body`, `--font-ui`). Los títulos de sección van en 700 y mayúsculas con tracking negativo; los nombres de vehículos van en sentence case con peso 700 (también en la ficha técnica). Escala con `clamp()`. La estética es de concesionaria: Roboto, blanco/negro/gris, un acento cálido, esquinas rectas y superficies planas.
9. El radio de las tarjetas sale de `--card-border-radius`.
10. Ninguna imagen nueva entra a `apps/web/public/` sin pasar por `apps/web/scripts/optimize-images.py`; el sitio no sirve PNG/JPG de más de 250 KB.
11. Las fotos locales del catálogo llevan `srcset` de 600w/1200w, `loading="lazy"`, `decoding="async"` y `width`/`height`; las fotos remotas usan su propia URL con `referrerPolicy="no-referrer"`.
12. Nunca animar con GSAP propiedades con `transition` CSS activa.
13. El mapa es **OpenStreetMap** (Leaflet, sin API key): la atribución "© OpenStreetMap" nunca se oculta. Leaflet y su CSS se importan en diferido cuando `#ubicacion` se acerca al viewport, y si fallan se muestra `#map-fallback`. "CÓMO LLEGAR" siempre abre Google Maps con `destination` ya cargado.
14. La promo del catálogo es una celda más de `#catalog-grid`: mismo ancho y alto que una tarjeta de auto (`min-height: 100%`), con el texto centrado y el CTA anclado abajo. En ≤600 px mide exactamente lo mismo que una ficha (verificado por test), con tipografía compacta propia.
15. En móvil el catálogo da **dos fichas por fila** (≤600 px) y las categorías van en una fila `flex` arriba de la grilla (chips de 44 px, `min-width: 92px`). Nada de rail lateral: la grilla usa todo el ancho. El CTA de cada ficha mantiene 44 px de alto. Los `@media` de componentes que viven en `layout.css` deben estar en `layout.css`: por orden de cascada, `components.css` no puede pisar sus bases.
16. Los skeletons de `#catalog-grid` son marcado estático: mantienen la altura en el primer pintado y el render los reemplaza.
17. El theme dock es fijo abajo (`--dock-h`); el footer reserva ese alto con `padding-bottom`.
18. En móvil la barra fija compacta los botones de sección en una fila (padding y tracking reducidos) y la bienvenida apila el logo y la leyenda, todo dentro del viewport y sin superposiciones. La bienvenida no muestra autos: el salón arranca inmediatamente debajo.
19. La bienvenida **nunca** atrapa la página: es una sección en flujo de alto acotado (`min(38svh, 340px)`) debajo de la barra fija, sin scroll bloqueado y sin CTA; la foto del salón ya se ve en la primera pantalla. Con `prefers-reduced-motion` o `?intro=0` el script inline del `<head>` agrega `no-intro` antes del primer pintado, así no hay salto de layout.
20. El paso del escenario plano a la foto del salón es un degradado (`.showroom::after` desde `--bg-primary`): nunca un borde recto.
21. Toda foto de vehículo **servida desde `apps/web/public/`** necesita su entrada en `credits.json`. Nunca borrar la atribución. Las fotos subidas desde el panel van al bucket `vehicle-photos` de Supabase Storage (fotos propias de la concesionaria, sin `credits.json`) y se convierten a **WebP** en el navegador antes de subirlas (máx. 1600 px, calidad 0.82).
22. El conmutador claro/oscuro es un botón chico a la **derecha de la barra fija** (`.nav-mode`, solo ícono, etiqueta en `aria-label`). El modo por defecto **sigue al sistema** (`prefers-color-scheme`, aplicado inline antes del primer pintado); la elección manual se guarda en `ms-mode` y gana sobre el sistema. El dock inferior es solo para las paletas de acento, como swatches circulares sin texto.
23. Todo CTA de WhatsApp pasa por `contact-dialog.js`: el mensaje abre con `Nombre:` y `Vehículo de interés:`.
24. El destello del logo (`logo-shine-loop`) es compartido: `.intro__hero-logo::after` y `.footer-logo::after` usan la misma animación de 15 s con barrido de ~1,2 s y `animation-delay: 0.55s`, para que ambos queden en fase. Con `prefers-reduced-motion` no corre.
25. Sección "Hablemos": el panel de contacto va directo, sin párrafo introductorio suelto fuera del marco.

## Proyectos del repositorio

- `apps/web/` — sitio público (Vite + JS vanilla). Puerto dev **4310**, preview **4311**. Tiene su propio `package.json`, ESLint, Vitest y Playwright.
- `apps/admin/` — panel de stock (React 19 + Vite 7 + TS estricto + AG Grid Community + Zustand + Zod). Puerto dev **4320**. Lint, typecheck y build propios; su ESLint no interactúa con el de la web.
- `supabase/` — esquema SQL versionado: `migrations/001_init.sql`, `migrations/002_rls.sql`, `migrations/003_catalog_fields.sql`, `migrations/004_vehicle_images.sql`, `migrations/005_vehicle_photos_storage.sql`, `migrations/006_vehicle_form_fields.sql`, `migrations/007_remove_transmission_fuel.sql`, `migrations/008_vehicle_year_floor.sql`, `migrations/009_two_branches.sql`, `migrations/010_stock_business_rules.sql`, `migrations/011_is_admin_rls_fix.sql`, `seed/001_seed.sql` y el soporte local con Podman en `local/`.
- `docs/` — documentación del panel: `README.md`, `architecture.md`, `database.md`, `roadmap.md`, `deployment.md`, `client-questions.md`, `demo-guide.md`, `developer-notes.md`.
- `odd/` — especificación viva e histórica del sitio. Las rutas anteriores a la reorganización se conservan como registro.

Reglas propias de esta separación:

1. `apps/web` y `apps/admin` son independientes: un cambio en uno **no** modifica el otro.
2. Son proyectos npm separados, **sin workspaces**: `npm install` corre dentro de cada app. La raíz solo orquesta scripts y no tiene dependencias.
3. La clave `anon` de Supabase puede vivir en `apps/admin/.env`; la `service_role` **nunca** entra al repo ni al bundle.
4. Toda regla de negocio nueva se expresa primero en la base (restricción o política RLS) y después en Zod (`apps/admin/src/schemas/`). Las marcas permitidas, por ejemplo, viven en el check `vehicles_brand_allowed` (migración `006`) y en `BRAND_VALUES`. Los modelos sugeridos, en cambio, viven solo en `MODELS_BY_BRAND` (sin check en base): son una ayuda de UI, no una restricción.
5. La web se alimenta del stock publicado en Supabase (`apps/web/.env` con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`). Si Supabase no responde, usa el respaldo local `apps/web/public/data/vehicles-fallback.json`; si tampoco está, conserva los skeletons y muestra un error. La lectura va por PostgREST con la clave `anon` (la RLS limita a `status = 'available'`) y **nunca** agrega `@supabase/supabase-js`. **El precio es interno**: `anon` no tiene `SELECT` sobre `vehicles.price`; la web nunca lo muestra y solo el panel autenticado lo consulta. El panel solo permite editar los estados `available` y `reserved`; `sold` e `in_service` son histórico. Transmisión y combustible ya no existen (migración `007`).
6. El panel arranca en modo demo local sin Supabase: `apps/admin/src/demo/` guarda datos en `localStorage`. Al completar `.env` se usa Supabase real.

## Comandos

Primera vez, una por app:

```bash
cd apps/web && npm install
cd apps/admin && npm install
```

Desde la raíz (orquestador; no hace falta `npm install` acá):

```bash
npm run dev:web        # web en http://localhost:4310
npm run dev:admin      # panel en http://localhost:4320
npm run build:web      # apps/web/dist/
npm run build:admin    # apps/admin/dist/
npm run test:web       # Vitest
npm run test:admin     # Vitest del panel
npm run test:e2e:web   # Playwright (requiere build previo)
npm run verify:web     # lint + unitarios + build + e2e de la web
npm run verify:admin   # typecheck + lint + tests + build del panel
npm run verify         # ambos
npm run images         # regenera los WebP desde apps/web/assets-src/
```

También se pueden ejecutar los scripts directamente dentro de cada app.

## Documentación

- `README.md` — índice del repositorio: estructura, arranque y enlaces.
- `apps/web/README.md` — presentación del sitio público: alcance, stack, convenciones y créditos.
- `docs/README.md` — índice técnico del panel y del backend.
- `odd/tasks/concesionaria-premium.md` — especificación viva: pedidos del cliente, requisitos y bitácora de verificación.
