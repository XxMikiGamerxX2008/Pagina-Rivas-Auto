# Concesionaria Premium — MOTORSERIES GLOBAL

Objetivo: sitio oficial de concesionaria premium de motocicletas, estética Zanella Global, 3 paletas conmutables, catálogo con fichas técnicas y turnos con `localStorage`.
Stack: Vite 6 + Vanilla JS ES6 modular + CSS3 Custom Properties. Tests: Vitest. E2E: Playwright (no ejecutado, sin navegadores instalados).
Runner: `npm test` (Vitest), `npm run build` (Vite), `npm run dev`.

## Specs

- **S1 — Alcance.** Sitio 100% responsivo con: navbar, hero con ficha resumida, catálogo filtrable con modal de ficha técnica, turnos con validación local, contacto/ubicación y footer con selector de temas. Sin backend.
- **S2 — Identidad.** Nombre de marca: `MOTORSERIES GLOBAL`. Tono formal, elegante, moderno. Nav: `MOTOS`, `SCOOTER`, `ON-OFF / UTILITY`, `TURNOS`, `UBICACIÓN Y CONTACTO`.
- **S3 — Hero.** Fondo oscuro con gradientes radiales/lineales, tipografía sans-serif formal en mayúsculas, tarjeta destacada con **`149 cm³` Cilindrada**, **`12.7 HP` Potencia**, **`5 Velocidades` Transmisión** y CTA `DESCUBRILA >>` + `SOLICITAR TEST DRIVE`.
- **S4 — Paletas.** Tres temas en `:root`/`[data-theme]`, valores exactos del pedido: `blue-dark` (`--bg-primary: #0A0E17`, `--accent-primary: #0052FF`, `--accent-gradient: linear-gradient(90deg, #0052FF 0%, #00D4FF 100%)`, `--card-bg: rgba(18, 24, 38, 0.85)`), `red-dark` (`#0D0D0D`, `#E50914`, `linear-gradient(90deg, #B20710 0%, #FF2E3B 100%)`, `rgba(23, 23, 23, 0.85)`), `gold-dark` (`#080808`, `#D4AF37`, `linear-gradient(90deg, #AA7C11 0%, #F3E5AB 100%)`, `rgba(20, 20, 20, 0.90)`). Transiciones de `0.3s` en cambio de tema. Glassmorphism fino, gradientes metálicos.
- **S5 — Theme Switcher.** Dock persistente al final de la página con 3 botones (`Azul Corporativo`, `Rojo Deportivo`, `Dorado Elegance`), vista previa circular, cambio vía `data-theme` en `<html>`, persistencia en `localStorage` y restauración al cargar. Tema por defecto `blue-dark`.
- **S6 — Catálogo.** Filtros por categoría (Deportivas, Scooters, Custom, Trabajo/Utility) + "Todas". Tarjetas con imagen, precio estimado, specs rápidas y botón `Ver Ficha Técnica` que abre modal con Cilindrada, Potencia y Transmisión (y datos extra).
- **S7 — Turnos.** Formulario con Nombre Completo, DNI/Teléfono, Email, Modelo de Interés, Tipo de Servicio (`Mantenimiento 1.000 km`, `Reparación`, `Test Drive`), Fecha y Hora. Rechaza fechas pasadas, domingos y emails inválidos. Confirmación en pantalla con número de reserva único y persistencia en `localStorage`.
- **S8 — Contacto (datos inventados).** Dirección `Av. del Libertador 4580, Piso 1, C1426 CABA, Argentina`; teléfono `+54 11 5555-8899` + WhatsApp; emails `contacto.zanellaglobal.ar@gmail.com` y `ventas.concesionaria.premium@gmail.com`; horarios `Lunes a Viernes de 09:00 a 19:00 hs | Sábados de 09:00 a 13:00 hs`; mapa simulado estilizado.
- **S9 — Footer.** Enlaces legales, redes, derechos reservados + barra de personalización visual con los 3 botones.
- **S10 — QA.** Vitest unitarios para cambio de tema (atributo + `localStorage`) y motor de turnos (fecha pasada, email inválido, código único). Playwright para viewports 375/768/1440, contraste WCAG AA y navegación por teclado.
- **S11 — Seguridad.** Sanitización de entradas del formulario contra XSS; render por `textContent`/DOM API, nunca `innerHTML` con datos de usuario.
- **S12 — Entregables.** `AGENTS.md`, `package.json`, `index.html`, `vite.config.js`, `src/css/{variables,layout,components}.css`, `src/js/{main,catalog,appointments,theme-switcher}.js`, `src/tests/{theme,form}.test.js`, e instrucciones de ejecución.

## Specs v2 — rediseño plano + activos locales (2026-11-18)

- **S13 — Superficies planas.** "Reduce sustancialmente el uso de gradientes complejos. Utiliza superficies con colores sólidos, planos, sobrios y contrastados, limitando los gradientes a detalles mínimos de acento en hovers de botones o bordes sutiles." Se eliminan `--bg-gradient` y `--accent-gradient`; queda 1 único gradiente utilitario (grilla del mapa).
- **S14 — Tema 1 Azul Corporativo (default):** Fondo `#0A0E17`, tarjetas `#121826`, acento `#0052FF`, texto `#FFFFFF`, secundario `#94A3B8`, borde `#1E293B`.
- **S15 — Tema 2 Rojo Deportivo:** Fondo `#0D0D0D`, tarjetas `#171717`, acento `#E50914`, texto `#FFFFFF`, secundario `#A3A3A3`, borde `#262626`.
- **S16 — Tema 3 Dorado Luxury Executive:** Fondo `#080808`, tarjetas `#141414`, acento `#D4AF37`, texto `#F5F5F7`, secundario `#A1A1AA`, borde `#27272A`.
- **S17 — Activos locales.** Base: `/home/miqueas/Documentos/D&N Labs/Pagina de autos brrmbrrm/` (las imágenes están en el subdirectorio `Imagenes/`). Uso: `Screenshot_20261118_175430.png` como maqueta del Hero (readout 149 cm³ / 12.7 HP / 5 Velocidades + CTA `DESCUBRILA >>`); `Screenshot_20261118_175455.png` para Navbar y Footer corporativo (legal, derechos, aviso, insignias ISO/normativas); `pexels-pixabay-164634.jpg` como banner del Catálogo / Exhibition Showroom; `Screenshot_20261118_175258.png` como inspiración del isologotipo; `images.jpeg` como tarjeta promocional de la categoría deportiva; `Texturelabs_Metal_210L.jpg` como textura sutil en divisores.
- **S18 — Navbar.** Navegación: `MODELOS` (desplegable), `CATÁLOGO`, `TURNOS`, `UBICACIÓN`, `CONTACTO`.
- **S19 — Categorías.** Urbanas, Street, Scooter, On-Off, Custom.
- **S20 — Datos de contacto.** Dirección `Av. del Libertador 4580, Piso 1, C1426 CABA, Argentina`; teléfono `+54 11 5555-8899`; email `contacto.zanellaglobal.ar@gmail.com`; horarios `Lunes a Viernes de 09:00 a 19:00 hs | Sábados de 09:00 a 13:00 hs`.

## Specs v3 — logo, autos, admin y skills (2026-11-19)

- **S21 — Logo.** Usar `Screenshot_20261118_175258.png` (zorro de trazo continuo) como referencia de logo. Extraído con `-fuzz 12% -trim -transparent white` a `logo-fox.png` (negro) y `logo-fox-white.png` (blanco). Visible en header y footer.
- **S22 — Header blanco.** "haz que el header esté en blanco en todos los estilos": `--header-bg: #ffffff` fijo, fuera de los bloques de tema; texto `#0a0e17`.
- **S23 — Sin textura.** "quita la textura de arriba del footer": se elimina el strip con `Texturelabs_Metal_210L.jpg`.
- **S24 — Autos.** "añadir autos que tengan detalles e información": 4 vehículos tipo `auto` (Sedán, Hatchback, SUV, Pickup) con ficha completa (motor, 0-100, consumo, baúl/carga, garantía) y categorías propias.
- **S25 — Calendario.** "Cambia el calendario para que la mini pestaña sea más grande": input `type="date"` con `min-height: 56px` y `::-webkit-calendar-picker-indicator` de 30×30 px.
- **S26 — Modo administrador.** Botón "ENTRAR A MODO ADMINISTRADOR" en el footer que abre un diálogo con alta de vehículo (moto o auto): tipo, categoría dependiente del tipo, nombre, precio, cilindrada, potencia, transmisión, imagen (URL, ruta o archivo ≤ 220 KB) y ficha técnica por líneas «Clave: valor». Persiste en `localStorage` (`ms-vehiculos`), refresca el catálogo, permite eliminar y valida fuentes de imagen.
- **S27 — Imágenes por vehículo.** "Toma imágenes de motos y autos de ejemplos para cada vehículo": una foto por vehículo desde Wikimedia Commons, normalizadas a 1200×800, con `credits.json` y atribución visible en el footer.
- **S28 — Skills.** Instalar/registrar: `ui-ux-pro-max`, `impeccable`, `react-best-practices`, `react-doctor`. `frontend-design` y `web-design-guidelines` ya vienen con el runtime.

### Desvíos v3

- **D11.** El modo administrador **no tiene autenticación**: es una demo local sobre `localStorage`. Se avisa explícitamente en el diálogo. No debe publicarse así.
- **D12.** Las fotos son de Commons con licencia CC BY / CC BY-SA / CC0 y muestran marcas reales (Yamaha, Honda, VW, etc.) bajo nombres ficticios `MS`: sirven para maqueta, no para producción.
- **D13.** `react-best-practices` y `react-doctor` no aplican a este proyecto (vanilla JS): quedan instaladas para otros repos.
- **D14.** Las skills viven en `~/.config/opencode/skills/` (alcance global), no en el repo.

### Desvíos v2 (registrados)

- **D6.** La ruta indicada existe pero las imágenes viven en `.../Pagina de autos brrmbrrm/Imagenes/`; se usó ese subdirectorio.
- **D7.** Las capturas de Zanella (`175430`, `175455`) son **referencia de maqueta**, no assets: contienen marca y vehículos de terceros. Se replicó la disposición (rail vertical, readout de 3 columnas, CTA recto, footer de 3 columnas + insignias) sin incrustar la marca ajena.
- **D8.** `images.jpeg` venía con un damero de transparencia **grabado en el JPEG**; se convirtió a PNG con silueta blanca y alfa real (`-colorspace gray -threshold 45% -negate -transparent black`) para que se vea limpia sobre fondo oscuro.
- **D9.** `pexels-pixabay-164634.jpg` es una playa de concesionaria Mercedes-Benz con logos y patentes visibles: se usa con overlay oscuro según lo pedido, pero **no es apta para producción** tal cual.
- **D10.** S17 pide navbar `MOTOS, STORE, SERVICIOS, HISTORIA, CONTACTO` (de la captura) y S18 define la lista definitiva; se priorizó S18 y el desplegable cumple el "menú desplegable" de la captura.

### Desvíos justificados (registrados, no silenciosos)

- **D1.** El `package.json` pedido incluye `"lint": "eslint . --ext .js,.html"`, que **falla en ESLint 9** (la opción `--ext` se eliminó con flat config). Se usa `eslint .` + `eslint.config.js`.
- **D2.** DNI y Teléfono se separan en dos campos en lugar de uno combinado `DNI/Teléfono`: validación por campo y mejor UX.
- **D3.** Modelos del catálogo son inventados (marca propia `MOTORSERIES`), no se replican nombres comerciales de terceros.
- **D4.** Iconos en SVG inline en vez de importar `lucide` (dependencia listada como `devDependency`); evita peso de bundle y un API externo en runtime.
- **D5.** Tests de tema usan inyección de dependencias (root/storage falsos) para no agregar `jsdom` a las dependencias exactas pedidas.

## Tasks

- **T1** — Scaffold: `package.json`, `vite.config.js`, `AGENTS.md`, `eslint.config.js`, `.gitignore`. (S12, S1) · inline · ✅
- **T2** — Sistema visual: `variables.css` con las 3 paletas exactas + `layout.css` + `components.css`. (S3, S4, S9) · inline · ✅
- **T3** — `index.html` semántico completo. (S2, S3, S6, S7, S8, S9) · inline · ✅
- **T4** — `theme-switcher.js` + test unitario. (S5, S10) · inline · ✅ 9 tests
- **T5** — `appointments.js` (validación, sanitización, reservas) + test unitario. (S7, S10, S11) · inline · ✅ 25 tests
- **T6** — `catalog.js` (datos, filtros, modal) + `main.js` (wiring, nav, año). (S6, S11) · inline · ✅
- **T7** — E2E Playwright (3 viewports, teclado, contraste). (S10) · inline · ✅ 33 tests en 375/768/1440
- **T8** — Verificación: `npm test`, `npm run build`, servidor local + smoke HTTP. (S1, S10) · inline · ✅
- **T9** — v2: tokens y CSS planos (3 paletas exactas, sin gradientes decorativos), navbar con desplegable, hero estilo referencia, banner showroom, footer corporativo con insignias. (S13–S18, S20) · inline · ✅
- **T10** — v2: categorías nuevas + 11 modelos + tarjeta promocional deportiva con el asset local. (S19) · inline · ✅
- **T11** — v2: activos locales copiados a `public/img/` y optimizados (2.6 MB → 395 KB showroom; 3.4 MB → 346 KB textura). (S17) · inline · ✅
- **T12** — v2: ajuste de E2E (conteos, dropdown en mobile/tablet) y re-verificación completa. (S10) · inline · ✅ 36 E2E
- **T13** — v3: logo extraído + header blanco fijo + textura del footer eliminada + calendario agrandado. (S21–S23, S25) · inline · ✅
- **T14** — v3: 4 autos con ficha completa, fotos normalizadas por vehículo y créditos. (S24, S27) · inline · ✅
- **T15** — v3: modo administrador con alta/borrado, validación y persistencia. (S26) · inline · ✅
- **T16** — v3: skills `ui-ux-pro-max`, `impeccable`, `react-best-practices`, `react-doctor` + verificación (52 unit / 51 E2E). (S28) · inline · ✅

