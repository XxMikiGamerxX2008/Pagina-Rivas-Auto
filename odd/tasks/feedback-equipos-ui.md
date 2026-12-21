# Feedback del equipo — mejoras UI de la web pública

Batch de correcciones y mejoras pedidas por los compañeros del cliente
(banner, intro, nav, catálogo, tema, financiación, panel). Todo dentro de
`apps/web` salvo T9 (`apps/admin`). Base: `odd/tasks/concesionaria-premium.md`.

## Specs

Los textos entre comillas son pedidos textuales del cliente (2026-12-10).

- S1: "cambiar el banner principal por la foto a continuación" — foto nocturna
  del salón ESKINA (frente rojo iluminado, logo celeste). El archivo lo guarda
  el usuario en `apps/web/assets-src/` (pendiente al crear este documento);
  pasa por `scripts/optimize-images.py` y reemplaza el fondo/primera slide.
- S2: "cambia el titulo principal por \"Encontrá tu próximo vehículo en Eskina\""
- S3: "que la transicion entre banners sea mas fluida"
- S4: "poner imagenes que entren en la resolucion del banner"
- S5: "sacar la opcion entre colores, solo dejarlo en azul"
- S6: "cuando tocas los hipervinculos (nosotros, catalogo, etc) no tiene una
  animacion de slide y aparte que se 'buguea' el marcador de la seccion que
  estas, dejando siempre en catalogo"
- S7: "no esta la animacion de eskina al ingresar a la pagina"
- S8: "meter una aparición progresiva del título, botones y elementos del banner"
- S9: "que el banner tenga una proporcion específica para celulares, evitando
  que el logo o el texto queden cortados"
- S10: "adaptar las fotos a los catalogos, o que el catalogo mismo lo haga"
- S11: "tambien aclarar cuando vayan a subir la foto las proporciones que
  tienen que usar en la camara para que salga bien" (panel admin)
- S12: "meterle alguna animacion sutil al filtro del catalogo que puede ver el
  cliente, se siente incomodo de usar"
- S13: "añadir 'nuevos ingresos' antes del catalogo principal como un carrusel
  con estas cosas: que el cuadrado principal resalte sutilmente, tengan poco
  espacio entre cuadrado y cuadrado, que sean de marcos delicados, que éste
  carrucel se mueva con una transicion no tan rapida y que sea suave, que el
  total de autos que aparezcan sean los ultimos 5 en ingresar a la concesionaria
  (que se guie por fecha ingreso), que cuente tambien con flechas al costado
  del carrucel para poder pasar mas rapido de cuadrado."
- S14: "mas botones para contacto" — decidido con el usuario: CTAs de
  WhatsApp/contacto al pie de las secciones Nosotros y Ubicación.
- S15: "el logo no se le aplico el cambio de 'estar en el medio del nav y
  cuando bajes se mueve para el costado'"
- S16: "cambiar la estetica de la tarjeta de financiación, quizás por un
  carrusel o algo mas estetico" — decidido con el usuario: carrusel de planes.
- S17: "el boton de ver catalogo completo en el banner (no creo que un boton
  blanco en una imagen de fondo blanca sea coherente), ademas al tocarlo no te
  abre el catalogo completo te redirecciona al catalogo"
- S18: "definir mejor donde empieza el catalogo, parte del banner se puede ver
  al tocar el boton del catalogo"
- S19: "borrar lo que esta a la derecha de modelos disponibles (centrar modelos
  disponibles aprovechando el espacio y agrandar catalogo 2026)"
- S20: "que toda la informacion de un catalogo sea un hipervinculo, ya que al
  tocar ficha tecnica o la foto, nomas te manda a la ficha, cuando al tocar
  nombre selecciona el label"
- S21: "arreglar los bugs visuales de los botones"
- S22: "haz algo par que todas las imagenes esten en webp tambien asi la
  pagina funciona mejor" — auditar todo lo que se sirve desde
  `apps/web/public/` y convertir a WebP lo que quede en JPG/PNG (el favicon
  SVG y el OG para redes se exceptúan); fuentes de `assets-src/` pasan por
  `scripts/optimize-images.py`.
- S25: "En esa parte lo que se suponia que pasase es que el logo de Eskina
  grande se vaya a la izquierda al bajar, no tiene que haber dos logos a la
  vez" — con captura de la bienvenida: la marca chica de la barra no debe
  verse mientras el logo grande está en pantalla; al bajar, la marca aparece
  corriendose a la izquierda. (Corrige la interpretación de S15; regla 7
  reescrita en consecuencia.)
- S26: "la parte de nuevos ingresos no te deja volver al desplazarla mucho y
  te deja desplazarla mas alla del limte" — el arrastre del carrusel de
  novedades no permite volver atrás y se pasa del límite.
