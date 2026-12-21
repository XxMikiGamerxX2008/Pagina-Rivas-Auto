# Concesionaria Rivas Auto — sitio web (`apps/web`)

> Este README describe **solo el sitio público**. El panel de stock vive en `apps/admin/` y la
> documentación compartida en `docs/`. Para el índice general del repositorio, ver
> [`README.md`](../../README.md).

Sitio estático de **Concesionaria Rivas Auto**, concesionaria de **autos** en Gualeguaychú, Entre Ríos
(25 de Mayo 1370). Publica el catálogo con fichas técnicas, un mapa interactivo y un único canal de
contacto directo: WhatsApp.

El sitio vende **solo autos**: no hay motos, no hay carrito ni pago online, y no se publican precios
(cada unidad se cotiza en el salón).

---

## Requisitos

| Herramienta | Versión | Para qué |
| --- | --- | --- |
| Node.js | 20 o superior (probado con 24) | Desarrollo, build y tests |
| npm | 10 o superior (viene con Node) | Gestión de dependencias |
| Python 3 + Pillow | Solo si vas a regenerar imágenes | `npm run images` |

No hacen falta variables de entorno ni claves de API. El mapa corre sobre OpenStreetMap y el
contacto va por WhatsApp.

## Cómo ejecutarlo en tu máquina

### 1. Traer el proyecto e instalar dependencias

```bash
git clone git@github.com:equipo-dnlabs/Pagina-Concesionaria.git
cd Pagina-Concesionaria/apps/web
npm ci
```

`npm ci` instala exactamente lo que dice `apps/web/package-lock.json`. Si preferís actualizar
versiones compatibles, usá `npm install`. La raíz del repositorio **no tiene dependencias**: es solo
un orquestador. Si trabajás en los dos proyectos, instalá también en `apps/admin`.

Desde la raíz podés usar `npm run dev:web`, `npm run build:web`, `npm run test:web`,
`npm run verify:web`, etc. Los comandos de este README se ejecutan dentro de `apps/web/`.

### 2. Levantar el servidor de desarrollo

```bash
npm run dev
```

Abrí **http://localhost:4310**. Vite recarga el navegador solo cuando guardás cambios. Si el puerto
está ocupado, toma el siguiente libre y lo muestra en la terminal.

### 3. Ver el build de producción

```bash
npm run build     # genera dist/
npm run preview   # sirve dist/ en http://localhost:4311
```

Usá esta instancia para revisar el resultado final: es la misma que usan los tests end-to-end.

### 4. Correr los tests

```bash
npm test                          # unitarios (Vitest), no necesitan build
npx playwright install chromium   # solo la primera vez en tu máquina
npm run build && npm run test:e2e # end-to-end (Playwright)
```

Los tests end-to-end corren contra `dist/`, así que **hay que compilar antes**. Si no, prueban un
build viejo y fallan sin motivo aparente. Para encadenar todo:

```bash
npm run verify
```

## Problemas frecuentes

| Síntoma | Causa y solución |
| --- | --- |
| `EADDRINUSE` al arrancar | El puerto 4310 u 4311 está ocupado. Vite elige otro libre; mirá la URL que imprime en la terminal. |
| Los tests e2e fallan en cosas ya resueltas | `dist/` desactualizado. Corré `npm run build` antes de `npm run test:e2e`. |
| `Executable doesn't exist` en Playwright | Faltan los navegadores: `npx playwright install chromium`. |
| `npm run images` falla con `No module named PIL` | Instalá Pillow: `python3 -m pip install --user pillow`. |
| Las fuentes se ven distintas | Roboto se sirve desde `public/fonts/roboto-latin-var.woff2`. Verificá que ese `.woff2` esté presente. |
| El mapa queda en el recuadro con la leyenda | No llegaron las tiles de OpenStreetMap. Revisá la conexión; el fallback con los enlaces queda visible a propósito. |

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo en el puerto 4310 |
| `npm run build` | Build de producción en `dist/` |
| `npm run preview` | Sirve `dist/` en el puerto 4311 |
| `npm run lint` | ESLint sobre `apps/web` (el panel tiene su propio config) |
| `npm test` | Tests unitarios |
| `npm run test:watch` | Unitarios en modo watch |
| `npm run test:e2e` | Tests end-to-end (requiere build previo) |
| `npm run verify` | Lint, unitarios, build y e2e en orden |
| `npm run images` | Regenera los WebP desde `assets-src/` |