## Log

**L1 (original, verbatim):** "Ahora vamos a tomar otro camino diferente, olvidate de todo lo que estabamos hablando, ahora pasemos a esto: [prompt maestro SDD: concesionaria vehicular premium estilo Zanella, 4 subagentes, Vite 6, 3 paletas CSS exactas, catálogo con fichas técnicas, turnos con localStorage, theme switcher sticky al final, QA Vitest/Playwright + WCAG AA, entregables y estructura de archivos]".

**L2 — 2026-11-18.** Proyecto greenfield: no hay código previo que explorar; spec completo provisto por el usuario. Clasificado **large** (12 specs, 15 archivos, varias sesiones potenciales) → documento creado. Ruta: **inline** para todas las tareas: las unidades no son independientes (HTML/CSS/JS comparten contratos de clase y DOM), así que paralelizar escritores costaría más coordinación que escribir.

**L3 — 2026-11-18 · instalación.** npm 11 bloquea `install scripts` por defecto: `esbuild` y `better-sqlite3` requieren `npm rebuild <pkg>` explícito o Vite/Vitest no arrancan. Se agregó `jsdom`-free: los tests de tema usan root/storage inyectados (D5).

**L4 — 2026-11-18 · bug encontrado por E2E #1.** El mensaje de confirmación del turno no aparecía: `form.reset()` dispara el evento `reset` de forma sincrónica y el handler de reset limpiaba `#form-feedback`, borrando el éxito recién renderizado. Fix: el reset solo limpia errores de campo; el botón "Limpiar" es el único que limpia el feedback. Los 34 unitarios no lo detectaban porque no hay DOM.

**L5 — 2026-11-18 · bug visual encontrado por screenshot #2.** En mobile el `hero__stage` tenía `order: -1`, así que la tarjeta de specs aparecía antes que el `h1` y la marca quedaba bajo el fold. Fix: se eliminó el reorder; el copy va primero.

**L6 — 2026-11-18 · contraste.** El chequeo WCAG AA leía `--text-main`/`--bg-primary` como hex y no parseaba: se cambió a un elemento sonda con `getComputedStyle` para obtener `rgb()`. Los 3 temas pasan AA (≥ 4.5:1) sobre `--bg-primary`.

**L7 — 2026-11-18 · verificación final.** `npm test` 34/34, `npx playwright test` 33/33 (375/768/1440), `npm run build` OK (21 kB HTML + 21 kB CSS + 18.5 kB JS), `npx eslint .` sin errores. Servidor dev en `http://localhost:4310`.

**L8 — 2026-11-18 · pedido v2 (verbatim, extracto).** "Reduce sustancialmente el uso de gradientes complejos. Utiliza superficies con colores sólidos, planos, sobrios y contrastados"; "Basarte e integrar estéticamente al menos 5 imágenes de referencia disponibles localmente en la ruta absoluta del sistema: `/home/miqueas/Documentos/D&N Labs/Pagina de autos brrmbrrm/`"; navbar `MODELOS, CATÁLOGO, TURNOS, UBICACIÓN, CONTACTO`; filtros `Urbanas, Street, Scooter, On-Off, Custom`; "Theme Switcher (Parte inferior de la página)" con persistencia en `localStorage`.

**L9 — 2026-11-18 · implementación v2.** Se reescribieron las 3 hojas de estilo (superficies 100% sólidas; único gradiente restante: grilla del mapa) y el `index.html` completo: rail vertical de categorías, readout de 3 columnas con números grandes, CTA recto, banner de showroom con la foto local, footer de 3 columnas + insignias y strip metálico de 3 px. Se sumó `MS Viaggio 250` y se remapearon las categorías (11 modelos: Street 3, Urbanas 3, Scooter 1, On-Off 2, Custom 2).

**L10 — 2026-11-18 · bug #3 (damero).** `images.jpeg` es un JPEG con el tablero de transparencia **quemado en los píxeles**: se veía como un damero gris dentro de la tarjeta. Convertido a PNG con alfa real (`-colorspace gray -threshold 45% -negate -transparent black -trim`), 1.5 KB, silueta blanca limpia. Verificado por muestreo de píxeles: esquina `gray(0,0)` transparente, carrocería `255`.

**L11 — 2026-11-18 · bug #4 (test frágil).** El E2E del desplegable `MODELOS` fallaba en mobile/tablet porque el nav está colapsado: faltaba abrir el hamburguesa antes. Corregido detectando el proyecto de Playwright.

**L12 — 2026-11-18 · verificación v2.** `npm test` 34/34, `npx playwright test` **36/36** (375/768/1440), `npm run build` OK (23.2 kB HTML + 22.8 kB CSS + 21.8 kB JS), `npx eslint .` limpio. Contraste AA verificado en los 3 temas. Capturas revisadas one-by-one: hero, catálogo dorado, footer rojo, modal, mobile.

**L13 — 2026-11-19 · pedido v3 (verbatim, extracto).** "Usa esa imagen como referencia de logo para la pagina, quita la textura de arriba del footer, haz que el header esté en blanco en todos los estilos, además de añadir autos que tengan detalles e información. Cambia el calendario para que la mini pestaña sea más grande, además de añadir en el footer una opción de 'entrar a modo administrador' que cuando se presione te otorgue las opciones de agregar un nuevo vehiculo sea moto o auto. Toma imagenes de motos y autos de ejemplos para cada vehiculo. Además agrega estas skills: UI UX Pro Max, Impeccable, Reglas de UI y React (Frontend Design, Web Design Guidelines, React Best Practices y React Doctor)."

**L14 — 2026-11-19 · imágenes.** 15 fotos obtenidas por API de Wikimedia Commons (`generator=search`, filtro de licencia CC0/PD/CC BY/CC BY-SA, ancho ≥ 1000 px y encuadre horizontal ≥ 1.15). Primer intento con términos genéricos devolvió basura (un patrullero, una escena nocturna, un scooter de alquiler): se cambió a búsqueda por modelo real (Yamaha MT-07, Honda PCX, VW Golf, Jeep Wrangler…) y se normalizó todo a 1200×800 para que la grilla quede pareja.

**L15 — 2026-11-19 · verificación v3.** `npm test` **52/52** (nuevo `vehicles.test.js`: slug, parseo, validación, límites de imagen, persistencia, merge), `npx playwright test` **51/51** (17 casos × 3 viewports, incluye header blanco en los 3 temas, altura del calendario y flujo admin completo), `npm run build` OK (29.1 kB HTML + 24.3 kB CSS + 30.3 kB JS), `npx eslint .` limpio. Revisado por capturas: hero con foto real, catálogo con fotos, footer sin textura, modal admin, mobile.

## Specs v4 — Eskina, modo dual, subpáginas y 3D (2026-11-19)

- **S29 — Rebrand Eskina.** Portal de la concesionaria **Eskina** (Gualeguaychú, Entre Ríos), operación digital por **DIE ENE LABS**. Header con logo centrado verticalmente en el sector centro-izquierdo.
- **S30 — Header animado.** Franja de vehículos bajo el header que reacciona al scroll (estilo igoa.com.ar) vía una variable CSS `--scroll` actualizada en `requestAnimationFrame`; desactivada con `prefers-reduced-motion`.
- **S31 — Modo dual.** `[data-mode="dark|light"]` sobre `[data-accent]`: **3 acentos × 2 modos = 6 combinaciones**, persistidas en `ms-accent` y `ms-mode`, con contraste WCAG AA verificado en las 6.
- **S32 — Catálogo inmersivo.** Cards más grandes (`minmax(330px, 1fr)`, imagen 250 px) y tilt 3D sutil (`±7°`, `perspective(900px)`) solo en punteros finos.
- **S33 — Subpágina de vehículo.** `#/vehiculo/:id` con ficha completa y galería múltiple con miniaturas conmutables.
- **S34 — Formulario simplificado.** Se elimina por completo el sistema de turnos y el DNI. Quedan **Email**, **Modelo de interés** y **Mensaje**. Email institucional: `equipodnlabs@gmail.com`.
- **S35 — WhatsApp flotante.** Botón fijo abajo a la izquierda, `wa.me/5493446368052`.
- **S36 — Google Maps.** JS API con `VITE_GOOGLE_MAPS_KEY`, marcador en 25 de Mayo 1370 (-33.0095, -58.5175), estilos oscuros y fallback con deep link.
- **S37 — Footer.** Logo centrado, "Nosotros" como subpágina institucional (`#/nosotros`) y links legales a `#/legal/:slug` con la leyenda `Esta información está por ser escrita`.
- **S38 — PNG.** Fotografías convertidas a PNG (800×533, 256 colores) en `public/img/vehicles/png/`.

### Desvíos v4

- **D15.** El título `MOTORSERIES` desaparece del producto; el repositorio conserva el nombre de carpeta.
- **D16.** El WhatsApp flotante va en `bottom: calc(var(--dock-h) + 18px)` y no en `20px` porque el dock de temas ocupa el borde inferior: a 20 px quedaría tapado.
- **D17.** "PNG transparente" para la franja: los recortes automáticos con floodfill dejaron artefactos (borde del cielo, sombras). Se usa PNG con máscara CSS (`mask-image`), no transparencia real.
- **D18.** La galería usa la foto propia más hasta 3 del mismo rubro: no hay material fotográfico por unidad.

## Tasks v4

- **T17** — v4: rebrand, header blanco con logo centrado, franja animada, eliminación total de turnos. (S29–S30, S34) · inline · ✅
- **T18** — v4: modo dual 6 combinaciones + dock compacto en mobile. (S31) · inline · ✅
- **T19** — v4: router, subpágina de vehículo con galería, Nosotros y legales placeholder. (S33, S37) · inline · ✅
- **T20** — v4: tilt 3D, Google Maps con estilos oscuros, WhatsApp flotante, PNG. (S32, S35, S36, S38) · inline · ✅
- **T21** — v4: verificación (44 unit / 66 E2E) + skills instaladas. (S31, S38) · inline · ✅

## Log v4

**L16 — 2026-11-19 · pedido (verbatim, extracto).** "BUSCA LAS MEJORES SKILLS PARA LA PAGINA / Usa esa imagen como referencia de logo / quita la textura de arriba del footer / header blanco en todos los estilos / añadir autos / calendario más grande / modo administrador / imágenes de motos y autos / combina los modos". Decisiones del usuario: borrar turnos sin romper nada, key `AIzaSy…` de Maps, número `3446368052`, combinaciones de tema, imágenes a PNG.

**L17 — 2026-11-19 · skills.** Instaladas desde el ecosistema real (`npx skills add -g`): `nextlevelbuilder/ui-ux-pro-max-skill@ui-ux-pro-max` (460 K), `pbakaus/impeccable@impeccable` (419 K), `emilkowalski/skills@{improve-animations,review-animations}`, `addyosmani/web-quality-skills@{accessibility,seo}`, `wshobson/agents@responsive-design`. Las dos de React se descartaron por no aplicar a vanilla JS.

**L18 — 2026-11-19 · bug del router.** Los anclajes internos (`#catalogo`, `#contacto`) se interpretaban como rutas y caían en "no encontrado", rompiendo navegación y el botón "volver". `initRouter` ahora ignora hashes que no empiezan con `#/`.

**L19 — 2026-11-19 · verificación v4.** `npm test` **44/44** (theme reescrito, contact y router nuevos), `npx playwright test` **66/66** (22 casos × 3 viewports), `npx vite build` OK (25.9 kB HTML, 29.7 kB CSS, 32.8 kB JS), `npx eslint .` limpio. Maps validado con la key real: carga el mapa de Gualeguaychú con marcador.

## Specs v5 — Intro a pantalla completa estilo IGOA (2026-11-19)

- **S39 — Intro full-screen.** Overlay que ocupa toda la pantalla al cargar, con barra superior estilo `igoa.com.ar`: logo a la izquierda, navegación en mayúsculas y sociales a la derecha.
- **S40 — Duración.** ~3 s de carga con barra de progreso y contador 0→100 %, seguidos de una cortina de 0,7 s que revela el sitio.
- **S41 — Assets del cliente.** Autos **con fondo transparente** de `D&N Labs/Pagina de autos brrmbrrm/Imagenes/`: `auto_apng` (rojo), `auto_apng2` (blanco), `auto_apng3` (negro), copiados como `car-red.png`, `car-white.png`, `car-black.png`.
- **S42 — Animación.** GSAP 3.15 (autorizado por el usuario): stagger de entrada de barra/nav/wordmark/autos, progreso real con `onUpdate`, salida en cortina con `power4.inOut`.
- **S43 — No bloqueante.** `prefers-reduced-motion` saltea el intro, `?intro=0` también, y un failsafe de 6 s lo cierra aunque GSAP falle.

### Desvíos v5

- **D19.** Los PNG de D&N Labs son la **mascota de la marca**, no vehículos; los autos transparentes estaban en la subcarpeta de la concesionaria, como indicó el usuario.
- **D20.** El bundle JS sube de 32,8 kB a 105,7 kB (40,1 kB gzip) por GSAP. Se acepta porque el intro lo requiere; si molesta, se puede reemplazar por Web Animations API.
- **D21.** La barra del intro es oscura (estilo IGOA) aunque el header del sitio sigue blanco: son piezas distintas y así se respetan las dos consignas.

## Tasks v5

- **T22** — v5: skill `design-taste-frontend`, intro con GSAP, assets transparentes, tests del intro. (S39–S43) · inline · ✅

## Log v5

**L20 — 2026-11-19 · pedido (verbatim, extracto).** "busca un skill para mejorar mucho el diseño web, intentando replicar el diseño del header de la pagina de igoa con los pngs que tenes en la carpeta de dn labs, además, de que este header ocupe toda la pantalla y que dure unos 3 segundos para que cargue el resto de la pagina, que tenga una animación (usa cualquier dependencia, plugin, etc. yo te autorizo)". Corrección del usuario: "en la carpeta de dn hay una subcarpeta de la consecionaria, ahí hay imagenes de autos, usa las que no tienen el fondo".

