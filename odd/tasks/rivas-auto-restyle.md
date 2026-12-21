# Rivas Auto — restyling dark aero del sitio (maqueta base Eskina)

Adaptación de la maqueta del sitio de Eskina (`apps/web`) a la identidad de
Rivas Auto, para mostrarla a la concesionaria. Repo nuevo:
`XxMikiGamerxX2008/Pagina-Rivas-Auto`.

## Specs

- **S7 (ronda 2, Prompt Maestro).** Rediseño fiel a las fuentes visuales
  `Rivas autos esquema.png`, `rivasauto.jpg` y `Rivas autos fotos de autos.png`
  (verificadas directamente en `Imagenes/`): paleta verde neón `#29C425`,
  oliva `#355E3B`, negro `#121212`, antracita `#383D39` y plata `#C0C4C1`;
  badge circular de logo con micro-malla hexagonal y aro verde; `RIVAS` en
  verde + `AUTO` en blanco, tipografía itálica bold; franja diagonal neón en
  las tarjetas; badge de precio con aro verde; pastillas blancas de
  especificaciones y contacto; barra de ubicación verde a todo el ancho; panal
  hexagonal en la barra de navegación.
- **S8 (ronda 2).** El badge de precio en tarjeta reemplaza la decisión de
  Eskina de ocultar el precio (S28 de `concesionaria-premium.md`): se muestra
  solo cuando la unidad tiene precio; sin precio no hay placeholder.

- **S1.** «quiero cambiar la estetica de la pagina para que se adapte a esta
  concesionaria. Es para Rivas Auto, el instagram es "rivas_auto" en instagram»
  — la marca del sitio pasa a ser **RIVAS AUTO** (nombre, logo, meta, OG).
- **S2.** «la estetica que es algo así como dark aero con texturas de fibra de
  carbono negro en algunas imagenes y demás» — look oscuro tipo aero/garage,
  con textura de fibra de carbono negro aplicada por CSS en hero, footer y
  superficies destacadas.
- **S3.** «Colores predominantes negro y verde» — paleta negra dominante con
  acento verde de marca; el modo oscuro es el default del sitio.
- **S4.** «toma de referencia imagenes de stock e ilustrativas de
  concesionarias» — imágenes ilustrativas (hero/banners) de ambiente
  concesionaria/tuning, libres de usar; las fotos reales del stock quedan
  como placeholders del catálogo.
- **S5.** Datos de contacto según el IG `@rivas_auto`: Usados, 0KM y
  consignaciones; teléfonos 3446 349774 y 3446 505101; dirección Primera Junta
  1022, Gualeguaychú, Entre Ríos.
- **S6.** Base del trabajo: commit `f027917` de
  `equipo-dnlabs/Pagina-Concesionaria` (main de Eskina), historial propio en el
  repo nuevo.

## Tasks

- T1 (S2, S3) — variables.css: acento verde, superficies negro carbón, textura
  de fibra de carbono como token CSS.
- T2 (S1, S3) — index.html + theme-switcher: acento `green`, modo `dark`
  default, título y metas RIVAS AUTO; tests de tema actualizados.
- T3 (S1, S5) — rebranding de cadenas: Eskina → Rivas Auto en JS/CSS;
  contacto, teléfonos y dirección.
- T4 (S2) — logo SVG de Rivas Auto con acabado metal/carbono + favicon.
- T5 (S2, S4) — hero y secciones con textura carbono; imágenes de ambiente
  ilustrativas.
- T6 (all) — verificación visual en el navegador, suite de tests, commit y push.

## Log

- L1. «pefeto caballedo, mirá yo tengo que hoy mostrarle una pagina a una
  concesionaria parecida, y quiero cambiar la estetica de la pagina para que
  se adapte a esta concesionaria. Es para Rivas Auto, el instagram es
  "rivas_auto" en instagram, fijate la estetica que es algo así como dark aero
  con texturas de fibra de carbono negro en algunas imagenes y demás, toma de
  maqueta la pagina de Eskina, crea un repo en mi cuenta de github y edita la
  pagina de Eskina para que se vea como la de rivas auto. Colores
  predominantes negro y verde, toma de referencia imagenes de stock e
  ilustrativas de concesionarias»
- L2. El sitio de Eskina ya trae un sistema de tokens `[data-accent]` /
  `[data-mode]`; el acento estaba bloqueado a azul por decisión de producto
  (S5 de Eskina) con tests que lo fijan. En este fork se reemplaza por verde.
- L3. Datos verificados: Rivas Auto, Primera Junta 1022, Gualeguaychú;
  teléfonos del IG bio 3446 349774 / 3446 505101; multimarca, usados, 0KM y
  consignaciones.
- L4 (ronda 2). El usuario trajo el «Prompt Maestro de Rediseño Agéntico» con
  el análisis de las tres fuentes visuales; se validó el análisis mirando las
  imágenes directamente y se implementó como segunda ronda de specs (S7, S8).
  Las fotos del catálogo son rectangulares (no recortes), así que la franja
  diagonal neón se aplica translúcida por encima de la foto.
- L5 (ronda 3). «optimizala, quitá el dibujo que hiciste a mano del auto en la
  sección de 'Encontra tu proximo vehiculo en rivas auto' y deja el fondo,
  además de quitar la pequeña etiqueta que dice 'salon de exposición de
  noche'. En la sección de nosotros quitá la foto blurreada de eskina y deja
  una el fondo negro de la pagina» + «en las especificaciones de los autos
  cambia las esquinas circulares por esquinas rectas»: banner sin silueta ni
  chip recortado ni pie de foto; Nosotros sobre el negro puro; pastillas de
  specs y contacto con esquinas rectas.