---

## Alcance

| Incluye | No incluye |
| --- | --- |
| Catálogo de autos con filtros por categoría | Backend, base de datos o API propia |
| Ficha técnica por vehículo | Carrito de compra o pago online |
| Mapa interactivo de la ubicación | Formulario de correo o envío por email |
| Contacto por WhatsApp con mensaje predefinido | Panel de administración (vive en una app aparte) |
| Tres paletas de acento y modo claro/oscuro | Publicación de precios |

Es una aplicación de una sola página: `index.html` más módulos ES, sin framework. La navegación es
un hash router (`#/`, `#/vehiculo/:id`, `#/legal/:slug`) y el menú navega a secciones de la home
(`#catalogo`, `#nosotros`, `#contacto`, `#ubicacion`), así que el resultado se
publica en cualquier hosting estático.

## Tecnologías usadas

| Tecnología | Versión | Para qué |
| --- | --- | --- |
| Node.js | 20 o superior | Entorno de desarrollo y build |
| Vite | 6.4 | Servidor de desarrollo, bundler y build estático |
| JavaScript (ES modules) | ES2022 | Toda la lógica del sitio, sin framework |
| HTML5 | — | Markup semántico, `<dialog>`, `IntersectionObserver`, `srcset` |
| CSS moderno | — | Custom properties, Grid, `clamp()`, `:has()`, media queries |
| GSAP | 3.15 | Secuencia de entrada de la bienvenida |
| Leaflet | 1.9 | Mapa interactivo |
| OpenStreetMap | tiles raster | Cartografía del mapa y su atribución |
| Google Maps | enlace profundo | Solo para el botón "Cómo llegar" |
| Vitest | 2.1 | Tests unitarios |
| Playwright | 1.65 | Tests end-to-end en tres viewports |
| ESLint | 9 | Reglas de calidad y estilo |
| Pillow (Python) | 10 | Conversión de imágenes a WebP |

Sin framework de UI, sin backend, sin base de datos y sin variables de entorno. El resultado del
build son archivos estáticos que se publican tal cual.

## Estructura

```text
index.html                 markup único del sitio
src/css/variables.css      tokens, @font-face y los ejes de tema
src/css/components.css     botones, chips, tarjetas, modales, dock de temas
src/css/layout.css         reset, contenedores, navegación, secciones, responsive
src/css/intro.css          escenario de bienvenida y su fundido al salón
src/js/main.js             punto de entrada; inicializa cada módulo
src/js/catalog.js          datos del catálogo, filtros, tarjetas, promo y skeleton
src/js/data/vehicles.js    fuente del catálogo: estática o Supabase (fetch a PostgREST)
src/js/categories.js       categorías derivadas del catálogo
src/js/vehicle-page.js     ficha técnica y galería
src/js/contact-dialog.js   diálogo que pide nombre y vehículo antes de WhatsApp
src/js/whatsapp.js         número, mensajes y armado de enlaces
src/js/maps.js             OpenStreetMap con Leaflet, marcador y enlaces a Google Maps
src/js/intro.js            destello del logo y entrada de la bienvenida
src/js/router.js           hash router
src/js/theme-switcher.js   acento y modo, persistidos en localStorage
src/js/tilt.js             inclinación 3D con pointer events
assets-src/                fuentes de imagen de alta calidad (no se sirven)
public/img/                WebP optimizados y créditos de las fotos
public/fonts/              subset latino de Roboto (archivo variable)
scripts/                   pipeline de imágenes y descarga de fotos
tests/e2e/                 suite Playwright
src/tests/                 suite Vitest
odd/tasks/                 especificación y bitácora del proyecto
```