**L21 — 2026-11-19 · skill.** Instalada `leonxlnx/taste-skill@design-taste-frontend` (799,8 K instalas, "anti-slop frontend").

**L22 — 2026-11-19 · verificación v5.** `npm test` 44/44, `npx playwright test` **72/72** (24 casos × 3 viewports; se agregó el test del intro con `reducedMotion: no-preference` y el skip con `?intro=0`), `npx eslint .` limpio, `npx vite build` OK. Verificado por capturas a 0,7 s / 1,9 s / 4,1 s y en mobile 390 px.

## Specs v6 — Intro por tema, sin barra, autos entrando (2026-11-19)

- **S44 — Sin barra de carga.** Se elimina `intro__footer` completo (label, track, progreso, contador) y su lógica.
- **S45 — Autos desde fuera.** El auto negro entra desde `xPercent: -165`, el blanco desde `+165` y el rojo desde abajo (`yPercent: 115`), con `power2.out` para que el recorrido se vea.
- **S46 — Duración 3 s.** Timeline única: entrada 0→1,6 s, hold, salida 2,3→3,0 s (cortina incluida).
- **S47 — Intro temado.** El overlay usa `--bg-primary`/`--bg-secondary`/`--text-main`; en claro se pinta claro. Un boot script inline aplica el tema guardado **antes del primer paint** para evitar el flash.
- **S48 — Tonos unificados.** Solo dos superficies por modo: `--surface-2` y `--surface-inset` ahora apuntan a `--bg-secondary` / `--bg-primary`; en claro quedan `#f4f6f8` y `#ffffff`, sin blancos intermedios.

### Desvíos v6

- **D22.** Excepción a la regla 1 de AGENTS: un `<script>` inline mínimo en `<head>` lee `ms-mode`/`ms-accent` antes del paint. Sin él, el intro arrancaría oscuro y saltaría a claro.
- **D23.** La sombra de los autos sigue siendo negra translúcida en ambos modos: es sombra, no superficie.

## Tasks v6

- **T23** — v6: quitar barra, autos desde fuera, 3 s, intro temado, paleta consolidada. (S44–S48) · inline · ✅
- **T24** — v6: tests nuevos (intro temado, sin barra) y verificación 78 E2E. · ✅

## Log v6

**L23 — 2026-11-19 · pedido (verbatim, extracto).** "elimina la barra de carga, haz que la animación de los autos haga parecer que se mueven desde fuera de la pantalla hasta el centro, que dure 3 segundos y se adapte al tema elegido, si por ejemplo la pagina está en modo claro la pantalla de inicio sea en blanco, además de usar los mismos tonos para todo, no usar distintos tonos de blanco para la pagina".

**L24 — 2026-11-19 · bug del intro.** Al borrar el bloque de progreso con regex, se comió el `</div>` de cierre de `#site-intro`: el overlay pasaba a contener header, main y footer (78 tests fallaron de golpe). Detectado comparando los hijos del nodo; corregido y re-verificado. Además el webServer de Playwright reutilizaba un `dist` viejo: hay que rebuildear antes de correr E2E.

**L25 — 2026-11-19 · verificación v6.** `npm test` 44/44, `npx playwright test` **78/78** (26 casos × 3 viewports, incluye "intro temado" y "sin barra de carga"), `npx eslint .` limpio, `npx vite build` OK. Capturas a 420 ms (autos entrando desde fuera), 900 ms (hold), modo claro con acento dorado.

## Fix v6.1 — Navegación desde subpáginas (2026-11-19)

- **S49 — Anclajes desde subpáginas.** Estando en `#/nosotros`, `#/legal/*` o `#/vehiculo/*`, los anclajes del header y del footer (`#catalogo`, `#contacto`, `#ubicacion`) deben volver a la home y desplazarse a la sección. Antes quedaban inertes porque apuntaban a contenedores ocultos, y la única salida era el logo.
- **S50 — MODELOS desde subpágina.** El desplegable también vuelve a la home, aplica el filtro y desplaza al catálogo.

### Implementación

`navState` guarda la ruta activa; `visitSection(id, before)` ejecuta el salto directo si ya estamos en la home, o deja una acción pendiente y navega a `#/`. El router corre la acción pendiente tras revelar la home. Un listener delegado intercepta los `a[href^="#"]` que no empiezan con `#/`.

### Log

**L26 — 2026-11-19 · dos bugs encadenados.** (1) Los anclajes desde subpáginas no hacían nada: ahora vuelven a la home y scrollean. (2) Al revisar, encontré que `initNav` **había desaparecido** de `main.js` en la reescritura v4: el botón hamburguesa y el desplegable MODELOS estaban muertos desde entonces y los tests no lo detectaban porque el caso "MODELOS" se ejecutaba solo en home. Restaurada con `CATEGORIES` importado y 4 tests nuevos que navegan desde subpáginas (header, dropdown, footer y CTA de detalle).

**L27 — 2026-11-19 · verificación.** `npm test` 44/44 · `npx playwright test` **90/90** (30 × 3) · `npx eslint .` limpio · build OK.

## Fix v6.2 — Tarjeta promocional sin imagen (2026-11-19)

- **S51 — Solo texto.** La tarjeta "Edición deportiva" que abre el catálogo deja de mostrar la silueta blanca del deportivo (`sport-card.png`). Queda el cuadro con borde de acento y el texto (Sport Series / Edición deportiva / copy), centrado verticalmente.
- Se elimina `public/img/sport-card.png` (sin referencias) y las reglas `.promo-card__image`.
- E2E: se agrega la aserción de que `.promo-card` no contiene imágenes y conserva el texto.

**L28 — 2026-11-19 · verificación.** `npm test` 44/44 · `npx playwright test` 90/90 · `npx eslint .` limpio · build OK. Captura del catálogo revisada.

## Specs v7 — Catálogo 100% autos reales (2026-11-19)

- **S52 — Sin motos.** Se eliminan los 11 modelos de moto del catálogo, del hero, del rail de categorías, del formulario de contacto y del alta de administración. `VEHICLE_TYPES` queda con un solo tipo (`auto`).
- **S53 — Autos reales.** 14 modelos con marca y modelo reales: Volkswagen Gol Trend y Amarok; Renault Sandero; Peugeot 208 y Partner; Toyota Etios y Hilux; Chevrolet Onix Plus; Fiat Cronos; Citroën C4 Cactus y Berlingo; Jeep Renegade; Honda HR-V; Ford Ranger.
- **S54 — Fichas reales.** Motor, potencia, transmisión, 0-100, consumo mixto, baúl o volumen de carga, capacidad y garantía.
- **S55 — Categorías de auto.** Hatchback, Sedán, SUV, Pickup, Utilitario (5 + "Todas").
- **S56 — Hero de auto.** Fiat Cronos con PNG transparente del cliente (`car-red.png`), readout `1.3 GSE / 99 HP / CVT`, rail con las familias de autos.
- **S57 — Imágenes.** 14 fotos descargadas de Wikimedia Commons por modelo real, filtradas por licencia y por título (se descartan interiores, rally, concept y vehículos de bomberos), normalizadas a 1200×800 y exportadas a PNG 800 px para el sitio.

### Desvíos v7

- **D24.** El buscador de Commons devolvió primero un Onix de carrera, un 208 de rally, un Cactus de stand, un Renegade concept y una Hilux de bomberos: se agregó una lista negra de títulos (`interior|rally|concept|fire|bomberos|polic|…`) y se refinaron las consultas por generación.
- **D25.** El tipo "Moto" desaparece del alta de administración: la página es solo autos, y dejar la opción habría permitido reintroducir motos.

## Tasks v7

- **T25** — v7: catálogo de 14 autos reales, hero, categorías y almacén sin motos. (S52–S56) · inline · ✅
- **T26** — v7: descarga y curaduría de 14 fotos + créditos. (S57) · inline · ✅
- **T27** — v7: actualización de tests (45 unit / 90 E2E) y verificación. · inline · ✅

## Log v7

**L29 — 2026-11-19 · pedido (verbatim).** "elimina todas las motos del catalogo, y agrega autos en su lugar, que sean reales y no inventados, con imagenes, usa marcas como citroen, wolkswagen, toyota, peugueot, etc. Es una pagina maqueta, no te preocupes por el copyright".

**L30 — 2026-11-19 · verificación v7.** `npm test` **45/45**, `npx playwright test` **90/90** (30 × 3), `npx eslint .` limpio, `npx vite build` OK. Capturas del hero (Cronos) y catálogo revisadas: 14 autos, 5 filtros, tarjeta promocional sin imagen.

## Fix v7.1 — WhatsApp a la derecha y con superficie temada (2026-11-19)

- **S58 — Posición.** El botón flotante pasa de `left: 20px` a `right: 20px` (mobile: `right: 14px`), manteniéndose por encima del dock (`bottom: calc(var(--dock-h) + 18px)`).
- **S59 — Fondo por modo.** Nuevos tokens `--wa-bg`, `--wa-fg`, `--wa-ring`, `--wa-shadow`: en oscuro es panel `#121826` con icono verde claro; en claro es `#ffffff` con verde más oscuro (`#0f8a44`) para mantener contraste. Hover: verde WhatsApp pleno con icono oscuro.
- E2E: la aserción de posición ahora exige el borde derecho, y se agrega "surface per mode" con `expect.poll` (el fondo transiciona 0,3 s).

**L31 — 2026-11-19 · verificación.** `npm test` 45/45 · `npx playwright test` **93/93** · `npx eslint .` limpio · build OK. Capturas del botón en ambos modos revisadas.

## Fix v7.2 — Header con el acento activo y logo centrado (2026-11-19)

- **S60 — Header por paleta.** `[data-accent]` define `--header-bg`, `--header-fg`, `--header-muted`, `--header-line`, `--header-hover` y `--header-logo-filter`. Azul `#0052FF` y rojo `#E50914` → texto blanco y logo invertido; dorado `#D4AF37` → texto `#0a0e17` y logo negro (blanco sobre dorado daba 2,1:1).
- **S61 — Logo centrado.** Alto 48 px, `line-height: 1.1` en el bloque de marca y corrección óptica `translate: 0 -2px` porque el arte del zorro apoya bajo dentro de su caja. El test compara el centro del logo con el del header y el del wordmark (±4 px).
- Sustituye la regla anterior "header blanco en todos los temas".

**L32 — 2026-11-19 · verificación.** `npm test` 45/45 · `npx playwright test` **96/96** (32 × 3) · `npx eslint .` limpio · build OK. Capturas de los 4 estados (azul oscuro, azul claro, dorado, rojo) revisadas.

## Fix v7.3 — Logo del header realmente centrado (2026-11-19)

Causa raíz en dos capas:

1. **El PNG tenía un marco opaco de 1-2 px** heredado del recorte del screenshot. Por eso `-trim` nunca recortaba (bbox de alfa = lienzo completo) y la caja del `<img>` no coincidía con el dibujo. El navegador centraba la caja, no el zorro.
2. **El centroide de la tinta está 18/240 px (7,5 %) por debajo del centro del bbox**: la cola barre hacia abajo a la derecha. Incluso con caja perfecta, el ojo lo lee bajo.

Solución:
- Logo reconstruido desde el screenshot con **máscara por umbral** (`-colorspace gray -threshold 45% -negate`), compuesto como alfa sobre negro, y recortado al bbox exacto de la tinta (752×349 → 240 px de alto, 517×240).
- Corrección óptica `translate: 0 -3px` (equivalente a los 18 px de desfase escalados a 48 px de alto).
- Assets renombrados a `logo-fox-2026.png` / `logo-fox-white-2026.png` para romper la caché del navegador (mismo nombre ⇒ imagen vieja).
- Test de centrado: compara centros de logo, wordmark y header (±4 px).
- El test de color del header ahora hace `expect.poll` sobre el estilo computado (la recalculación es asíncrona y fallaba de forma intermitente).

**L33 — 2026-11-19 · verificación.** `npm test` 45/45 · `npx playwright test` **96/96 en dos corridas seguidas** · `npx eslint .` limpio · build OK · captura del header a 3× y a 1:1 revisada en azul y dorado.

## Fix v7.4 — Marca del footer por paleta y modo (2026-11-19)

- **S62 — Logo del footer tintado.** El `<img>` blanco pasa a `<span class="brand__logo--mask">`: el PNG blanco se usa como `mask` y se pinta con `background-color: var(--footer-brand)`. Así el mismo archivo sirve para cualquier color, sin generar un PNG por paleta.
- **S63 — Tono por combinación.** `[data-mode][data-accent]` define `--footer-brand`; "CONCESIONARIA" (`.brand__sub`) usa el mismo token:
  - Claro: azul `#0b2f8a` (11,8:1), rojo `#7a0509` (11,3:1), dorado `#7a5c0a` (6,2:1) — "muy oscuros" pedidos.
  - Oscuro: azul `#6f9dff` (6,7:1), rojo `#ff6b72` (6,4:1), dorado `#b8860b` (5,5:1).
- **S64 — Legibilidad.** El acento puro en oscuro no sirve para texto chico (azul 3,1:1, rojo 3,7:1): se usa la misma familia de color aclarada. En dorado oscuro se eligió `#b8860b` (goldenrod), que es literalmente un dorado oscuro y pasa AA.

**L34 — 2026-11-19 · verificación.** `npm test` 45/45 · `npx playwright test` **99/99 en dos corridas** · `npx eslint .` limpio · build OK · capturas de las 6 combinaciones revisadas.

**L35 — 2026-11-19 · timing de custom properties.** El test nuevo fallaba leyendo `getComputedStyle` del descendiente en el mismo tick del click: el token en `<html>` ya era el nuevo pero el descendiente devolvía el valor anterior. Mismo patrón que el test del header. Resuelto con `expect.poll` (esperar el flush de estilos), no con `waitForTimeout`.

