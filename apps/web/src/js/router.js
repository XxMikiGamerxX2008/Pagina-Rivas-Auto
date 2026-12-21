/**
 * Hash router — no server rewrites needed, works on any static host.
 *
 * Routes:
 *   #/                     home
 *   #/vehiculo/<id>        vehicle detail
 *   #/nosotros             institutional page
 *   #/legal/<slug>         placeholder legal page
 */

/**
 * Secciones de la home que marcan el ítem activo de la barra fija, en el
 * orden en que aparecen en el documento.
 */
export const NAV_SECTION_IDS = ["catalogo", "nosotros", "contacto", "ubicacion"];

/**
 * Línea de lectura del scroll-spy: el borde inferior de la barra fija más un
 * tercio de la pantalla. Una sección manda cuando ya ocupó esa franja, así el
 * salto por ancla (que la deja apenas debajo de la barra) marca el destino y
 * la última sección sigue marcada al llegar al footer.
 */
export function readingLine({ headerHeight = 0, viewportHeight = 0 } = {}) {
  return headerHeight + viewportHeight * 0.3;
}

/**
 * Resuelve qué sección manda en la barra fija a partir de las cajas medidas
 * (`top`/`bottom` relativos al viewport) y de la línea de lectura
 * (`readingLine`): el ítem se marca cuando la sección cruza esa línea.
 *
 * Devuelve el `id` de la sección que contiene la línea; si la línea ya pasó
 * por todas (el footer), la última que quedó arriba; y `null` si todavía no
 * llegó ninguna (bienvenida y banner). Nunca hay una sección por defecto.
 */
export function resolveActiveSection(sections, line) {
  let above = null;

  for (const section of sections) {
    if (!section || typeof section.id !== "string") continue;
    if (!(section.top <= line)) continue;
    if (section.bottom > line) return section.id;
    if (above === null || section.top > above.top) above = section;
  }

  return above ? above.id : null;
}

/**
 * Ítem de la barra que corresponde a una ruta fuera de la home. En la home
 * manda el scroll-spy (`resolveActiveSection`), así que la ruta no marca
 * nada: Catálogo no puede quedar como marcador permanente (S6).
 */
export function navTargetForRoute(route) {
  if (!route) return null;
  if (route.name === "nosotros") return "nosotros";
  if (route.name === "vehiculo") return "vehiculo";
  return null;
}

export function parseRoute(hash = "") {
  const clean = String(hash).replace(/^[#/]+/, "").replace(/\/+$/, "");
  if (clean === "") return { name: "home", params: {} };

  const [segment, value] = clean.split("/");
  if (segment === "vehiculo" && value) return { name: "vehiculo", params: { id: value } };
  if (segment === "nosotros") return { name: "nosotros", params: {} };
  if (segment === "legal" && value) return { name: "legal", params: { slug: value } };

  return { name: "notfound", params: { path: clean } };
}

export function routeToHash(route) {
  switch (route.name) {
    case "vehiculo":
      return `#/vehiculo/${route.params.id}`;
    case "nosotros":
      return "#/nosotros";
    case "legal":
      return `#/legal/${route.params.slug}`;
    default:
      return "#/";
  }
}

export function navigate(win, route) {
  win.location.hash = routeToHash(route);
}

export function initRouter({ win = window, onRoute = () => {} } = {}) {
  const handle = () => {
    const raw = win.location.hash;
    // Plain in-page anchors (#catalogo, #contacto…) belong to the browser, not
    // to the router: they must not switch views.
    if (raw && raw !== "#" && !raw.startsWith("#/")) return;
    onRoute(parseRoute(raw));
  };
  win.addEventListener("hashchange", handle);
  handle();
  return handle;
}