## El sitio, sección por sección

1. **Bienvenida.** Los botones de sección arriba, el logo con su destello metálico en el medio y,
   debajo, el salón. Es la primera sección de la página, no una pantalla bloqueante: se puede
   scrollear y el escenario se funde con la foto del salón.
2. **Salón de exposición.** Portada con la foto del local.
3. **Catálogo.** Nueve unidades reales, chips por categoría y tarjeta de financiación.
4. **Ficha técnica.** Especificaciones, precio a consultar y CTA de WhatsApp con el modelo precargado.
5. **Ubicación.** Mapa OpenStreetMap con marcador y botón "Cómo llegar".
6. **Hablemos.** Panel con WhatsApp, teléfono, email y horarios.
7. **Footer.** Navegación, legales, redes y créditos de las fotografías.

## Catálogo

El catálogo se alimenta únicamente del stock publicado en Supabase: `src/js/data/vehicles.js`
lee por PostgREST con la `anon`. Sin credenciales o sin red **no** se muestran vehículos de
ejemplo: el catálogo conserva sus skeletons y luego muestra un error. Cada vehículo llega con
esta forma:

```js
{
  id: "volkswagen-amarok",   // slug de la ruta #/vehiculo/:id
  name: "Volkswagen Amarok",
  type: "auto",
  category: "Pickup",
  badge: "0 km",
  price: null,               // null muestra "Consultar precio"
  poster: "…/volkswagen-amarok-1200.webp",
  image: "…/volkswagen-amarok-1200.webp",
  year: "2025",
  km: "27.500 km",
  version: "Comfort 180HP AT",
  specs: { Marca, Modelo, Versión, Año, Kilómetros, Financiación, Garantía },
}
```

Reglas de contenido:

- **El precio es privado.** La API pública no devuelve `vehicles.price` (grant por columnas en la migración `006`). La interfaz muestra "Consultar precio" y solo el panel autenticado ve la cifra.
- **Fotos.** La web prefiere `image_url` (portada subida desde el panel al bucket `vehicle-photos`) y usa `photos` para el resto de la galería de la ficha. Sin URL usa `/img/ig/stock/<slug>-1200.webp`; sin slug muestra arte SVG. Las fotos locales siguen pasando por `npm run images` y toda foto local necesita su entrada en `public/img/ig/stock/credits.json`.
- **Probar contra Supabase sin Postgres local:** copiá `.env.example` a `.env`, completá `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (clave pública, nunca `service_role`), reconstruí (`npm run build` para `preview`) y corré `npm run check:supabase` para validar lectura `status=available`, fotos y categorías.

### Respaldo local de emergencia

Si Supabase no responde (sin `.env`, red caída o error de la API), la web intenta
`public/data/vehicles-fallback.json` antes de mostrar el error. Es una foto del
stock disponible para que la página se pueda ver en una demo o ante una caída;
no reemplaza a la base. Se regenera a mano con el endpoint de PostgREST:

```bash
curl "$VITE_SUPABASE_URL/rest/v1/vehicles?select=id,brand,model,version,year,mileage,category,slug,image_url,photos,status&status=eq.available&order=created_at.desc,id.asc" \
  -H "apikey: $VITE_SUPABASE_ANON_KEY" > public/data/vehicles-fallback.json