## Specs v8 — Catálogo directo, bienvenida interactiva y tipografías (2026-11-19)

- **S65 — Sin carrusel.** Se elimina `.hero__strip` (la franja de vehículos bajo el header).
- **S66 — Sin hero de Cronos.** La home abre directamente en *Salón de exposición* → catálogo. Se elimina toda la sección `.hero` y el `.readout`.
- **S67 — Redondeo reversible.** `--card-border-radius: 14px` en `variables.css`; `.vehicle-card` y `.promo-card` lo consumen. Cambiar el token revierte todo.
- **S68 — Brillo metálico.** Barrido con `linear-gradient` + `mask` del logo, de izquierda a derecha, una pasada de 1,2 s.
- **S69 — Bienvenida estática.** Los 3 autos entran y **quedan quietos**; el overlay ya no se auto-cierra. Salidas: clic en un auto (abre su ficha) o CTA "ENTRAR AL CATÁLOGO". Failsafe de 9 s que solo libera el scroll.
- **S70 — Interacción focal.** Hover/focus: elegido `scale(1.1)` con `translateZ`, resto `scale(.84)` + opacidad 0,42 + desaturación, velo con `backdrop-filter` y ficha del vehículo visible sin solapamientos.
- **S71 — Tipografía.** Michroma (`--font-display`) en títulos: *Salón de exposición*, *Hablemos*, título y "Ficha técnica" del detalle. Belleza (`--font-body`) en párrafos, precios, fichas y textos institucionales. Inter (`--font-ui`) en navegación, botones y etiquetas. Escala fluida con `clamp()`.

### Desvíos v8

- **D26.** "Horizon" es comercial y no está en Fontsource; el usuario eligió **Michroma** como sustituta.
- **D27.** El `<h1>` de la home pasó a ser *Salón de exposición* (antes el hero); el documento necesita un h1 por página.
- **D28.** Se reescribió `layout.css` completo: un reemplazo masivo anterior había duplicado el bloque `.footer__brand` dentro de dos media queries y dejado el archivo inconsistente.

## Tasks v8

- **T28** — v8: quitar hero/carrusel, token de radio, reescritura de layout. (S65–S67) · inline · ✅
- **T29** — v8: bienvenida interactiva con brillo metálico y ficha por hover. (S68–S70) · inline · ✅
- **T30** — v8: Michroma + Belleza, escala fluida y aplicación por rol. (S71) · inline · ✅
- **T31** — v8: tests nuevos (sin hero, radio, bienvenida, hover, CTA, clic a detalle) y verificación. · inline · ✅

## Log v8

**L36 — 2026-11-19 · pedido (verbatim, extracto).** "Elimina el carrusel… Remueve la vista fija del Fiat Cronos… al entrar debe desplegar el catálogo general… marcos ligeramente más redondeados con una variable CSS global… brillo metálico en el logo del zorro de izquierda a derecha… los 3 vehículos deben quedarse quietos esperando la interacción… hover: escala, oscurecimiento del fondo, reducción de los secundarios y ficha técnica visible… tipografías Horizon y Belleza con escala fluida". Elección del usuario: **Michroma**.

**L37 — 2026-11-19 · bug #9 (transition vs GSAP).** Los autos quedaban invisibles: la `transition` CSS de `opacity`/`transform` competía con los tweens y GSAP cerraba la animación en el valor inicial. Fix: `fromTo` explícito y transiciones activadas recién con `data-ready`.

**L38 — 2026-11-19 · bug #10 (inline gana).** El hover no escalaba: GSAP dejaba `transform` inline y ganaba sobre las reglas CSS de `[data-selected]`. Fix: `clearProps: "transform,opacity"` al terminar la entrada.

**L39 — 2026-11-19 · verificación v8.** `npm test` 45/45 · `npx playwright test` **108/108** (36 × 3) · `npx eslint .` limpio · build OK con las dos fuentes self-hosted · capturas de bienvenida, hover, home, catálogo y detalle revisadas.

## Specs v9 — Navegación en panel, bienvenida en dos tiempos y Maps (2026-11-19)

- **S72 — Header oculto.** Se elimina la barra `.site-header`; queda un **burger flotante** (52 px, arriba a la derecha) con tres barras que se transforman en X.
- **S73 — Panel de secciones.** Al hacer clic, un panel de 430 px entra desde la derecha (`translate` 0,45 s, `cubic-bezier(.22,1,.36,1)`) con velo difuminado, marca, secciones, chips de modelos y dirección.
- **S74 — Hover rojo.** `--nav-hover`: `#ff5a5f` en oscuro (7,0:1) y `#b00510` en claro (7,6:1). Se aplica a secciones, chips y al ítem activo, en las tres paletas.
- **S75 — Bienvenida en dos tiempos.** Primero el zorro grande centrado con destello metálico (0,55→2,05 s) que recorre la silueta y termina en la cola; recién después entran los tres autos.
- **S76 — Autos separados.** Grilla de 3 columnas con gap, sin solapamiento, con etiqueta por vehículo. El hover mantiene escala/dim y la ficha entra con `opacity + translate + blur` (0,32 s) sobre una fila reservada (sin layout shift).
- **S77 — Belleza más grande.** `--fs-body-lg` sube a `clamp(1.08rem, 1.2vw, 1.22rem)` y `--fs-body` a `clamp(1rem, .94rem + .22vw, 1.1rem)`.
- **S78 — Maps resiliente.** `gm_authFailure` + verificación de tiles a los 7 s + `AdvancedMarkerElement` (adiós al warning de `Marker` deprecado) + `mapId: "DEMO_MAP_ID"`.

### Desvíos v9

- **D29.** El panel de bienvenida ya no muestra la lista de navegación: quedó marca + sociales, para no duplicar la navegación del burger.
- **D30.** La cuota de la key de Maps está agotada ("Maps Demo Key limit reached"): el mapa muestra el fallback hasta que se habilite facturación o se reinicie la cuota diaria. El código ya no deja un mapa vacío.

## Tasks v9

- **T32** — v9: burger + panel animado + hover rojo + tokens por modo. (S72–S74) · ✅
- **T33** — v9: bienvenida en dos tiempos, autos en grilla y ficha con transición. (S75–S76) · ✅
- **T34** — v9: escala de Belleza y verificación. (S77) · ✅
- **T35** — v9: diagnóstico y blindaje de Maps. (S78) · ✅

## Log v9

**L40 — 2026-11-19 · pedido (verbatim, extracto).** "Hacer que el header quede oculto… y se use el simbolo de las 3 barritas, y cuando el usuario haga click se desplace una animación donde muestren las demás secciones, y hacer que estas mismas secciones cuando posa el cursor tengan un color rojo acentuado… primero se tiene que ver la animación donde se vea en grande y en medio de la pantalla el logo del zorro que tiene un destello metalico sobre la cola… y cuando termine ahí se vea la animación de los 3 autos, que estén separados y no se solapen… la información tenga una animación delicada de transición… haz que las letras que están en 'belleza' sean un poco más grandes". Luego: "también arregla el tema la API de google maps".

**L41 — 2026-11-19 · Maps.** El error real era `Maps Demo Key limit reached: Your daily quota for Maps JavaScript 2D has been met`. No es código: la key no tiene facturación. Se agregó `gm_authFailure`, verificación de tiles y fallback visible con la leyenda, más `AdvancedMarkerElement` para matar el warning de deprecación.

**L42 — 2026-11-19 · verificación v9.** `npm test` 45/45 · `npx playwright test` **111/111** (37 × 3) · `npx eslint .` limpio · build OK · capturas de zorro con destello, autos separados, panel abierto y mapa en fallback.

## Fix v9.1 — Footer, categorías laterales y marca flotante (2026-11-19)

- **S79 — Footer prolijo.** Todos los ítems de `.footer__list` comparten tamaño y familia (el domicilio se renderizaba a 17,6 px Inter contra 14,7 px Belleza de los links). `.footer__bottom` pasa a grilla `1fr auto` con `align-items: end`; en ≤900 px colapsa a una columna y las insignias se alinean a la izquierda.
- **S80 — Categorías en fila lateral.** `.catalog__layout` = grilla `215px 1fr`; `.catalog__filters` en columna y `position: sticky`; los chips ocupan el ancho completo con texto centrado. En ≤900 px vuelven a fila horizontal sobre la grilla.
- **S81 — Marca flotante.** Pill fijo arriba a la izquierda con el zorro (máscara) + "ESKINA / CONCESIONARIA", link a `#/`. Se oculta con `data-menu-open` (panel abierto) y `data-at-footer` (IntersectionObserver sobre el footer).

### Bugs encontrados

- **L43.** En mobile las insignias del footer se superponían al botón de administrador y bloqueaban el clic (Playwright: "`<span class="badge">` intercepts pointer events"). Se resolvió apilando el pie.
- **L44.** La marca flotante tapaba el botón "← Volver al catálogo" en subpáginas mobile. Se agregó `padding-top: 4.75rem` a `.subpage` / `#vehicle-detail` en ≤900 px.

**L45 — 2026-11-19 · verificación.** `npm test` 45/45 · `npx playwright test` **120/120** (40 × 3) · `npx eslint .` limpio · build OK · capturas desktop y mobile (top, catálogo, footer) revisadas.

## Fix v9.2 — Intro limpio, catálogo en 3 columnas y marca legible (2026-11-19)

- **S82 — Intro sin cabecera.** Se elimina `.intro__bar` del HTML y del CSS: durante la animación del zorro no se muestra marca ni redes.
- **S83 — Barra lateral angosta.** `.catalog__layout` pasa a `minmax(132px,158px) 1fr`; chips de 44 px de alto (target táctil) y `.catalog__grid` con `minmax(290px,1fr)` → **3 columnas de autos** a 1440 px.
- **S84 — Promo fuera de la grilla.** La tarjeta de financiación se mueve a `#catalog-promo` como banner horizontal sobre la grilla, para no robar una columna.
- **S85 — Imagen del asesor al 100 %.** Se quita el velo `::before` con `--bg-primary` y el contenedor pasa a `aspect-ratio: 3/2` (la proporción real del archivo): se ven las dos personas completas, sin recorte de cara.
- **S86 — Marca del footer legible.** Lockup apilado: zorro centrado, "ESKINA" y debajo "CONCESIONARIA". Se restaura la regla `.brand__sub { display: block }` que se había perdido en la reescritura de `layout.css`.
- **S87 — Logos que vuelven al inicio.** `.site-menu__brand` y el logo del footer son `data-home-link`; si ya estás en la home, el clic hace scroll suave al showroom.

**L46 — 2026-11-19 · verificación.** `npm test` 45/45 · `npx playwright test` **129/129** (43 × 3) · `npx eslint .` limpio · build OK · capturas de intro, catálogo (3 columnas), contacto y footer.

## Fix v9.3 — Lockup del footer centrado y jerarquía tipográfica (2026-11-19)

- **S88.** `.brand--stacked` vuelve a `column` con `align-items: center` y `text-align: center`; el zorro queda arriba y el texto centrado debajo.
- **S89.** Jerarquía: "ESKINA" en `clamp(1.15rem, 1.7vw, 1.4rem)` (Michroma, tracking 0.2em) y "CONCESIONARIA" en `clamp(0.6rem, 0.72vw, 0.68rem)` (Belleza, tracking 0.34em). Relación ≈2,1:1, verificada por test (`word > sub * 1.5`).
- **S90.** `.footer__tagline` centrado (antes el bloque se centraba pero el texto quedaba alineado a la izquierda).
- Legibilidad: el subtítulo usa `--footer-brand`, ya calibrado ≥4.5:1 en las seis combinaciones.

**L47 — 2026-11-19 · verificación.** `npm test` 45/45 · `npx playwright test` **129/129** · `npx eslint .` limpio · build OK · capturas desktop y mobile del bloque de marca.

## Fix v9.4 — Corrección óptica del zorro en el footer (2026-11-19)

- **S91.** El PNG tiene la tinta ajustada a su caja, pero el **centroide** está `-81,4 px` (de 517) a la izquierda del centro del bbox: la cabeza concentra la masa y la cola es una línea fina. A 48 px de alto eso equivale a ~16 px de desfase visual.
- Se aplica `translate: 14px -3px` al logo del footer (≈87 % del desfase) para que la mancha del zorro coincida con el ancho de "ESKINA" sin que la cola se escape a la derecha.

**L48 — 2026-11-19 · verificación.** `npm test` 45/45 · `npx playwright test` **129/129** · `npx eslint .` limpio · build OK · recorte del bloque de marca revisado a 2×.

## Specs v10 — Identidad y catálogo reales desde Instagram (2026-11-19)

- **S92 — Logo de la cuenta.** Se usa la foto de perfil de `instagram.com/eskinaautos` (`logo-badge.png`, 450×450, upscale Lanczos desde el avatar de 150 px) en: pill flotante, panel del burger, footer y pantalla de bienvenida. Los elementos con `mask` del zorro pasan a `<img>`; se retiran el tintado `--footer-brand` del logo y el `invert` del intro.
- **S93 — Catálogo real.** Los 9 vehículos publicados en la cuenta (los que llevan "Hoy te mostramos este vehículo"): Amarok 2025, Territory 2024, Strada 2025, Frontier 2023, Etios 2018, Ecosport 2013, Spin 2014, C4 2013, Focus 2012. Datos tomados del pie de cada publicación: versión, año y kilómetros.
- **S94 — Sin precios inventados.** Las publicaciones no traen precio: la tarjeta muestra "Consultar precio" y el detalle "Precio a consultar · Financiación personalizada". Se elimina el precio falso de los 14 modelos anteriores.
- **S95 — Chips y fichas reales.** Las tarjetas muestran Año / Kilómetros / Versión; la ficha técnica lista Marca, Modelo, Versión, Año, Kilómetros, Financiación y Garantía.
- **S96 — Bienvenida con autos reales.** Los 3 vehículos del welcome son Amarok, Ecosport y Etios, con sus fotos de Instagram.
- **S97 — Categorías reales.** Todas, SUV, Pickup, Sedán, Hatchback, Utilitario (los chips se generan solo con las categorías presentes).

