/**
 * Entry point — boots modules, owns the router and the shell.
 */

import { initThemeSwitcher } from "./theme-switcher.js";
import { initScrollRestoration } from "./scroll-restoration.js";
import { initCatalog } from "./catalog.js";
import { fetchFallbackVehicles, fetchVehicles } from "./data/vehicles.js";
import { initContactDialog } from "./contact-dialog.js";
import {
  initRouter,
  navTargetForRoute,
  readingLine,
  resolveActiveSection,
  NAV_SECTION_IDS,
} from "./router.js";
import { initVehiclePage } from "./vehicle-page.js";
import { initTilt } from "./tilt.js";
import { initMap, RIVAS_LOCATION, buildDirectionsLink, buildMapsLink } from "./maps.js";

import { initIntro } from "./intro.js";
import { initHeroBanner } from "./hero-banner.js";
import { initLoadVeil } from "./load-veil.js";
import { LEGAL_SLUGS, legalLabel } from "./legal.js";

const PLACEHOLDER_COPY = "Esta información está por ser escrita";

const NOSOTROS = {
  title: "Nosotros",
  eyebrow: "Multimarca",
  paragraphs: [
    "Rivas Auto es una concesionaria multimarca de Gualeguaychú: usados seleccionados, 0KM y consignaciones, con atención directa y honesta.",
    "Cuidamos cada vehículo como si fuera nuestro: revisamos su estado, mantenemos su historial al día y trabajamos con transparencia para que sepas exactamente qué estás comprando.",
    "Nuestro compromiso es con las personas. Te acompañamos antes, durante y después de la compra, con un trato cercano, asesoramiento honesto y la tranquilidad de saber que siempre vas a encontrar a alguien dispuesto a ayudarte.",
  ],
};