```

Las filas tienen la misma forma que PostgREST, así que `mapVehicleRow` las procesa
igual que las de la base.

## Imágenes y tipografías

Las originales no se sirven: viven en `assets-src/` y `npm run images` las convierte a WebP en
`public/img/`.

| Uso | Archivo | Ancho |
| --- | --- | --- |
| Tarjetas del catálogo | `img/ig/stock/<slug>-600.webp` | 600 px |
| Ficha técnica | `img/ig/stock/<slug>-1200.webp` | 1200 px |
| Silueta de respaldo | `img/silueta-auto.webp` | 800 px |
| Fondo del salón | `img/showroom-1200.webp` y `-800.webp` | 1200 / 800 px |
| Logo (máscara CSS) | `img/ig/rivas-logo-pro@2x.webp` | 796 px |
| Icono de pestaña | `favicon.svg` | vectorial |

El icono de la pestaña es un **SVG vectorial** trazado desde el lockup del cliente
(`assets-src/icono-rivas-super-pro.svg`): sin fondo, solo se pinta la marca, y el `fill` sigue
`prefers-color-scheme` para leerse igual en una barra de pestañas clara y en una oscura. Al ser
vectorial no se pixela a ningún tamaño. Se publica en `public/` con `npm run images`.

Las tarjetas usan `srcset` con los dos anchos, `loading="lazy"`, `decoding="async"` y dimensiones
explícitas. El script además limpia el matte semitransparente que traían los PNG del cliente.

Tipografías: **Roboto** autoalojada en `public/fonts/` y precargada, con un único archivo
variable que cubre los pesos 400, 500 y 700. La estética es de concesionaria: superficies planas,
esquinas rectas, blanco/negro/gris y un solo acento.

## Contacto por WhatsApp

No existe envío de correo ni API de email. Todo CTA abre el diálogo de `src/js/contact-dialog.js`,
que pide el nombre y deja elegir el vehículo. El mensaje empieza con el bloque de datos:

```text
Nombre: Ana Pérez
Vehículo de interés: Ford Territory

Hola! Quisiera recibir más información y el precio final.
```

El nombre se recuerda en `localStorage` (`rivas:contact-name`). El número está en
`src/js/whatsapp.js` (`WHATSAPP_NUMBER`). El botón flotante se oculta solo sobre la bienvenida,
mientras el logo grande está en pantalla; en el footer sigue visible. La vuelta al inicio vive en
la barra fija (logo pequeño a la izquierda) y en el footer: no hay burger, panel lateral ni
marca flotante que acompañe al scroll (se retiraron a pedido del cliente en 2026-12).

## Mapa

`src/js/maps.js` monta Leaflet sobre `https://tile.openstreetmap.org/{z}/{x}/{y}.png`. Sin clave de
API y sin SDK de Google.

- Centro en **-33.00984, -58.52526** (25 de Mayo 1370, verificado contra OpenStreetMap).
- Atribución "© OpenStreetMap" obligatoria y siempre visible.
- En modo oscuro las tiles se invierten por CSS; no hay una segunda fuente de tiles.
- Leaflet y su CSS se importan en diferido cuando la sección se acerca al viewport.
- "Cómo llegar" abre Google Maps con la **dirección postal** como destino, para que resuelva el
  listado del negocio.

## Diseño y temas

Dos ejes independientes sobre `<html>`, persistidos en `localStorage`:

| Eje | Atributo | Valores |
| --- | --- | --- |
| Acento | `data-accent` | `blue`, `red`, `gold` |
| Modo | `data-mode` | `dark`, `light` |

Colores, tipografías, radios y duraciones salen de tokens en `src/css/variables.css`. Ningún
componente repite un hex. El borde de las tarjetas sale de `--card-border-radius`.

El logo de Rivas Auto tiene un destello metálico que recorre la marca y se repite cada 15 segundos, tanto
en la bienvenida como en el footer (se desactiva con `prefers-reduced-motion`).

El conmutador de modo es un **botón chico a la derecha de la barra fija** (`.nav-mode`), con el ícono
del modo activo (luna en oscuro, sol en claro). El modo por defecto sigue al sistema
(`prefers-color-scheme`, aplicado antes del primer pintado) y la elección manual queda guardada en
`localStorage` (`ms-mode`). El dock inferior muestra las tres paletas de acento como swatches
circulares.

Al entrar, un **velo de carga** (`#load-veil`, `src/js/load-veil.js`) muestra el logo de Rivas Auto
brillando y se retira solo cuando la app arrancó; con `prefers-reduced-motion` o `?intro=0` no
aparece. El banner grande de la primera pantalla es la sección del salón con una
sola foto (la nocturna) que entra con un fundido de opacidad (`src/js/hero-banner.js`).

