# Cambios de stock: dominio, ubicaciones, roles, estados y colores

Lista de cambios pedida por el cliente (2026-12). Dividida en base de datos,
panel de administración y web pública.

## Specs

- **S1** — «Agregar dominio para los vehículos listados»: columna `domain`
  (patente) en `vehicles`, editable en el panel.
- **S2** — «Si el auto es 0km que la opción de dominio sea opcional»: el campo
  dominio es obligatorio salvo para vehículos 0km.
- **S3** — «El VIN debe de ser obligatorio si el auto no tiene dominio»: si
  `domain` está vacío, `vin` es obligatorio.
- **S4** — «Quitar la etiqueta “Sucursales”. Cambiarlo por “Ubicación física”»
  con los valores: Agencia, Local Lavalle, Galpón, Agencia Litoral, Agencia
  Buenos Aires.
- **S5** — «Solo debe existir un panel de administrador» con dos rangos:
  operario (solo ve los vehículos listados) y administrador (realiza cambios
  en la lista de vehículos).
- **S6** — «Organizar la app web como se ve en el excel anteriormente
  utilizado»: reordenar columnas del panel según el Excel del cliente.
- **S7** — «Agregar los estados: Disponible / No disponible / Reservado», y
  para cada uno «Especificar en notas». NOTA (2026-12): las notas quedaron
  OPCIONALES (decisión temporal a revisar); el detalle por estado no se exige.
- **S8** — «Agregar columna “Fecha ingreso”»: fecha en que el vehículo fue
  listado.
- **S9** — Colores sobre “Fecha ingreso” según días listado y estado:
  blanco = nuevo ingreso; verde = vendido; amarillo = no está en el local
  (reparación o cambios); naranja = 30–90 días; rojo = más de 90 días.
- **S10** — Web: «No se debe mostrar dominio, VIN ni precio».
- **S11** — Web: «El usuario no debe de poder ver el estado del vehículo».
- **S12** — Web: «Debe de existir un banner grande al principio que muestre
  imagenes ilustrativas».
- **S13** — Web: «Que al entrar haya una animacion de carga».
- **S14** — Orden de columnas del panel según el Excel (2026-12): Marca,
  Modelo, Año, Color, KM, Valor (interno, solo panel), Dominio, Tipo,
  Titular, F. Ingreso, Ubicación Física, Estado (Publicado/Sin Publicar),
  Fecha.
- **S15** — Campo nuevo «Titular» (nombre del titular del vehículo).
- **S16** — «Estado» del panel = Publicado / Sin Publicar (publicación en la
  web), independiente del estado del vehículo (S7).

## Tasks

- T1 (S1,S2,S3) — Migración: `domain`, regla 0km, VIN obligatorio sin dominio; espejo en Zod. `risk: data (contraints)`.
- T2 (S4) — Migración: renombrar concepto sucursal → ubicación física y sembrar las 5 ubicaciones. `risk: data (migración)`.
- T3 (S5) — Roles en base: tabla de perfiles con rol, RLS operario (solo SELECT), admin (todo). `risk: security`.
- T4 (S14) — Reordenar columnas del panel según el Excel del cliente.
- T5 (S7) — Estados disponibles/no_disponible/reservado + notas opcionales por estado (decisión temporal a revisar).
- T6 (S8,S9) — Columna `fecha_ingreso` + lógica de colores en el panel.
- T7 (S10,S11) — Web: garantizar que dominio/VIN/precio/estado nunca se exponen (grants y render).
- T8 (S12) — Web: banner grande inicial con imágenes ilustrativas.
- T9 (S13) — Web: animación de carga al entrar.
- T10 (S15) — Campo «Titular» en la base y en el panel.
- T11 (S16) — Flag de publicación Publicado/Sin Publicar, separado del estado.

## Log

- L1 — «Revisa la pagina asi sabes bien como es y luego haz la lista de
  cambios que me han pedido: Base de datos: Agregar dominio para los
  vehículos listados… (lista completa del 2026-12, transcrita arriba en S1–S13)».
- L2 — El cliente mandó el Excel con el orden de columnas del panel (S14) y
  muestra campos que la base no tiene: Titular, Estado Publicado/Sin
  Publicar y una segunda Fecha. Decisiones tomadas: blanco = menos de 30
  días; «Vendido» es estado editable; 0km se detecta por kilometraje = 0.
- L3 — Ubicación física: solo los 5 valores fijos (Agencia, Local Lavalle,
  Galpón, Agencia Litoral, Agencia Buenos Aires). «Estado» del panel =
  Publicado/Sin Publicar (visible en web) y la segunda «Fecha» = fecha de
  publicación.
- L4 — Implementación completa (2026-12): migración `010` + seed; panel con
  orden del Excel, semáforo de Fecha ingreso, roles operario/admin, alta con
  dominio/VIN/titular/fechas; web con banner dentro del salón (la guarda e2e
  de adyacencia bienvenida/salón exige que el salón siga inmediatamente
  debajo: el banner va DENTRO de la sección showroom), velo de carga y
  endpoint sin estado. Verificación: typecheck+lint+116 tests admin ✓,
  lint+75 tests+build web ✓, e2e 162/162 ✓. Commits: e7ac471 (db),
  e75b4f9 (panel), 9da3830 (web), c643502 (docs) en la rama `rediseño`.
  Slice: 4.323 líneas en 4 commits — los PRs deben abrirse por unidad.