/** Marca en la barra fija el ítem que corresponde; `null` no marca ninguno. */
function applyNavTarget(doc, target) {
  for (const link of doc.querySelectorAll("[data-nav]")) {
    if (target && link.dataset.nav === target) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

/**
 * Scroll-spy de la barra fija. La sección activa sale de las cajas reales:
 * la que ocupa la franja de lectura (borde inferior del header + un tercio de
 * la pantalla, ver `readingLine`). Se remide en cada frame pedido por `scroll`,
 * por `resize` y por el `IntersectionObserver` sobre las cuatro secciones (ese
 * observer cubre los cambios de layout sin scroll, como el stock que
 * reemplaza los skeletons del catálogo). Arriba de la primera sección no hay
 * ítem activo: Catálogo no es el marcador por defecto (S6).
 */
function initNavSpy({ doc, win, header }) {
  const sections = NAV_SECTION_IDS.map((id) => doc.getElementById(id)).filter(Boolean);
  let frame = 0;

  const measure = () => {
    frame = 0;
    if (sections.length === 0) return;

    const boxes = sections.map((node) => {
      const rect = node.getBoundingClientRect();
      return { id: node.id, top: rect.top, bottom: rect.bottom };
    });

    // Fuera de la home las secciones quedan sin caja: ahí el marcador lo
    // decide la ruta, y el spy no puede pisarlo.
    if (boxes.some((box) => box.bottom <= box.top)) return;

    const line = readingLine({
      headerHeight: header ? header.getBoundingClientRect().height : 0,
      viewportHeight: win.innerHeight,
    });
    applyNavTarget(doc, resolveActiveSection(boxes, line));
  };

  const schedule = () => {
    if (frame) return;
    frame = win.requestAnimationFrame(measure);
  };

  win.addEventListener("scroll", schedule, { passive: true });
  win.addEventListener("resize", schedule);

  if ("IntersectionObserver" in win) {
    const observer = new win.IntersectionObserver(schedule, { threshold: 0 });
    for (const section of sections) observer.observe(section);
  }

  return { refresh: measure };
}

function renderSubpage({ doc, view, route, onBack }) {
  view.textContent = "";

  const wrap = doc.createElement("div");
  wrap.className = "subpage";

  const back = doc.createElement("button");
  back.type = "button";
  back.className = "btn btn--quiet subpage__back";
  back.textContent = "← Volver al inicio";
  back.addEventListener("click", onBack);

  if (route.name === "nosotros") {
    const eyebrow = doc.createElement("p");
    eyebrow.className = "section__eyebrow";
    eyebrow.textContent = NOSOTROS.eyebrow;

    const title = doc.createElement("h1");
    title.className = "subpage__title";
    title.textContent = NOSOTROS.title;

    wrap.append(back, eyebrow, title);
    for (const paragraph of NOSOTROS.paragraphs) {
      const p = doc.createElement("p");
      p.className = "subpage__text";
      p.textContent = paragraph;
      wrap.append(p);
    }
  } else {
    const slug = route.params?.slug ?? "";
    const eyebrow = doc.createElement("p");
    eyebrow.className = "section__eyebrow";
    eyebrow.textContent = "Información institucional";

    const title = doc.createElement("h1");
    title.className = "subpage__title";
    title.textContent = legalLabel(slug);

    const placeholder = doc.createElement("p");
    placeholder.className = "subpage__placeholder";
    placeholder.textContent = PLACEHOLDER_COPY;

    wrap.append(back, eyebrow, title, placeholder);
  }

  view.append(wrap);
}


/**
 * Adelanta el handshake TLS del fetch inicial a Supabase. El dominio es
 * dinámico (viene del `.env`), así que no puede ir en el `<head>` estático.
 */
function preconnectSupabase(doc, win) {
  const url = import.meta.env.VITE_SUPABASE_URL;
  if (!url) return;
  try {
    const link = doc.createElement("link");
    link.rel = "preconnect";
    link.href = new win.URL(url).origin;
    link.crossOrigin = "";
    doc.head.append(link);
  } catch {
    // URL inválida: se omite el hint y la web sigue con el fallback.
  }
}

function boot() {
  const doc = document;
  const win = window;

  // Recargar abajo dejaba la página abajo: Chromium restaura el offset tarde
  // (fuentes/fotos/stock) y pisaba el `resetScroll()` del router. Con
  // `manual` el navegador no restaura y la home arranca siempre arriba.
  initScrollRestoration();

  preconnectSupabase(doc, win);

  // Animación de carga: velo con el logo. Se retira cuando la app arrancó
  // (o al vencer su techo de seguridad, el que llegue primero).
  const loadVeil = initLoadVeil({ doc, win });

  initThemeSwitcher(doc, win);

  initIntro({ doc, win });

  // Banner grande inicial con imágenes ilustrativas.
  initHeroBanner({ doc, win });

  // Fuente única del catálogo: la base de datos. Mientras no llega la
  // respuesta, el catálogo conserva sus skeletons y no hay ningún vehículo de
  // ejemplo en el HTML.
  const vehicleStore = { vehicles: [] };
  const getVehicles = () => vehicleStore.vehicles;
  let dataLoaded = false;

  const catalog = initCatalog({ doc, getVehicles });

  // One dialog for every WhatsApp call to action: it always asks for the name.
  // Se llena cuando llega el stock, no con datos de ejemplo.
  const contactDialog = initContactDialog({ doc, win });

  // Tracks the active route so in-page anchors can first return home.
  const navState = { route: { name: "home" }, pending: null };

  const homeView = doc.getElementById("view-home");
  const subpageView = doc.getElementById("view-subpage");
  const vehicleDetail = doc.getElementById("vehicle-detail");
  const subpageContent = doc.getElementById("subpage-content");

  // Marcador de sección activa: scroll-spy sobre las secciones de la home.
  const navSpy = initNavSpy({ doc, win, header: doc.getElementById("site-nav") });

  const scrollToSection = (id) => {
    const target = doc.getElementById(id);
    if (!target) return;
    const reduced = win.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
    target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };

  /**
   * Vuelve al tope sin animación: `behavior: "auto"` hereda el
   * `scroll-behavior: smooth` del `<html>`, y eso animaba el reset al cambiar
   * de ruta (el salto se veía como un tirón). El smooth se apaga sólo acá.
   */
  const resetScroll = () => {
    const root = doc.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    win.scrollTo({ top: 0, left: 0, behavior: "auto" });
    root.style.scrollBehavior = previous;
  };

  /** Scrolls to a home section; from a subpage it returns home first. */
  const visitSection = (id, before) => {
    const run = () => {
      before?.();
      scrollToSection(id);
    };

    if (navState.route.name === "home") {
      run();
      return;
    }

    navState.pending = run;
    win.location.hash = "#/";
  };

  const vehiclePage = initVehiclePage({
    doc,
    onBack: () => {
      win.location.hash = "#/";
    },
  });

  const goHome = () => {
    win.location.hash = "#/";
  };

  initTilt({ doc, win });

  initRouter({
    win,
    onRoute: (route) => {
      navState.route = route;
      const isHome = route.name === "home";

      const isVehicle = route.name === "vehiculo";
      const isTextPage = route.name === "nosotros" || route.name === "legal" || route.name === "notfound";

      if (homeView) homeView.hidden = !isHome;
      if (subpageView) subpageView.hidden = isHome;
      if (vehicleDetail) vehicleDetail.hidden = !isVehicle;
      if (subpageContent) subpageContent.hidden = !isTextPage;

      if (isHome) {
        doc.title = "Rivas Auto Concesionaria";
      } else if (isVehicle) {
        const vehicle = getVehicles().find((item) => item.id === route.params.id);
        vehiclePage.render(vehicle ?? null, getVehicles(), { loading: !dataLoaded });
        doc.title = vehicle ? `${vehicle.name} — Rivas Auto` : "Vehículo no encontrado — Rivas Auto";
      } else if (route.name === "nosotros" || route.name === "legal") {
        renderSubpage({ doc, view: subpageContent, route, onBack: goHome });
        doc.title = `${route.name === "nosotros" ? "Nosotros" : legalLabel(route.params?.slug)} — Rivas Auto`;
      } else {
        renderSubpage({
          doc,
          view: subpageContent,
          route: { name: "legal", params: { slug: "" } },
          onBack: goHome,
        });
        doc.title = "Página no encontrada — Rivas Auto";
      }

      resetScroll();

      // En la home manda el scroll-spy (se remide con el scroll ya aplicado);
      // fuera de ella, la ruta marca su propio ítem.
      if (isHome) win.requestAnimationFrame(() => navSpy.refresh());
      else applyNavTarget(doc, navTargetForRoute(route));

      if (isHome && navState.pending) {
        const pending = navState.pending;
        navState.pending = null;
        win.requestAnimationFrame(pending);
      }
    },
  });

  // Header/footer anchors point to hidden home sections while on a subpage:
  // intercept them and return home first.
  doc.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (!link) return;

    const href = link.getAttribute("href") ?? "";
    if (!href.startsWith("#") || href.startsWith("#/") || href.length < 2) return;
    if (navState.route.name === "home") return;

    const id = href.slice(1);
    if (!doc.getElementById(id)) return;

    event.preventDefault();
    visitSection(id);
  });

  const mapLink = doc.getElementById("map-open-link");
  if (mapLink) mapLink.href = buildMapsLink(RIVAS_LOCATION);
  const directionsLink = doc.getElementById("map-directions-link");
  if (directionsLink) directionsLink.href = buildDirectionsLink(RIVAS_LOCATION);

  // The Maps SDK is a few hundred KB: load it only when the map is near.
  const startMap = () => initMap({ doc, win, location: RIVAS_LOCATION });

  const mapSection = doc.getElementById("ubicacion");
  if (mapSection && "IntersectionObserver" in win) {
    const mapObserver = new win.IntersectionObserver(
      (entries, observer) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        startMap();
      },
      { rootMargin: "300px 0px" },
    );
    mapObserver.observe(mapSection);
  } else {
    startMap();
  }

  // Logo links always take the user back to the welcome view.
  doc.addEventListener("click", (event) => {
    const link = event.target.closest('a[href="#/"]');
    if (!link) return;

    const current = win.location.hash;
    if (current === "" || current === "#" || current === "#/") {
      event.preventDefault();
      win.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  // Una sola señal manda sobre la barra: mientras el logo grande de la
  // bienvenida está en pantalla, `data-at-intro="true"` mantiene oculta la
  // marca chica de la barra (el logo grande es el único logo de Rivas Auto) y
  // esconde el float de WhatsApp; cuando la bienvenida sale, la marca aparece
  // deslizándose al costado izquierdo y el float aparece. La posición y la
  // visibilidad son CSS puro (layout.css): acá solo se publica el estado
  // (regla 7).
  const introLogo = doc.querySelector(".brand-logo--intro");
  if (introLogo && "IntersectionObserver" in win) {
    const chromeObserver = new win.IntersectionObserver(
      ([entry]) => {
        const homeHidden = homeView?.hidden === true;
        doc.documentElement.dataset.atIntro = String(entry.isIntersecting && !homeHidden);
      },
      { threshold: 0 },
    );
    chromeObserver.observe(introLogo);
  } else {
    doc.documentElement.dataset.atIntro = "false";
  }

  // La marca flotante se retiró: ya no hay consumidor de data-at-footer.

  const year = doc.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  // Keep the legal placeholder list in sync with the footer links.
  for (const slug of LEGAL_SLUGS) {
    const link = doc.querySelector(`[data-legal-link="${slug}"]`);
    if (link) link.setAttribute("href", `#/legal/${slug}`);
  }

  // Catálogo en vivo: la base es la fuente principal. Si no responde, se usa
  // el respaldo local `public/data/vehicles-fallback.json` para que la página
  // se pueda ver; si tampoco está, se muestra un error. `[]` es un vacío real.
  const loadStock = async () => {
    let list = await fetchVehicles({
      url: import.meta.env.VITE_SUPABASE_URL,
      anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
    });
    let source = "supabase";

    if (!Array.isArray(list)) {
      list = await fetchFallbackVehicles();
      source = "fallback";
    }

    dataLoaded = true;
    // La app ya sabe qué mostrar: el velo de carga puede irse.
    loadVeil?.hide();

    if (!Array.isArray(list)) {
      catalog.showUnavailable();
      if (navState.route.name === "vehiculo") vehiclePage.render(null, []);
      if (import.meta.env.DEV) {
        console.warn("[catalog] Sin Supabase ni respaldo local: catálogo no disponible.");
      }
      return;
    }

    vehicleStore.vehicles = list;
    doc.documentElement.dataset.stockSource = source;
    if (import.meta.env.DEV) {
      console.info(`[catalog] ${source}: ${list.length} publicados.`);
    }
    catalog.refresh();
    contactDialog.populate(list.map((vehicle) => vehicle.name));

    // Si el visitante entró directo a una ficha, se vuelve a resolver contra
    // el stock real: el id pudo no existir en el listado inicial.
    if (navState.route.name === "vehiculo") {
      const current = list.find((item) => item.id === navState.route.params.id);
      vehiclePage.render(current ?? null, list);
      doc.title = current ? `${current.name} — Rivas Auto` : "Vehículo no encontrado — Rivas Auto";
    }
  };

  void loadStock();
}

boot();