## Responsive y accesibilidad

- Un solo layout que se adapta de 320 px a 1920 px, sin scroll horizontal. En pantallas chicas la escala tipográfica y el ritmo de secciones se reducen con tokens.
- En móvil las categorías van en una **fila arriba** del catálogo y las fichas se muestran de **dos por fila**, con los botones a 44 px de alto para que se puedan tocar sin errar. La tarjeta de financiación mide exactamente lo mismo que la de un auto.
- La bienvenida móvil apila los botones de sección (dos columnas), el logo y la leyenda, sin atrapar el scroll.
- Targets táctiles de 44 px con `pointer: coarse`.
- Foco visible, `label` por campo, `aria-invalid` y `aria-describedby` en errores.
- Modales con `<dialog>` nativo y cierre por Escape, botón y clic en el fondo.
- `prefers-reduced-motion` desactiva el destello y los fundidos; el script del `<head>` oculta la
  bienvenida antes del primer pintado para no mover el layout.

## Rendimiento

Medido en móvil con Slow 4G y CPU 4× más lenta:

| Métrica | Valor |
| --- | --- |
| Peso de la primera carga | ~313 KB |
| FCP | ~0,9 s |
| LCP | ~1,4 s |
| CLS | 0,05 (0 en red rápida) |

- WebP en dos anchos con `srcset`; `public/img` pasó de 25 MB a menos de 2 MB.
- Fuentes propias en WOFF2 con `preload`: dos archivos en lugar de ocho.
- Leaflet en un chunk aparte, cargado por `IntersectionObserver`.
- Skeleton estático en el HTML del catálogo: reserva la altura y evita saltos.
- Fundido de 320 ms al cargar cada foto, con la caja ya reservada.

## Convenciones de código

- Nada de lógica en el HTML: los módulos de `src/js/` manejan el DOM.
- Nunca insertar datos con `innerHTML`; usar `textContent` o `createElement`.
- El orden del CSS importa: `variables` → `components` → `layout` → `intro`. Si se invierte, las
  reglas responsive pierden la cascada.
- Los commits siguen Conventional Commits y no llevan atribución de IA.
- Cada cambio de comportamiento se acompaña de su test.

## Tests

| Suite | Comando | Casos |
| --- | --- | --- |
| Unitarios (Vitest) | `npm test` | 33 |
| End-to-end (Playwright) | `npm run test:e2e` | 138, sobre tres viewports |

Cubren router, temas, enlaces y mensajes de WhatsApp, catálogo y filtros, ficha técnica, diálogo de
contacto, mapa diferido y bienvenida.

## Despliegue

`npm run build` genera `dist/`, un sitio estático sin dependencias de servidor: no hay funciones
serverless y alcanza con publicar esa carpeta.

Las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` son opcionales y se inyectan en build.
Vacías, el sitio usa el catálogo estático. Completas, lee el stock publicado desde Supabase con la
clave `anon`: es pública por diseño y la protección son las políticas RLS. La `service_role` nunca
entra a este bundle.

`VITE_SITE_URL` es el dominio público sin barra final (`https://rivasautos.com.ar`). Se usa para la
vista previa de los enlaces (`og:image`, imagen de 1200×630 en `public/img/og-rivas.jpg`) y para
generar `sitemap.xml` en el build. Vacía, la imagen se sirve con ruta relativa y no se genera
sitemap: nunca se publica un dominio inventado.

## Créditos

- Mapa: datos de **OpenStreetMap** (ODbL) y librería **Leaflet** (BSD-2-Clause).
- Fotografías de vehículos: Wikimedia Commons, licencias CC BY, CC BY-SA y CC0. La atribución
  completa está en `public/img/ig/stock/credits.json` y se enlaza desde el footer.
- Tipografías: **Roboto** bajo Apache License 2.0.
- Operación digital: **D&N Labs**.