### Desvíos v10

- **D31.** El avatar mide 150×150 y su URL firmada no permite pedir otro tamaño: se usa ampliado con Lanczos. En el hero del intro (300 px) se ve algo blando.
- **D32.** Las fotos del catálogo son las **placas** de Instagram (con el texto del modelo, año y km sobre la foto): se eligió conservar la pieza original antes que recortar el auto. `object-position: center 62%` deja ver texto y vehículo.
- **D33.** No se inventaron precios ni motorizaciones que no estén en las publicaciones.

**L49 — 2026-11-19 · scraping.** Instagram bloquea `curl` (shell JS sin datos), pero un navegador real sí devuelve el perfil: se obtuvieron el avatar y 10 publicaciones (9 con ficha) leyendo `meta[property="og:description"]` de cada post.

**L50 — 2026-11-19 · verificación.** `npm test` 45/45 · `npx playwright test` **129/129** · `npx eslint .` limpio · build OK · capturas de intro con el logo real, bienvenida con 3 autos, catálogo 3 columnas, panel y footer.

## Fix v10.1 — Carteles de Instagram centrados y sin recorte (2026-11-19)

- **S98.** Las tarjetas usan `aspect-ratio: 1` con `object-fit: contain` y `object-position: center`: el cartel completo queda centrado y el vehículo se ve entero al pie del mismo. El detalle aplica la misma regla.
- Se descartó recortar: en las publicaciones el auto ocupa una franja inferior (≈80-200 px de 640) y cualquier recorte lo dejaba cortado o fuera de foco. Probado con `-crop 640x300` y `640x260`: ambos mostraban techo de showroom y una franja de auto.

**L51 — 2026-11-19 · verificación.** `npm test` 45/45 · `npx playwright test` **129/129** · `npx eslint .` limpio · build OK · capturas de catálogo y detalle.

## Fix v10.2 — Preview con el auto y ficha vertical (2026-11-19)

- **S99 — Preview sin datos.** Se generan 9 recortes `public/img/ig/cards/<slug>.jpg` (`-crop 640x220+0+420`, 900 px de ancho) que quitan el bloque de texto del cartel: la tarjeta muestra solo el vehículo. `aspect-ratio: 16/7`, `object-fit: cover`, `object-position: center bottom`.
- **S100 — Ficha vertical completa.** El detalle usa `poster` (cartel entero) en un marco `aspect-ratio: 4/5` con `object-fit: contain` y fondo `--bg-primary`.
- **S101 — Datos.** `VEHICLES` ahora guarda `poster` (completo) e `image` (preview recortada); `galleryFor` prioriza `poster`.

**L52 — 2026-11-19 · verificación.** `npm test` 45/45 · `npx playwright test` **129/129** (con aserciones nuevas: preview desde `/img/ig/cards/`, ficha desde el póster) · `npx eslint .` limpio · build OK.

## Fix v10.3 — Preview solo con el vehículo (2026-11-19)

- **S102.** El recorte de la preview se calcula por imagen: se detecta la última fila con texto (píxeles >235 en runs de más de 18) sobre un mapa de grises y se corta desde ahí hasta el pie. Territory, con el auto más bajo y el texto más largo, recibe un recorte propio (`640x130+0+510`).
- **S103.** La tarjeta pasa a `aspect-ratio: 3/1`, `object-fit: cover`, `object-position: center bottom`: banda horizontal con el vehículo, sin overlay de datos.

**L53 — 2026-11-19 · verificación.** `npm test` 45/45 · `npx playwright test` **129/129** · `npx eslint .` limpio · build OK · montaje de los 9 recortes revisado: sin texto en ninguno.

## Fix v10.4 — Fotos de stock por modelo (2026-11-19)

- **S104 — Búsqueda por modelo.** `scripts/fetch-stock-cars.mjs` consulta Wikimedia Commons con `<modelo> <año>` y intenta primero `"white background"`. Al no haber material con fondo blanco para estos modelos, cae a la mejor foto exterior: filtra licencia (CC0/PD/CC BY/CC BY-SA), exige ancho ≥900 y encuadre horizontal, bloquea interiores/policía/bomberos y **prioriza vistas 3/4 frontales** (penaliza "rear"/"back").
- **S105 — Assets.** 9 fotos en `public/img/ig/stock/`, normalizadas a 1200×800, con `credits.json` propio. El enlace de créditos del footer apunta ahí.
- **S106 — Datos intactos.** La información (versión, año, km) sigue siendo la de las publicaciones de Eskina; solo cambió la imagen. `image` y `poster` apuntan a la foto de stock.
- **S107 — Encuadres.** Tarjeta y ficha en `aspect-ratio: 4/3` con `object-fit: cover`; se elimina el recorte 3:1 de la v10.3 y la carpeta `ig/cards`.

### Desvíos v10.4

- **D34.** No existe stock con fondo blanco para estos 9 modelos en fuentes libres; se usan fotos exteriores reales sin texto. Para fondo blanco de estudio haría falta un proveedor pago (o fotos propias).

**L54 — 2026-11-19 · verificación.** `npm test` 45/45 · `npx playwright test` **129/129** · `npx eslint .` limpio · build OK · montaje de los 9 recortes y capturas de catálogo y ficha revisadas.

## Fix v10.5 — Promo del tamaño de las cards y logo SVG (2026-11-19)

- **S108 — Promo como tarjeta.** El bloque "Financiación propia" vuelve a `#catalog-grid` como primer ítem, con `flex-direction: column`, `min-height: 100%` y el mismo radio/borde que las tarjetas: la grilla lo estira a la altura exacta de una card (test: diferencia ≤2 px en alto y ancho).
- **S109 — Logo SVG.** Se toma `Descargas/eskina_logo-removebg-preview(4).svg`, se recorta el `viewBox` al arte (`17 54.25 116.75 37.75`, 3,09:1) y se guarda como `public/img/ig/eskina-logo.svg`.
- **S110 — Logo tintado por tema.** El SVG se usa como **máscara** con `background-color`: pill y panel en `--text-main`, footer en `--footer-brand` (paleta × modo), y el hero del intro en `--text-main` con el barrido metálico enmascarado sobre las letras. Vuelve la adaptación cromática que se había perdido con el PNG de Instagram.

**L55 — 2026-11-19 · verificación.** `npm test` 45/45 · `npx playwright test` **129/129** · `npx eslint .` limpio · build OK · capturas de catálogo, footer y panel con el SVG tintado.

## Fix v10.6 — Showcase de los 9 autos con blur y ficha al hover (2026-11-19)

- **S111.** La bienvenida muestra **los 9 autos del catálogo** (antes 3), generados desde `VEHICLES` en `intro-vehicles.js`; el markup de los 3 fijos y el `#intro-sheet` duplicado se eliminaron.
- **S112.** Fila horizontal con scroll (`flex` + `overflow-x`), cada auto 140-200 px. Al pasar el cursor: el elegido escala a 1.09 y queda nítido; **el resto recibe `filter: blur(6px) saturate(.4)`** con opacidad 0.35, y la ficha (Versión / Año / Km / Financiación) aparece arriba.
- **S113 — PNG transparentes.** Se generan 9 `public/img/ig/cutouts/*.png` (900×675) con alfa: recorte de la foto + máscara redondeada difuminada, así los bordes son transparentes sobre el fondo del tema.

### Desvíos v10.6

- **D35.** No hay herramienta de segmentación disponible: `rembg` no se pudo instalar (el sistema no tiene `pip` ni `ensurepip`, y `python3 -m venv` falla). Los cutouts tienen **bordes transparentes difuminados**, no un recorte perfecto del contorno del auto. Para cutouts reales hace falta instalar `python3-pip` y `rembg`, o pasarme PNGs ya recortados.

**L56 — 2026-11-19 · verificación.** `npm test` 45/45 · `npx playwright test` **129/129** (incluye blur del resto y ficha de Territory) · `npx eslint .` limpio · build OK · capturas de showcase y hover.

## Fix v10.7 — Logo limpio y metálico (2026-11-19)

- **S114 — Skill de diseño.** Instalada `rknall/claude-skills@SVG Logo Designer` (9,3 K instalas) para criterio de marca/mark.
- **S115 — Limpieza del logo.** El SVG de origen venía de un trazado automático: letras con huecos y la silueta del auto cortada. Se renderizó a 2397×776, se cerraron los huecos con morfología (`Close Disk:6`), se suavizaron bordes (`blur 0x3` + `threshold 45%`) y se quitaron motas (`Open Disk:2`). Resultado: `public/img/ig/eskina-logo-mask.png` con letras sólidas y línea de auto continua.
- **S116 — Tono metálico.** Nuevo token `--logo-metal` (gradiente de plata con dos variantes, oscura para modo claro) aplicado como `background-image` sobre la máscara: pill flotante, panel del burger, footer e intro. `--footer-brand` queda solo para el texto "CONCESIONARIA".
- El barrido del intro se mantiene enmascarado sobre las letras.

**L57 — 2026-11-19 · verificación.** `npm test` 45/45 · `npx playwright test` **129/129** · `npx eslint .` limpio · build OK · capturas del pill, panel y footer con el logo metálico.

## Fix v10.8 — Logo PRO y barras por paleta (2026-11-20)

- **S117 — Barras del burger.** `.nav-burger__bar` pasa de `--text-main` a **`--accent-ink`**, el acento calibrado por paleta y modo (azul, rojo y dorado, en claro y oscuro). En hover/focus toma `--nav-hover` (rojo).
- **S118 — Logo PRO.** Se toma `Documentos/D&N Labs/…/Imagenes/LOGO ESKINA PRO.png` (500×500 con alfa real), se recorta al arte (398×135) y se escala a 1200 px con Lanczos: `public/img/ig/eskina-logo-mask.png`. Reemplaza al SVG trazado y a la máscara morfológica anterior; el gradiente `--logo-metal` sigue haciendo el tono metálico por tema.

**L58 — 2026-11-20 · verificación.** `npm test` 45/45 · `npx playwright test` **129/129** · `npx eslint .` limpio · build OK · capturas del burger en oscuro/claro/dorado y del footer.

## Fix v10.9 — Logo centrado en pantalla (2026-11-20)

- **S119.** El logo de la bienvenida pasa a `position: fixed; inset: 0` con `place-items: center`: se centra en el **viewport**, no en la celda del grid (que quedaba 38 px alto por la fila de acciones).
- **S120.** Tamaño `min(50vw, 470px)` con `aspect-ratio: 1200/407` — la máscara PRO mide 1200 px, así que nunca se amplía por encima de su resolución y no pierde nitidez.
- Test nuevo: centro del logo vs centro del viewport (±2 px) y ancho ≤ 1200.

**L59 — 2026-11-20 · verificación.** `npm test` 45/45 · `npx playwright test` **132/132** · `npx eslint .` limpio · build OK · medición en navegador: centro en (720, 475) de 1440×950.

## Fix v10.10 — Logo PRO nativo y centrado (2026-11-20)

- **S121.** Se abandona la máscara derivada del trazado y se usa directamente `LOGO ESKINA PRO.png` (500×500 con alfa real): recorte al arte (398×135) → `public/img/ig/eskina-logo-pro.png`, y una versión 2× (`796×270`) como máscara en uso.
- **S122.** El hero de la bienvenida se muestra a `min(46vw, 470px)`: **siempre por debajo** de los 796 px de la máscara, así que el navegador reduce y nunca amplía → nitidez total.
- **S123.** Sigue centrado con `position: fixed; inset: 0` (medido: centro 720×475 en viewport 1440×950) y conserva el gradiente `--logo-metal` por tema.
- Tests actualizados a la nueva máscara; el de centrado valida ancho ≤ 796.

**L60 — 2026-11-20 · verificación.** `npm test` 45/45 · `npx playwright test` **132/132** · `npx eslint .` limpio · build OK · muestreo de píxeles confirma que no hay caja de fondo alrededor del logo.

## Fix v10.11 — Una imagen por auto y welcome de 2 PNG (2026-11-20)

- **S124 — Una sola imagen por vehículo.** `galleryFor` devuelve únicamente la foto del propio auto: se elimina el relleno con fotos de otros modelos de la misma categoría. Si hay una sola imagen, la fila de miniaturas se oculta.
- **S125 — Welcome con dos PNG sin fondo.** `INTRO_VEHICLES` pasa a dos entradas con los assets del cliente: `public/img/dn/car-red.png` (Fiat Cronos) y `car-white.png` (Volkswagen up!). Se quitan los 9 autos con máscara y el `blur` sobre fotos con fondo.
- **S126 — Animación fluida + tarjeta sutil.** Los autos entran a `clamp(150px, 30vh, 300px)` de alto con `drop-shadow` (sin caja), el conjunto se centra con `flex: 1 1 0`, y la ficha aparece con `opacity + translate + blur` en 0,45 s con `cubic-bezier(.22,1,.36,1)`. El texto "UNDEFINED" del subtítulo se corrigió y el hint ahora dice "Clic para entrar al catálogo".

**L61 — 2026-11-20 · verificación.** `npm test` 45/45 · `npx playwright test` **132/132** · `npx eslint .` limpio · build OK · capturas del welcome y del hover con el Cronos nítido y el up! desenfocado.

## Fix v10.12 — Welcome con los PNG del cliente y tarjeta alternada (2026-11-20)