- S27: "tambien deja solo la primera imagen del banner, que aparezca con una
  animacion de opacidad" — el banner deja de rotar: única imagen (la nocturna)
  con fundido de opacidad al cargar; sin slides, flechas ni puntos.
- S24: "antes de terminar todo tambien chequea que no haya cambios bugs
  causados por distintas pantallas y demas ya que yo y mis amigos veiamos
  cosas diferentes en cada pc" — verificación cruzada de consistencia visual
  y funcional entre viewports (320/375/414/768/1024/1366/1440/1920), navegadores
  (Chromium, Firefox, WebKit si están instalados), modo claro/oscuro y
  prefers-reduced-motion, corrigiendo lo que rompa.
- S23: "tambien mejora como se ve en celular" — pasada general de pulido
  responsive de la web pública (espaciados, tamaños, solapamientos), además de
  la proporción móvil del banner de S9.

## Tasks

- T1 (S6, S15, S18) — Nav: marcador de sección activa por scroll (scroll-spy,
  incluye contacto/ubicación), animación de slide suave al navegar, logo
  centrado en el nav arriba que pasa al costado al scrollear, `scroll-margin-top`
  en secciones para que el banner no se asome al saltar. Route: writer-web.
  Commit: feat(web): scroll-spy nav, centered brand and anchor offsets
- T2 (S7, S8) — Animación de entrada: la intro de Eskina queda tapada por el
  velo de carga (velo se retira recién después del fetch de stock); coordinar
  velo→intro en `intro.js`/`load-veil.js`/`intro.css`. La aparición progresiva
  del título/botones del banner (S8) la ejecuta T3, que comparte esos archivos
  (hero-banner/layout/index) y evita el solapamiento. Route: writer-web. Commit: feat(web): intro plays after load veil and banner reveals progressively
- T3 (S1, S2, S3, S4, S8, S9, S17) — Banner nuevo: foto nocturna del salón (espera
  archivo en `apps/web/assets-src/`), título "Encontrá tu próximo vehículo en
  Eskina", transición más fluida, imágenes a resolución del banner, proporción
  propia en móvil sin recortar logo/texto, botón VER CATÁLOGO COMPLETO legible
  y que lleve al inicio real del catálogo. Route: writer-web. BLOQUEADA: falta
  el archivo de la foto. Commit: feat(web): night showroom banner and copy
- T4 (S10, S12, S19, S20) — Catálogo: head centrado sin columna derecha
  (eyebrow "Catálogo 2026" más grande), tarjeta entera como hipervínculo a la
  ficha, animación sutil del filtro, fotos remotas adaptadas (object-fit /
  fallback sin srcset). Route: writer-web. Commit: feat(web): catalog head, whole-card link, subtle filter motion
- T5 (S13) — Carrusel "Nuevos ingresos" antes del catálogo: últimos 5 por
  fecha de ingreso (agregar `created_at` al select PostgREST y al mapper en
  `data/vehicles.js`; fallback local sin fecha usa el orden del array),
  resalte sutil del cuadrado principal, poco espacio, marcos delicados,
  transición suave no rápida, flechas a los costados. Route: writer-web.
  Commit: feat(web): new arrivals carousel of last five vehicles
- T6 (S16) — Financiación: reemplazar la tarjeta promo por un carrusel de
  planes (12/18/24 cuotas) con marcos delicados y flechas, coherente con T5.
  Route: writer-web. Commit: feat(web): financing plans carousel
- T7 (S5) — Tema: solo azul; quitar dock de acentos, acento fijo blue
  (ignorar `ms-accent` guardado), actualizar tests unitarios y e2e. Prepaint
  inline y `data-accent` inicial pasan a blue. Route: writer-web. Commit:
  feat(web): lock accent to blue and remove theme dock
- T8 (S14, S21) — Botones y CTAs: arreglar bugs visuales (texto transparente
  sin fallback `-webkit-text-stroke`, hover ilegible, sin `:focus-visible`,
  flash de `:active` en superficies oscuras), y sumar CTAs de WhatsApp/contacto
  al pie de Nosotros y Ubicación. Route: writer-web. Commit: feat(web): fix button states and add contact CTAs
- T9 (S11) — Panel admin: aclarar en la subida de fotos las proporciones
  recomendadas de cámara (apaisada 4:3 o 16:9, sujeto centrado; el pipeline
  convierte a WebP máx. 1600 px) en `VehicleForm.tsx` y hint en `PhotoCell.tsx`.
  Route: writer-admin. Commit: feat(admin): recommend camera proportions when uploading photos
- T10 (S22) — WebP en todo el sitio: auditar `apps/web/public/` y el HTML/CSS/JS
  en busca de imágenes servidas en JPG/PNG, convertirlas por el pipeline de
  imágenes y actualizar referencias; dejar el OG y el favicon como únicas
  excepciones. Route: writer-images (solo `scripts/optimize-images.py`,
  `assets-src/`, `public/img/` y referencias puntuales). Commit:
  feat(web): serve every site image as webp