- L5 — «Saca el menu "sanguche" de la derecha arriba ya que ocasiona que lo
  unico que tiene son botones ya existentes, tambien no hagas que el logo de
  eskina pequeño te acompañe al bajar y pon una animacion de carga que sea el
  logo de eskina brillando.» Retirados: burger + panel lateral + marca
  flotante (navegación queda en la barra fija y el footer). El velo de carga
  ahora muestra el logo con destello en ciclo corto. Spec: rules 5 y 7 del
  AGENTS.md y README de la web actualizados; e2e reescrito para afirmar la
  ausencia del burger/panel/marca flotante.
- L6 — «Haz que este acorde a la estetica de la pagina la pagina de admin
  pero que siempre este en modo oscuro». El panel adopta la paleta Eskina
  (fondo #121212/#1b1b1b, rojo #c8102e, esquinas rectas, Roboto autoalojada,
  planos sin sombras, color-scheme: dark) con la grilla AG Grid alineada
  (selección/hover en rojo de marca). Sin conmutador de modo: oscuro siempre.
- L7 — Revisión del dueño (2026-12-08): (1) las notas pasan a OPCIONALES — se
  retira el check `vehicles_status_notes_required` de la migración 010, el
  espejo Zod y el del demo local; decisión TEMPORAL a revisar con el cliente.
  (2) Los roles en RLS se aceptan. (3) Se agregan los marcadores `TEMPORAL`
  (estado vendido editable) y `DECISIÓN A REVISAR` (conjunto de 5 ubicaciones)
  que faltaban en la migración 010.

- L7b — Lista del equipo (2026-12): «1- cambiar el nav de arriba, se ve muy
  tosco, capaz probar haciendolo transparente 2-poner animacion en el cambio
  de banners 3- cuando bajen que haya una animacion para cargar el catalogo
  asi es mas dinamico, que solo aparezcan 3 o 4 autos y si quieren ver mas
  poner un cartel al estilo "ver todo el catalogo" 4- en el apartado de
  nosotros se ve muy plano, cambiar la fuente y ponerle de fondo una imagen
  difuminada de la entrada de eskina 6- cambiar las fotos por las que tengan
  en el instagram y facebook (las posibles)» + «capaz moveria las flechitas
  del banner para el medio» + «al poner el mouse sobre botones que en vez de
  ponerse rojo el boton entero se haga el contorno de las letras rojo».
  Implementado: nav translúcido con blur y subrayado, Ken Burns en el
  banner (zoom solo sobre la foto, leyenda quieta), flechas a media altura,
  catálogo dinámico (4 fichas + «Ver todo el catálogo» con reveal al
  scrollear), Nosotros con la entrada real difuminada y tipografía
  jerarquizada, fotos de Instagram (@eskinaautos) en banner y fondo con
  créditos, hover de botones a contorno (texto trazado, sin relleno rojo).
  Pasada de polish con skills (web-design-guidelines, impeccable/polish):
  selección de texto, scrollbar y caret tematizados, copy de «2 sucursales»
  actualizado (ahora hay 5 ubicaciones). Pendiente de assets: foto del salón
  con marca de agua ajena (pedir original sin marca) y fotos de IG a 640 px
  (pedir originales en alta).
- L8 — «Mantene en el nav el logo de eskina pequeño a la izquierda. Hace una
  evaluacion total de diseño y dame opciones de cambios.» Logo agregado a la
  barra fija a la izquierda (`.site-nav__brand`), con el mismo `data-at-intro`
  (se oculta sobre la bienvenida); docs regla 7 y README actualizados.
  Evaluación de diseño entregada en el chat con opciones A–E.
- L9 — «haz todos los cambios» (los 7 acabados estéticos de la tabla) + «el
  light mode y dark mode se pongan dependiendo del sistema» + «el boton para
  cambiar entre ellos este pequeño en el nav». Aplicado: barra 58px con blur
  mayor y logo 72px; velo del banner suavizado con CTA contorno y leyenda
  discreta; CTA de ficha como enlace subrayado sin caja; mini-specs con
  puntos; nombres de vehículos en sentence case (tarjeta y ficha); light
  cálido y bordes más marcados (fondo #f6f4ef, borde #d9d5cb, dark #383838);
  dock de swatches circulares (52px); footer con más aire; modo por sistema
  (`prefers-color-scheme` inline antes del primer pintado, elección manual en
  `ms-mode` gana); toggle chico `.nav-mode` a la derecha de la barra (se
  retiró `.mode-float`). Reglas 8 y 22 del AGENTS + README actualizados.
- L10 — «Tambien haz que el modo oscuro de la pagina no sea TAN negro»:
  superficies del dark subidas (#1e1e20 / #29292b, bordes #454547), footer y
  dock a #171719, showroom #1a1a1c, tag y promo a #1b1b1d. CTA de ficha con
  min-height 44px (lo pidió el guard e2e de tap target).
- L11 — «aquí tienes el facebook para encontrar mas imagenes, no pongas
  imagenes que tengan personas... en caso de que tengan mala calidad intenta
  buscar una manera de upscalearlas». De https://www.facebook.com/ESKINAAUTOS/
  bajaron 9 fotos a 1201px (el CDN de FB permite ese tamaño con la URL
  firmada; no hizo falta upscaling). Descartadas: una con una persona en el
  margen, una de interior y una de puerta (poco aporte). Incorporadas:
  fb-focus-salon (slide 1 + fondo estático sin JS, reemplaza la foto con
  marca de agua y retira showroom-1200/800 del build) y fb-focus-trasera.
  La foto de Instagram con personas (post-diciembre) salió del banner y del
  repo. Créditos: entradas por Facebook ESKINAAUTOS.
- L12 — «haz el push y cierra todo»: la rama `rediseño` se publica completa
  (origen actualizado a este commit) y se cierran servers y pestañas de
  revisión. Los PRs por unidad quedan como siguiente paso de publicación.