- **S127 — Nuevos assets.** Se usan `AUTO PNG.png` y `AUTO PNG2.png` (612×408, alfa real) copiados como `public/img/dn/auto-1.png` y `auto-2.png`, mapeados a los vehículos del catálogo que representan (Ford Territory y Citroën C4) para heredar sus datos reales.
- **S128 — Logo al centro.** El logo deja de desvanecerse al terminar la entrada: queda como pieza central de la bienvenida (360 px), con los autos a los lados.
- **S129 — Encaje del hover.** El auto seleccionado escala solo 1.04 y la imagen está limitada a `max-height: min(46vh, 320px)` con `object-fit: contain`: nunca se sale de su marco invisible ni tapa el logo.
- **S130 — Tarjeta al lado opuesto.** `#intro-sheet` recibe `data-side` (`left`/`right`) según el índice del auto elegido: elegir el de la izquierda muestra la ficha a la derecha y viceversa. La tarjeta es `pointer-events: none`, así no intercepta clics (esto rompía el tap en mobile).

**L62 — 2026-11-20 · verificación.** `npm test` 45/45 · `npx playwright test` **132/132** · `npx eslint .` limpio · build OK · capturas: welcome con logo centrado y autos a los lados; hover izquierdo → ficha derecha; hover derecho → ficha izquierda.

## Fix v10.13 — Logo arriba, autos abajo y ficha junto al auto elegido (2026-11-20)

- **S131 — Jerarquía.** El logo vuelve al flujo como primera fila del stage (centrado, `min(38vw, 400px)`), y los dos autos van **debajo** en una fila centrada.
- **S132 — Ficha junto al auto.** `.intro__grid` es una grilla de 2 columnas que también contiene la tarjeta: `data-side="left"` la pone bajo el auto izquierdo y `"right"` bajo el derecho, con `min-height: 150px` reservada para que no salte el layout. Así queda cerca del auto seleccionado y lejos del logo.
- **S133 — Clics.** La tarjeta mantiene `pointer-events: none` (bug previo en mobile) y el hover del auto conserva escala 1.04 dentro de su marco.

**L63 — 2026-11-20 · verificación.** `npm test` 45/45 · `npx playwright test` **132/132** · `npx eslint .` limpio · build OK · capturas: ficha bajo el auto izquierdo y bajo el derecho, logo centrado arriba.

## Fix v10.14 — Envío de consultas sin cliente de correo (2026-11-21)

- **S134.** El formulario de contacto ya no arma un `mailto:`: hace `POST` a `https://formsubmit.co/ajax/equipodnlabs@gmail.com` con `email`, `model`, `message`, `_subject`, `_template: table` y `_captcha: false`. La respuesta llega al inbox sin abrir Thunderbird ni ningún cliente.
- **S135.** Estado de envío: el botón se deshabilita y muestra "ENVIANDO…"; si el relay falla o no hay red, aparece un mensaje de error con el email y el WhatsApp como alternativa.
- **S136.** Tests: se intercepta `**/formsubmit.co/**` y se validan payload, ausencia de `mailto` y el camino de error. 45 unit + 135 e2e.

### Desvío

- **D36.** FormSubmit exige **una confirmación única**: el primer envío dispara un correo de activación a `equipodnlabs@gmail.com`; hay que abrir ese link una sola vez. Mientras no se confirme, las consultas quedan retenidas por el servicio.

**L64 — 2026-11-21 · verificación.** `npm test` 45/45 · `npx playwright test` **135/135** · `npx eslint .` limpio · build OK · endpoint responde 200.

## Fix v10.15 — Diagnóstico real del envío (2026-11-21)

- **S137.** El error no era del código: FormSubmit responde `{"success":"false","message":"This form needs Activation…"}`. El formulario **nunca fue activado**: el servicio mandó un correo a `equipodnlabs@gmail.com` con el link "Activate Form" y falta hacer clic (una sola vez).
- **S138.** `sendContact` ahora devuelve `{ ok, message }` y `describeFailure` traduce los casos: falta de activación, página abierta como `file://`, y error genérico con la dirección y el WhatsApp.
- **Nota sobre la página jurídica:** no enviaba correos. Su formulario solo validaba y mostraba los datos en un modal; nunca hubo envío real. Por eso "funcionaba".

**L65 — 2026-11-21 · verificación.** `npm test` 45/45 · `npx playwright test` **138/138** (incluye el caso de activación pendiente) · respuesta real capturada desde el navegador.

## Fix v10.16 — EmailJS conectado (2026-11-21)

- **S139.** Credenciales cargadas en `.env` (ignorado por git, nunca versionado). Esa integración se eliminó después, junto con la sección de contacto por email.
- **Bug encontrado:** `readMailConfig(env = {})` ignoraba `import.meta.env`, así que el proveedor siempre caía en FormSubmit. Corregido a `env = import.meta.env ?? {}` y cubierto con un test que usa `vi.stubEnv`.
- **Verificación real:** envío desde el navegador → `POST https://api.emailjs.com/api/v1.0/email/send` → **200 "OK"** y mensaje de éxito en la UI. Ya no interviene FormSubmit ni la activación por correo.

**L66 — 2026-11-21 · checks.** `npm test` 53/53 · `npx playwright test` 138/138 · `npx eslint .` limpio · build OK.

## Fix v10.17 — panel de admin retirado del sitio (2026-11-21)

- **L67 — pedido del usuario (verbatim):** "retracto lo dicho, el panel de admin quitalo, no lo crees, no existe como tal, ya que este será una app web aparte, asi que olvidalo".
- **S140.** El sitio público no expone panel de administración: se elimina el diálogo `#admin-modal`, el botón `#admin-open` del footer, `src/js/vehicles-store.js` y `src/tests/vehicles.test.js`. La gestión de stock vivirá en una app web separada.
- **S141.** El catálogo público se alimenta solo de `VEHICLES` en `src/js/catalog.js`; `collectCategories` se movió a `src/js/categories.js` para no arrastrar el store.
- **S142.** Los enlaces `a[href="#/"]` (logo del menú, logo del footer, marca flotante) vuelven a la bienvenida y hacen scroll al tope incluso estando ya en `#/`; el handler se había perdido al cortar el bloque de admin.
- **L68 — checks.** `npm test` 17/17 · `npx playwright test` 105/105 · `npx eslint .` limpio · build OK.

## Consulta guiada por WhatsApp (2026-11-21)

- **L69 — pedido del usuario (verbatim):** "cambia el mensaje, que en la sección de consulta abra una pequeña ventana en medio de la pantalla que pida el nombre de la persona que está consultando y luego el mensaje sea algo como: Nombre: \"Nombre del usuario\" / Vehiculo de interés: \"Nombre del auto\" Y que luego el usuario pueda continuar escribiendo mensajes pero que a la persona que le llegue tenga la info importante desde el inicio".
- **S143.** Todo CTA de WhatsApp (`#contact-whatsapp` y `.detail__cta`) abre un `<dialog>` centrado de 430 px (`#contact-dialog`) que pide **Tu nombre** (obligatorio) y **Vehículo de interés** (select con el catálogo + "Consulta general").
- **S144.** `consultMessage({ name, model })` en `src/js/whatsapp.js` arma el mensaje con el bloque de datos **primero**:
  ```
  Nombre: Ana Pérez
  Vehículo de interés: Ford Territory

  Hola! Quisiera recibir más información y el precio final.
  ```
  Sin nombre devuelve `DEFAULT_MESSAGE`; sin vehículo, `Vehículo de interés: Consulta general`.
- **S145.** El nombre se recuerda en `localStorage` (`eskina:contact-name`); la próxima consulta solo pide el vehículo. Escape, la X y el click en el backdrop cierran; nombre vacío muestra "Escribí tu nombre para continuar." y no abre nada.
- **S146.** Desde la ficha, el vehículo llega preseleccionado vía `data-vehicle`; el `href` de ambos enlaces queda como fallback sin JavaScript.
- **L70 — checks.** `npm test` 27/27 · `npx playwright test` 117/117 · `npx eslint .` limpio · build OK. Nota de test: `addInitScript` no corre en una navegación solo de hash, así que los stubs de `window.open` van con `page.evaluate` tras el `beforeEach`.

## Optimización de rendimiento y responsive (2026-11-21)

- **L71 — pedido del usuario (verbatim):** "quiero que ahora te centres en optimizarla, para que funcione de forma muy responsive en celular y pc, además de que las respuestas de la pagina sean rapidas y haya feedback real, no necesariamente agregues sonido, que sea muy responsive si?".
- **S147.** Imágenes: `scripts/optimize-images.py` (Pillow) genera WebP desde `assets-src/`; el catálogo sirve 600w/1200w con `srcset` y `sizes`, la bienvenida usa cut-outs WebP de 27 KB y el salón tiene variante de 800 px para móvil. Se eliminaron `public/img/ig/cutouts` (9,7 MB), `public/img/vehicles` (6,4 MB), duplicados y assets sin referencias: `public/img` pasó de 25 MB a 1,9 MB y `dist` de 23 MB a 2,5 MB.
- **S148.** El matte semitransparente que traían los PNG del cliente se limpia (`alpha < 32 → 0`): en fondo oscuro ya no aparece el rectángulo alrededor del auto.
- **S149.** Fuentes autoalojadas: subsets latinos de Michroma y Belleza en `public/fonts`, precargados con `<link rel="preload">`; se eliminaron las importaciones de `@fontsource` (8 archivos → 2).
- **S150.** El SDK de Google Maps (~200 KB) se carga con `IntersectionObserver` cuando `#ubicacion` está a 300 px del viewport, no en el arranque.
- **S151.** Feedback: shimmer en cards y en el skeleton estático de `#catalog-grid` (6 placeholders), fundido de 320 ms al cargar imagen de card y de ficha, `:active` en botones, todo desactivado con `prefers-reduced-motion`.
- **S152.** El CSS se carga en orden `variables → components → layout → intro`: antes `layout.css` iba primero y sus `@media` para clases de `components.css` (chips, theme dock) perdían la cascada; los chips quedaban a todo el ancho y los botones del dock conservaban el tamaño de escritorio.
- **S153.** Responsive: chips como píldoras en fila (≤900 px), marca flotante oculta en ≤560 px (se apoyaba sobre el copy del hero), targets de 34 px en links de footer y 44 px con `pointer: coarse`, textos bajo 11 px subidos, banner de promo a todo el ancho.
- **L72 — medición (Slow 4G + CPU 4×, 390 px).** Antes: 1572 KB, load 8,4 s, CLS 0,20. Después: **313 KB, load 1,3–2,0 s, FCP 0,85 s, LCP 1,4 s, CLS 0,056** (0 en red rápida). 14 requests en el primer pintado.
- **L73 — checks.** `npm test` 27/27 · `npx playwright test` 126/126 (nuevos: `srcset`/WebP, cut-outs, SDK del mapa diferido) · `npx eslint .` limpio · build OK.

## Mapa propio con OpenStreetMap (2026-11-21)

- **L74 — pedido del usuario (verbatim):** "quiero que en el footer donde dice operación digital por DIE ENE LABS, lo cambios por D&N Labs, por el momento, y quiero que optes ahora por usar la API de OpenStreetMaps para que los usuarios puedan ver el mapa e interactuar, y si presionan el boton de 'como llegar' ahí los envíe directamente a google maps y ya esté agregado el cómo llegar".
- **S154.** Footer: "Operación digital por **D&N Labs**" (texto legal del pie, sin tocar el resto del lockup).
- **S155.** El mapa ya no usa Google Maps: `initMap` monta Leaflet sobre tiles de `https://tile.openstreetmap.org/{z}/{x}/{y}.png`, con marcador propio (círculo accent, sin assets), popup con nombre y dirección, zoom por botones y pinch, arrastre, y `scrollWheelZoom` desactivado para no secuestrar el scroll.
- **S156.** Leaflet y su CSS se importan en diferido (`import("leaflet")` + `import("leaflet/dist/leaflet.css")`): chunk aparte de 43,6 KB gzip que solo se descarga cuando `#ubicacion` se acerca (IntersectionObserver de 300 px). Si el import falla o no hay red, `#map-fallback` sigue visible con la leyenda y los enlaces.
- **S157.** Atribución obligatoria "© OpenStreetMap" con enlace a la página de copyright; en modo oscuro las tiles se invierten por CSS (`.leaflet-tile-pane`), así que no hace falta una segunda fuente de tiles ni clave.
- **S158.** "CÓMO LLEGAR" sigue apuntando a `https://www.google.com/maps/dir/?api=1&destination=-33.0095,-58.5175`, con el destino ya cargado. `#map-open-link` mantiene la búsqueda por dirección.
- **S159.** Se eliminó `VITE_GOOGLE_MAPS_KEY`: `.env` ya no existe y `.env.example` documenta que no hay variables obligatorias.
- **L75 — checks.** `npm test` 32/32 (nuevo `src/tests/maps.test.js`) · `npx playwright test` 132/132 (nuevos: mapa interactivo con atribución y zoom por controles; el test de carga diferida ahora vigila `tile.openstreetmap.org`) · `npx eslint .` limpio · build OK.

## Dirección real de Eskina (2026-11-21)

- **L76 — pedido del usuario (verbatim):** "haz que la dirección de goolge maps coincida con la dirección de Eskina Autos, que es 25 de mayo 1370 en Gualeguaychú Entre Rios Argentina".
- **S160.** El destino de "CÓMO LLEGAR" ya no son coordenadas: es la dirección postal, para que Google resuelva el listado del negocio. `buildDirectionsLink` codifica `address` y solo usa `lat,lng` como fallback cuando no hay dirección.
- **S161.** Las coordenadas anteriores (`-33.0095, -58.5175`) estaban **~730 m al este**: el reverse geocode caía en "BBVA Francés, 25 de Mayo". Se reemplazaron por las del domicilio en OSM (`-33.00984, -58.52526`, verificado con Nominatim: "1370, 25 de Mayo, Barrio Centro, Gualeguaychú"), que además coinciden con el pin de Google del local (25 de Mayo entre Gualeguaychú y Lavalle).
- **S162.** El marcador, el popup y el centro del mapa usan esas coordenadas; `#map-open-link` sigue buscando por dirección.
- **L77 — checks.** `npm test` 33/33 · `npx playwright test` 132/132 · `npx eslint .` limpio · build OK. URL verificada en el navegador: `https://www.google.com/maps/dir/?api=1&destination=25%20de%20Mayo%201370%2C%20Gualeguaych%C3%BA%2C%20Entre%20R%C3%ADos%2C%20Argentina`.