- T12 (S24) — Consistencia entre pantallas y navegadores: pasada de
  verificación + corrección sobre el sitio terminado (después de T11):
  banners, nav, carruseles, catálogo, modales y footer en los viewports
  320–1920 px, en Chromium/Firefox/WebKit, ambos modos y reduced-motion.
  Route: writer-web. Commit: fix(web): cross-viewport and cross-browser consistency
- T11 (S23) — Pulido móvil: revisar la web en viewport ≤600 px y corregir
  espaciados, solapamientos y tamaños (sin tocar la proporción móvil del
  banner, que es T3). Route: writer-web. Depende de T1–T8 para no pisar CSS.
  Commit: feat(web): mobile polish pass

- T13 (S25) — Logo del nav: sobre la bienvenida la marca chica queda oculta
  (links centrados como grupo único, slot cerrado); al pasar la bienvenida la
  marca aparece deslizándose a la izquierda; e2e reescrito al nuevo estado.
  Route: writer-web. Commit: fix(web): single logo over the welcome, mark slides in after
- T14 (S26) — Carrusel de novedades: arrastre/toque con tope en ambos extremos
  (sin pasarse del límite) y poder volver atrás al deslizar; snap al asentar.
  Route: writer-web. Commit: fix(web): clamp new arrivals drag at both ends

- T15 (S27) — Banner estático con fundido: una sola imagen, fade-in de
  opacidad al cargar (respetando reduced-motion), retirar carrusel, flechas,
  dots y Ken Burns del hero-banner y su CSS muerto; actualizar e2e.
  Route: writer-web. Depende de T13 (index.html/layout.css). Commit:
  feat(web): static banner with opacity fade-in

## Log

- L1 (pedido original, textual): "Hay varios cambios que tengo que realizar a
  peticion de mis compañeros, en caso de dudar preguntame:" seguido de la lista
  de S1–S21 (verbatim arriba) y la foto nocturna del salón adjunta en el chat.
- L2 (decisiones del usuario, 2026-12-10): la foto del banner la guarda él en
  `apps/web/assets-src/`; los CTAs de contacto extra van en Nosotros y
  Ubicación; la tarjeta de financiación se reemplaza por un carrusel de planes.
- L4 (ampliación del pedido, 2026-12-10): "haz algo par que todas las imagenes
  esten en webp tambien asi la pagina funciona mejor, tambien mejora como se
  ve en celular." → S22–S23, T10–T11.
- L7 (cierre del lote, 2026-12-11): feedback posterior a la entrega —
  S25 (logo único sobre la bienvenida, la marca se desliza a la izquierda al
  bajar, `0bd481a`), S26 (arrastre de novedades con tope y retorno + bug de
  geometría del carrusel de financiación a ancos chicos, `a876dca`),
  S27 (banner estático con fundido de opacidad, sin carrusel) y S28 (sin
  "Consultar precio" en las cards, solo ficha). Suite final: 148 unitarios y
  198 e2e en verde (375/768/1440). El writer de T12 fue detenido a pedido del
  usuario y sus 4 fixes parciales quedaron verificados y commiteados (`3e7d57f`).
  Máquina: la lentitud de agentes responde a hardware (i5-6200U, 8 GB RAM al
  79%, disco al 94%); correr de a un writer por vez.
- L6 (hallazgos de T10, 2026-12-10): (a) 4 fotos del catálogo servidas desde
  public/ no tienen entrada en credits.json (chevrolet-spin, citroen-c4,
  ford-ecosport, ford-territory) — se pide al cliente los datos de licencia;
  (b) `npm run images` roto por el shim de `python3` sin Pillow: T3 debe
  incluir el fix de package.json (usar `python`); (c) AGENTS.md documentaba
  showroom-1200/-800.webp inexistentes (corregido por el padre); (d)
  assets-src/showroom.jpg queda como fuente huérfana sin publicar.
- L5 (registro de slices, 2026-12-10): la rama rediseño acumula ~1500 líneas
  authoradas respecto de origin/main en 8 commits — por encima del slice de
  ~400 líneas. Al publicar, elegir forma de entrega (PR encadenados o slice
  único) protegiendo la carga de revisión.
- L3: exploración mapeó los puntos calientes: `hero-banner.js:13-148`,
  `intro.js`/`load-veil.js` (velo tapa la intro, `main.js:118-122,339-341`),
  marcador de nav solo en `main.js:31-41` (contacto/ubicación nunca activos),
  promo card `catalog.js:129-161`, dock `index.html:549-568`,
  `theme-switcher.js:11-38`, upload `VehicleForm.tsx:501-513`,
  bugs de botones `components.css:61-117` y `layout.css:1210-1221`.