- L6 (ronda 4, prompt de refactorización). «Eliminar por completo el
  marco/emblem circular» → logo tipográfico horizontal con dos líneas finas
  (RIVAS con degradado verde→blanco, AUTO blanco), estático, sin barridos;
  «Eliminar todos los números de teléfono anteriores» → número único oficial
  5493446368052 (+54 9 3446 36-8052) en WhatsApp, tel: y pastillas;
  «Eliminar la franja o diagonal verde neón» de las tarjetas; grilla
  `auto-fit, minmax(280px, 1fr)` y pastillas envolventes <400px.
- L7 (decisión de excepción, ronda 4). El menú hamburguesa móvil del prompt no
  se implementó: la barra fija ya colapsa en mobile con todos los destinos
  visibles y táctiles (decisión de producto original: «Sin burger ni panel
  lateral»). Si Rivas pide hamburguesa explícitamente, se abre una tarea.
- L8 (ronda 5, prompt de ajustes finales). Gradiente de «RIVAS» invertido a
  verde oscuro → verde neón (`#1E4620 → #29C425`); franja de ubicación de las
  tarjetas eliminada por completo; sección Hablemos con hipervínculos a
  Instagram (`@rivas_auto`) y Facebook (`facebook.com/rivasauto`) con íconos
  vectoriales verdes y hover blanco.
- L9 (ronda 6, ajuste cromático). Degradado de «RIVAS» corregido a blanco →
  verde neón (`#FFFFFF → #29C425`, 180deg); resto del logo sin cambios.
- L10 (ronda 7, fondo del hero). «Aquí tienes ... rivasautos.webp esta es la
  dirección de la imagen correcta, ignorá por completo la anterior imagen»:
  el banner SVG dibujado a mano se reemplaza por la foto nocturna real del
  salón (`Imagenes/rivasautos.webp`, copiada a `public/img/rivasautos.webp`
  con variante 800w), como fondo exclusivo con overlay oscuro (0.55) para el
  contraste del texto; encuadre al 30% para dejar visible el cartel; OG image
  apunta a la foto real.
- L11 (ronda 8). «la imagen también debe abarcar el texto del logo "RIVAS
  AUTO" y las letras pequeñas. El primer vistazo que debe tener el usuario es
  el de la imagen con el texto y nada más (si incluyendo el nav y el texto)»:
  la bienvenida pasa a 100svh con la foto detrás del logo y la tagline
  (overlay 0.62), grupo centrado dentro de la primera pantalla; el nav fijo
  flota encima y oculta su marca mientras el intro está en pantalla. Además
  se repararon los selectores muertos `.intro__hero-logo` en `main.js`
  (IntersectionObserver) y `intro.js` (GSAP), roto desde la ronda 4.
- L12 (ronda 9, hero fullscreen unificado). La primera vista pasa a ser una
  sola sección de 100svh con `rivasautos.webp` de fondo: nav transparente
  con el logo tipográfico siempre visible, título «Encontrá tu próximo
  vehículo en Rivas Auto» centrado («Rivas Auto» en verde neón), tagline y
  CTA «VER CATÁLOGO COMPLETO»; la sección showroom independiente y el párrafo
  de copy se eliminan junto con `hero-banner.js` y su llamada. El observer de
  `main.js` ahora observa `.intro__title` (marca visible en el nav, float de
  WhatsApp recién al salir de la primera vista).
- L13 (ronda 10, título y specs + modo claro). Título del hero en exactamente
  2 renglones («Encontrá tu próximo vehículo» / «en Rivas Auto») con `<br>`;
  specs de las tarjetas como texto directo sin pastilla blanca (color del
  tema, separadores «·» de la base); verificación visual hecha por captura de
  la ventana real de Firefox del usuario (system screenshot), incluida la
  validación del modo claro: nav blanco translúcido, logo negro con degradado
  verde, tarjetas blancas con sombra suave, pastilla de contacto gris.
- L14 (ronda 11). «quita el fondo blanco del numero de telefono de las
  tarjetas ... y también quita la textura del nav, dejalo como un color
  solido correspondiente a si es tema claro u oscuro»: contacto de tarjeta
  como texto integrado (ícono verde + número, sin caja) y nav sin panal, con
  color sólido por tema. Verificado vía CLI `gentle-browser` (la herramienta
  browser de Pi tenía un defecto de serialización de parámetros del lado de
  este agente, no del sitio).
- L15 (ronda 12, logo adaptativo por superficie). El color de «AUTO» y el
  origen del degradado de «RIVAS» pasan a tokens (`--logo-auto-color`,
  `--logo-rivas-from`): blancos en oscuro, negros en claro, y **re-forzados a
  blanco dentro del footer** porque el footer es ancla negra en ambos temas
  (el override claro anterior los volvía negros sobre el footer negro).
- L16 (ronda 13, nav 2x en mobile). Navbar al doble en celulares (≤700px):
  dos filas — marca arriba con logo 1.5rem y líneas de 3px, links abajo a
  clamp(0.95rem, 3.4vw, 1.1rem) con objetivos táctiles de 48px, fila con wrap
  de seguridad para 320px, `--header-h` 6.75rem para el despeje del intro.
  Verificación de píxeles delegada al usuario (Firefox responsive mode),
  porque el navegador del app no ofrece viewport angosto.