## Bienvenida integrada al inicio (2026-11-21)

- **L78 — pedido del usuario (verbatim):** "quiero que la animación del principio del logo de Eskina se quede, pero que cuando finalice y pase a la animación donde se ven los autos destacados esto sea parte del inicio de la pagina osea, que el usuario ya no tenga el boton de entrar al catalogo, si no que si scrollea hacia abajo este vea la sección de Salon de exposición… Haz que cuando el usuario baje hacia el salon de exposición se comience a ver el logo de Eskina autos y cuando suba de nuevo hacia la sección de inicio donde están los autos ya no se muestre el logo… haz que haya una transición del escenario plano a la imagen de fondo que se vea natural y no solo un corte recto, recuerda hacer que esto sea responsive y esté optimizado".
- **S163.** `#site-intro` dejó de ser un overlay fijo (`role="dialog"`): ahora es la primera `<section>` de `#view-home`, con `min-height: calc(100svh - var(--dock-h))`, sin bloqueo de scroll y sin botón "ENTRAR AL CATÁLOGO". El destello del logo y la entrada de los cut-outs se mantienen; hacer clic en un auto sigue abriendo su ficha.
- **S164.** La marca flotante se revela por scroll: `IntersectionObserver` sobre `#inicio` con `rootMargin: 0 0 -12% 0` escribe `data-at-intro` en `<html>`; sobre la bienvenida queda oculta (opacidad 0 + `visibility`), al entrar el salón aparece con transición de 0,3 s, y vuelve a ocultarse al subir.
- **S165.** Transición natural: `#site-intro::after` funde el escenario a `--bg-primary` en sus últimos 90–200 px y `.showroom::after` arranca en `--bg-primary` y se disuelve sobre la foto en 110–260 px. El resultado es un paso continuo, sin costura, en dark y light.
- **S166.** Responsive: en ≤900 px el escenario agrupa logo, autos y bajada en el centro (`align-content: center`), los cut-outs suben a 26vh y la bajada deja de ser absoluta; la leyenda del tope derecho ahora esquiva el burger (`right: clamp(4rem, 7vw, 5rem)`).
- **S167.** Optimización: el script inline del `<head>` agrega `no-intro` cuando `prefers-reduced-motion` o `?intro=0`, así la sección no ocupa espacio desde el primer pintado. Sin eso, ocultarla al arrancar el JS producía **CLS 0,91**; con eso, **0,056** (0,039 con animación activa).
- **L79 — checks.** `npm test` 33/33 · `npx playwright test` 135/135 (nuevos: la bienvenida fluye al salón, el fundido, la marca que aparece y se oculta) · `npx eslint .` limpio · build OK. Medición Slow 4G + CPU 4×: load 1,33 s · FCP 0,93 s · LCP 1,35 s · 313 KB.

## Chrome por scroll, promo y contacto (2026-11-21)

- **L80 — pedido del usuario (verbatim):** "Que el logo de la esquina superior para volver al principio se comience a ver cuando ya no sea visible el logo del inicio, lo mismo con las 3 barritas y el icono de whatsapp (Que por cierto necesita un ajuste para que quede con la forma exacta del telefono ya que se ve extraño). La tarjeta donde dice 'Financiacion propia' tenga el mismo tamaño de las tarjetas de los autos. Quita el mensaje de la sección 'Hablemos' que está fuera del marco para hablar por whatsapp o telefono. Que se vea el logo de Eskina en el resto de la pagina, unicamente hacer la transición de que no se vea cuando el logo es visible en otra parte de la pagina (footer, dentro de las 3 barritas, el logo del inicio, etc)".
- **S168.** `data-at-intro` ahora lo escribe un `IntersectionObserver` sobre `.intro__hero-logo` (antes miraba `#inicio` con un margen): mientras el logo grande esté en pantalla, la marca flotante, el `#nav-burger` y el float de WhatsApp quedan en `opacity: 0` + `visibility: hidden`. Al salir el logo aparecen los tres con transición de 0,3 s.
- **S169.** La marca flotante volvió a mostrarse en móvil (antes `display: none` ≤560 px): ahora la controla la misma regla de scroll, así el logo está en el resto de la página y se retira cuando hay otro logo a la vista (inicio con `data-at-intro`, footer con `data-at-footer`, panel abierto con `data-menu-open`).
- **S170.** Icono de WhatsApp reemplazado por el glifo oficial (burbuja + teléfono, path de Simple Icons): antes era un trazo aproximado que se leía raro a 26 px.
- **S171.** La tarjeta "Financiación propia" volvió a ser una celda del catálogo del mismo tamaño que una tarjeta de auto (`min-height: 100%`), con el bloque de texto centrado y un CTA "CONSULTAR FINANCIACIÓN" anclado abajo que abre el diálogo de WhatsApp.
- **S172.** Se quitó el párrafo suelto de "Hablemos" ("Sin formularios: escribinos por WhatsApp…"): la sección arranca con el panel de contacto dentro del marco.
- **L81 — checks.** `npm test` 33/33 · `npx playwright test` 138/138 (nuevos: chrome oculto hasta que el logo del inicio sale, promo del mismo tamaño que una card, glifo real de WhatsApp, sin lead en contacto) · `npx eslint .` limpio · build OK.

## WhatsApp visible en el footer (2026-11-21)

- **L82 — pedido del usuario (verbatim):** "el icono de whatsapp debe de verse en el footer, no debe de desaparecer como el icono de Eskina a la esquina arriba a la izquierda".
- **S173.** Se quitó `html[data-at-footer="true"] .whatsapp-float`: el float permanece visible sobre el pie (queda 1 px arriba del theme dock) y sigue ocultándose solo en la bienvenida, junto con el resto del chrome. La marca flotante sí se sigue retirando en el footer.
- **L83 — checks.** `npm test` 33/33 · `npx playwright test` 138/138 (el test del footer ahora exige que el float siga visible y libre del dock) · `npx eslint .` limpio · build OK.

## Documentación del repositorio (2026-11-21)

- **S174.** Se creó `README.md` con el alcance del sitio (concesionaria de autos, sin motos, sin backend, sin panel de admin, sin email), stack, requisitos, scripts, estructura de archivos, catálogo, pipeline de imágenes, contacto por WhatsApp, mapa OpenStreetMap, temas, responsive, accesibilidad, presupuesto de rendimiento, convenciones, tests, despliegue y créditos.
- **S175.** `AGENTS.md` quedó como reglas para agentes y remite al README; se corrigió el bloque de comandos y se eliminó una cerca de código sobrante.
- **S176.** `package.json`: nombre real `eskina-concesionaria`, descripción, `engines.node >= 20`, scripts `verify` e `images`, y baja de dependencias muertas (`lucide`, `@fontsource/belleza`, `@fontsource/michroma`). Se eliminó `src/js/sanitize.js`, sin uso desde la baja del formulario. `scripts/fetch-stock-cars.mjs` ahora descarga a `assets-src/ig/stock`, coherente con el pipeline.
- **L84 — checks.** `npm test` 33/33 · `npx playwright test` 138/138 · `npx eslint .` limpio · build OK.

## README orientado a ejecución local (2026-11-21)

- **L85 — pedido del usuario (verbatim):** "crea un readme donde le explique al usuario como lanzar la pagina de forma local, que sea con info correcta y real".
- **S177.** `README.md` abre con requisitos, cuatro pasos numerados (clonar e instalar, `npm run dev` en 4310, `build` + `preview` en 4311, tests), una tabla de problemas frecuentes y la tabla de comandos. El resto del documento conserva alcance, stack, estructura, contenido y créditos.
- **S178.** Verificación en copia limpia (`/tmp`, sin `node_modules`, `dist` ni `.git`): `npm ci`, `npm run build`, `npm test` (33/33), `npx playwright test` (138/138), `npm run dev` en **4310** y `npm run preview` en **4311**, más `npm run images` con Pillow 10.2.0. Los puertos del README son los medidos, no los supuestos.
- **S179.** `vite.config.js` declara `preview.port: 4311` para que `npm run preview` coincida con lo documentado y con la suite e2e.
- **L86 — checks.** `npx eslint .` limpio · servidor de desarrollo respondiendo 200 en 4310.

## Ajustes de mobile (2026-11-21)

- **L87 — pedido del usuario (verbatim):** "quiero que cambies unas cosas de la pagina, para que sea más amigable y visualmente bonita en celular… la pagina va a tener que modificarse con respecto a las proporciones, ya que es todo demasiado grande e incomodo de moverse… en la pantalla de inicio haz que el logo esté en medio de la pantalla… los autos en exhibición estén debajo del logo pero que no se solapen… Que al mantener presionado se muestre la tarjeta de info al otro lado, y que esta misma esté encuadrada y que el texto no se salga… en la sección de modelos disponibles las categorias … se muestren parecido como en pc … que las fichas de los autos sean más pequeñas para que entren al menos 2 fichas por fila … En la sección de hablemos … los botones … estén centrados en medio y el texto también, además de que el tamaño de ambos botones sean iguales — En la sección de Ubicación … que el botón esté centrado … En el menu … que el logo de Eskina junto a la palabra 'Concesionaria' tengan la misma distribución del espacio que el footer …".
- **S180.** Proporciones: en ≤600 px se recalibra la escala tipográfica por tokens (`--fs-*`, `--gutter`), baja el `padding-block` de `.section`, el `min-height` del salón y el ritmo del `section__head`.
- **S181.** Bienvenida móvil: el escenario se compone en coordenadas (`.intro__hero` absoluto a `50%` con `translateY(-50%)`, `.intro__grid` a `50% + clamp(56px,15vw,92px)`), así el logo queda en el medio exacto (medido: centro 385 de 770) y los autos cuelgan 21 px debajo sin tocarlo. La bajada vuelve abajo (`top: auto`).
- **S182.** Tarjeta de la bienvenida: overlay absoluto de 52 % de ancho en la mitad **opuesta** al auto elegido, con tipografía propia (título 0,9 rem, fichas 0,54/0,8 rem) y `overflow: auto` como red de seguridad. El `z-index` de `.intro__grid` (2) la deja por encima del velo; sin eso el auto seleccionado se veía oscurecido.
- **S183.** Mantener presionado: `pointerdown` táctil arma 320 ms y marca `longPressed`; al soltar, el `click` se cancela y la tarjeta queda 2,4 s. Un toque normal sigue abriendo la ficha. `user-select` y `-webkit-touch-callout` desactivados en el auto.
- **S184.** Catálogo: ≤900 px los filtros son fila de píldoras y ≤600 px pasan a grilla de dos columnas; la grilla de fichas da **2 por fila** (174 px cada una) con nombre 0,76 rem, precio 0,92 rem, dos mini-specs y CTA de 44 px. La promo ocupa las dos columnas en ≤600 px.
- **S185.** "Hablemos": botones de WhatsApp y teléfono en grilla de dos columnas iguales (una sola columna en ≤600 px, 52 px de alto cada uno), etiqueta centrada y lead centrado. "Ubicación": `.map__actions` centrado, botón de hasta 320 px.
- **S186.** Menú: lockup apilado y centrado igual que el footer (logo `clamp(180px,19vw,260px)` + "CONCESIONARIA" debajo) y chips de categoría con texto centrado.
- **L88 — verificación.** `npm test` 33/33 · `npx playwright test` 153/153 (nuevos: composición del logo, long press sin navegar, botones de contacto iguales, botón del mapa centrado, lockup del menú) · `npx eslint .` limpio · build OK · auditoría de 320 a 1920 px sin desbordes horizontales.

## Centrado de la bienvenida y rail de categorías (2026-11-21)

- **L89 — pedido del usuario (verbatim):** "Que ambos autos estén centrados y no se vayan de la pantalla — Que en la sección de modelos disponibles comparta una parte pequeña de la pantalla con las categorias de los autos, no es necesario que sea enorme el boton hazlos más pequeños y que comparta una parte de las fichas de los autos mientras estos muestran al menos 2 filas".
- **S187.** Los autos de la bienvenida quedaban 15 px a la derecha y el derecho se salía del viewport: `.intro__grid` móvil heredaba `width: min(100%, 1040px)` del layout de escritorio y, con `inset-inline`, desbordaba. Se anula con `width: auto; margin-inline: 0`. Medición a 390 px: centro del grupo = 195 = centro del viewport, borde derecho 366 < 390.
- **S188.** Catálogo móvil: `.catalog__layout` pasa a `minmax(68px, 27%) + 1fr`; el rail de categorías es una columna `sticky` a `3.5rem` (debajo de la marca flotante) con chips de 44 px de alto y tipografía 0,54 rem. La grilla da dos fichas por fila (122 px) y, al scrollear al grid, entran **4 fichas completas** (dos filas). El CTA usa "Ver Ficha" en ≤600 px mediante dos spans (`cta__full` / `cta__short`).
- **L90 — checks.** `npm test` 33/33 · `npx playwright test` 156/156 (nuevo: autos centrados y dentro del viewport; el test de categorías ahora exige rail angosto junto a la grilla) · `npx eslint .` limpio · build OK.

## Categorías arriba y fichas parejas (2026-11-21)

- **L91 — pedido del usuario (verbatim):** "en dispositivos moviles, las secciones hacen que las fichas de los autos queden horribles. Cambiemos el esquema, que las categorias pasen a ser columnas arriba de las fichas de los autos, redimesiona las fichas para que ahora se muestren 2 fichas de autos por fila (Que el mensaje de Financiacion propia también tenga forma de una ficha de auto)".
- **S189.** Se elimina el rail lateral de ≤600 px: `.catalog__filters` vuelve a ser una fila `flex` con `wrap` arriba de la grilla (chips de 44 px, `min-width: 92px`, `flex: 1 1 30%`), y `.catalog__layout` recupera una sola columna para que las fichas usen todo el ancho.
- **S190.** La grilla móvil mantiene dos fichas por fila (159 px a 360, 174 px a 390, 194 px a 430) y la tarjeta de financiación mide **exactamente lo mismo** que una ficha de auto (medido: 159×282 y 159×282; 174×279 y 174×279), con tipografía compacta propia (título 0,8 rem, copy 0,66 rem, CTA 0,5 rem). Se elimina la etiqueta corta "Ver Ficha": a este ancho vuelve a entrar "Ver Ficha Técnica".
- **L92 — checks.** `npm test` 33/33 · `npx playwright test` 156/156 (el test de categorías exige la fila arriba de la grilla; el de la promo exige el mismo tamaño también en móvil) · `npx eslint .` limpio · build OK.

## Animación del botón de WhatsApp (2026-11-21)

- **L93 — pedido del usuario (verbatim):** "haz que el icono de whatsapp cuando aparezca y desaparezca tenga una animación parecida a las 3 barritas y el logo al borde izquierdo superior".
- **S191.** `.whatsapp-float` tenía **dos** declaraciones `transition`; la segunda ganaba y dejaba afuera `opacity`, `translate` y `visibility`, así que el botón aparecía y desaparecía de golpe. Se unificó en una sola lista con todas las propiedades y `var(--transition)` (0,3 s ease), igual que `#floating-brand` y `#nav-burger`. El desplazamiento al ocultarse se ajustó a 8 px para acompañar al logo.
- **L94 — verificación.** Muestreo de opacidad por frame en el navegador: salida `1.00 → 0.96 → 0.89 → 0.78 → 0.65 → 0.53 → 0.42 → 0.33`; entrada `0 → 0.04 → 0.11 → 0.22 → 0.35 → 0.47 → 0.58 → 0.67`. `npm test` 33/33 · `npx playwright test` 159/159 (nuevo: la transición incluye `opacity`, `translate` y `visibility`) · `npx eslint .` limpio · build OK.

## Conmutador de modo en la esquina (2026-11-21)

- **L95 — pedido del usuario (verbatim):** "ahora haz que el icono de modo oscuro y claro esté en la esquina baja derecha, esta feature junto a lo del icono de whatsapp hazlo funcionar en ambos pc y dispositivos moviles".
- **S192.** El botón `[data-mode-toggle]` salió del dock de temas y quedó como `.mode-float`: control circular fijo en la esquina inferior derecha, apilado **arriba** del float de WhatsApp (48 px en escritorio a `bottom: calc(var(--dock-h) + 84px)`, 44 px en ≤560 px). El dock conserva solo las tres paletas de acento.
- **S193.** El ícono refleja el modo activo: luna en oscuro, sol en claro (ambos SVG, uno visible por `[data-mode]`). La etiqueta de texto pasa a `visually-hidden` para no perder el nombre accesible, y `theme-switcher.js` sigue sincronizando `aria-pressed` y `aria-label` sin cambios.
- **L96 — verificación.** Desktop: toggle en (1372, 694) y WhatsApp en (1364, 752); móvil: toggle en (332, 656) y WhatsApp en (326, 708). Click real: `data-mode` dark → light, `aria-pressed` false → true, ícono luna → sol. `npm test` 33/33 · `npx playwright test` 162/162 (nuevo: posición del toggle y cambio de tema) · `npx eslint .` limpio · build OK.

## Destello del logo cada 15 s (2026-11-21)

- **L97 — pedido del usuario (verbatim):** "el logo de Eskina en el telon de bienvenida y en el footer cada 15 segundos tengan la animación del destello metalico".
- **S194.** Se agregó el keyframe compartido `logo-shine-loop` (15 s, barrido real de ~1,2 s entre el 1,5 % y el 8 % del ciclo, resto oculto). Lo usan `.intro__hero-logo::after` y el nuevo `.footer-logo::after` con `animation-delay: 0.55s` en ambos, así arrancan en fase.
- **S195.** El logo del footer necesitó `position: relative` + `overflow: hidden` y su propio `::after` con la misma máscara y gradiente. Se eliminó el keyframe `intro-shine` (quedó sin uso) y la regla muerta `.intro__logo-wrap::after`. Con `prefers-reduced-motion` ambos brillos quedan en `animation: none`.
- **L98 — verificación.** Muestreo cada 50 ms del pseudo-elemento del footer: opacidad 0,15 → 1,00 en 200 ms y recorrido x = −332 → +234 px en 1,2 s. Computed: `logo-shine-loop`, `15s`, `infinite`, `0.55s` en los dos logos. `npm test` 33/33 · `npx playwright test` 165/165 (nuevo: ambos logos comparten la animación) · `npx eslint .` limpio · build OK.

## Icono de la pestaña (2026-11-21)

- **L99 — pedido del usuario (verbatim):** "Agregar el icono de Eskina que está en la dirección ... que se llama 'ICONO ESKINA PRO' pon el icono como parte de la ventana, que al momento no tiene ningun icono y el icono base es el de la red".
- **S196.** El isotipo entregado (`ICONO ESKINA PRO.png`, 264×64, auto blanco sobre transparente) se copió a `assets-src/icono-eskina-pro.png`; `scripts/optimize-images.py` ahora compone un cuadrado de 512 px con el auto al 96 % del ancho sobre `--bg-primary` (#0a0e17) y exporta `favicon-32.png`, `favicon-48.png`, `favicon-192.png` y `apple-touch-icon.png` (180 px).
- **S197.** `index.html` declara los cuatro `<link>`; antes no había ninguno y el navegador pedía `/favicon.ico` (404) mostrando el icono genérico.
- **L100 — verificación.** Los cuatro archivos responden 200 `image/png` (750 B a 5,2 KB) y las etiquetas quedan en el head. `npm test` 33/33 · `npx playwright test` 168/168 (nuevo: los links y los cuatro archivos) · `npx eslint .` limpio · build OK.
- **L101 — cambio de requisito, pedido del usuario (verbatim):** "el icono queda horrible con ese fondo azul, la idea es que sea un png invisible y que se vea unicamente la forma del auto" · "no podes transformar en .svg este .ico? buscando que mantenga su calidad a pesar de que se vea de muy lejos" · "quiero que reemplaces ese .svg como el icono de la pestaña sin fondo ni nada".
- **S196 (reescrito).** El plate navy y los cuatro PNG de S196 quedan descartados. El ícono ahora es **vectorial**: el lockup entregado (`ICONO ESKINA SUPER PRO.png`, 404×404, marca blanca sobre transparente) se vectorizó con potrace (máscara alfa a 3x, `turfSize 0`, tolerancia 0.2) y el maestro vive en `assets-src/icono-eskina-super-pro.svg` (un solo `<path>`, 13,9 KB). `scripts/optimize-images.py` lo publica como `public/favicon.svg`.
- **S197 (reescrito).** `index.html` declara un único `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`; se quitaron los cuatro `<link>` a PNG y los archivos `favicon-32/48/192.png`, `apple-touch-icon.png` y `assets-src/icono-eskina-pro.png`. El SVG no tiene fondo: solo se pinta la marca, y su `fill` sigue `prefers-color-scheme` (`#0a0e17` en claro, `#ffffff` en oscuro) para no necesitar plate ni duplicar archivos.
- **L102 — verificación.** Sobre el archivo servido: `200 image/svg+xml`, 13.951 B, esquinas con `alpha 0`, color dominante `RGB(10,14,23)` con esquema claro y `RGB(255,255,255)` con esquema oscuro. El test e2e `browser tab icon` reemplaza al anterior: valida que todo `<link rel="icon">` declarado responda y **decodifique** como imagen, no que haya una cantidad fija de archivos.

## Título de la pestaña (2026-11-21)

- **L103 — pedido del usuario (verbatim):** "quiero que cambies el texto de la pestaña por simplemente \"Eskina Concesionaria\" en vez de \"Eskina -- Concesionaria en Gualeguaychú\"".
- **S198.** El home usa `Eskina Concesionaria` en el `<title>` estático y en el reset del router (`src/js/main.js`), porque el router restauraba el texto largo al volver de una subpágina. Las subpáginas conservan su título contextual (`Nosotros — Eskina`, `<Vehículo> — Eskina`). `og:title` queda sin cambios a propósito: alimenta previews sociales, no la pestaña.
- **L104 — verificación.** Navegador real: home → `Eskina Concesionaria`; `#/nosotros` → `Nosotros — Eskina`; `#/vehiculo/volkswagen-amarok` → `Volkswagen Amarok — Eskina`; vuelta al home → `Eskina Concesionaria`. `npm run verify` verde: 33 unitarios, 168 e2e, lint y build.

## Reorganización del repositorio (2026-11-21)

- **L105 — pedido del usuario (verbatim):** "vamos a tener que hacerlo, y actualizar la documentación; dado que no soy el único que trabaja en el proyecto, otros developers deben entenderlo y analizarlo facilmente".
- **S199.** El sitio público se movió de la raíz a `apps/web/` y el panel de `admin-app/` a `apps/admin/`, con `git mv` para preservar el historial (71 renames detectados). La raíz pasó a ser un orquestador con `package.json` propio y scripts `dev:web`, `dev:admin`, `build:*`, `test:*`, `verify:*` e `images`. No hay workspaces: cada app mantiene su `npm install`, su ESLint y sus rutas internas (`/src/js/main.js`, `/img/...` siguen iguales porque Vite tiene como root la carpeta de la app).
- **S200.** Se actualizaron `AGENTS.md`, el `README.md` raíz (nuevo índice general), `apps/web/README.md`, los ocho archivos de `docs/` y los README de `supabase/`. Las notas históricas sobre "el sitio en la raíz" se conservan como registro, pero el supuesto S10 y la tabla de desvíos del roadmap quedan marcados como resueltos.
- **L106 — verificación.** `npm run verify:web`: lint, 33 unitarios, build y 165/165 e2e (375/768/1440) en verde desde la nueva ubicación. `npm run verify:admin`: typecheck, lint y build en verde. Sin errores de JavaScript.

## Rediseño visual "concesionaria" (2026-12-05, rama `rediseño`)

- **L107 — pedido del usuario (resumen, no verbatim):** rehacer la estética de la web pública para que no parezca "IA" y se acerque a las concesionarias reales de referencia (Chevrolet Rudas y Banchik), **sin** cambiar estructura ni layout, conservando el logo actual y todas las animaciones existentes. Solo cambios visuales (CSS, atributos de tema, swatches y preloads).
- **S201.** Sistema visual: Roboto autoalojada (archivo variable latino) en los tres roles; títulos 700 en mayúsculas con tracking negativo; superficies planas; radios `0px`; sin glows, blurs ni sombras difusas; dos tonos por modo.
- **S202.** Paletas: modo claro por defecto (`--bg-primary:#f5f5f3`, `--bg-secondary:#ffffff`, texto `#171717`), modo oscuro carbón (`#121212`/`#1b1b1b`); acentos `#0b3d91`, `#c8102e` (por defecto) y `#cd9834`, con `--accent-contrast` para AA.
- **S203.** Chrome negro en ambos modos: panel de menú, dock de temas y footer. Los logos sobre negro usan `--logo-metal-invert`; el destello `logo-shine-loop` (15 s, 0.55 s) queda intacto.
- **S204.** Catálogo: fichas cuadradas con borde, tag negro, promo negra con barra superior de acento; showroom con scrim negro y texto blanco; hand-off degradado desde la bienvenida conservado (regla 20) pero más corto.
- **S205.** `theme-switcher.js` cambia sus defaults a `DEFAULT_ACCENT="red"` y `DEFAULT_MODE="light"`; `index.html` arranca en `data-accent="red" data-mode="light"` y precarga la nueva fuente.
- **S206.** Tests actualizados al contrato visual nuevo: radio `0px`, fondo claro `rgb(245,245,243)`, WhatsApp verde en ambos modos, hover del menú por regla de acento y footer negro con tinte por paleta.
- **L108 — verificación.** `npm run lint` limpio · `npm test` 83/83 · `npm run build:e2e` OK · `npx playwright test` 177/177 (375/768/1440) · capturas revisadas en claro/oscuro, escritorio y móvil.

## Bienvenida sin autos y botones de sección (2026-12-05, rama `rediseño`)

- **L109 — pedido del usuario (verbatim):** "Esos dos autos en el espacio de bienvenida quedan raros ya que estan solo ellos sin contexto ni nada, abajo del logo de eskina deberia estar la parte de salon de exposicion, no esos autos sin contexto alguno sueltos. Tambien añade arriba botones para ir a cada seccion de la pagina".
- **S207.** La bienvenida ya no muestra vehículos: se eliminaron `#intro-cars`, `#intro-sheet`, `.intro__veil`, `src/js/intro-vehicles.js` y su test. El stage queda en tres filas: botones de sección, logo y leyenda.
- **S208.** `src/js/intro.js` conserva `shouldSkipIntro`, `?intro=0`, `prefers-reduced-motion` y el destello; la timeline anima los botones, el logo y la leyenda. `main.js` ya no llama a `setVehicles`.
- **S209.** Botones de sección arriba (Catálogo, Nosotros, Contacto, Ubicación), con `data-nav` para marcar la sección activa, hover con relleno de acento y `--accent-contrast`. En ≤600 px van en dos columnas. El burger flotante sigue apareciendo al salir de la bienvenida.
- **S210.** El alto de la bienvenida baja a `min(46svh, 430px)` para que el salón arranque dentro de la primera pantalla; el degradado de enlace se acorta a `clamp(52px, 7vh, 80px)` y baja a 26 % de opacidad para no velar la foto.
- **S211.** Reglas 5, 18, 19 y 20 de `AGENTS.md` reescritas; `apps/web/README.md` actualizado (estructura, sección por sección, responsive).
- **L110 — verificación.** `npm run lint` limpio · `npm test` 75/75 · `npm run build:e2e` OK · `npx playwright test` 159/162 en la primera pasada (los 3 fallos eran un `boundingBox().bottom` inexistente, corregido) · capturas en claro/oscuro, escritorio y móvil: logo, botones y salón en la primera pantalla.
