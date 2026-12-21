/**
 * Catalog — filtering, card rendering and database-driven stock.
 */

import { collectBrands, collectCategories } from "./categories.js";

/**
 * WebP variants shipped for every catalog photo: 600w for the cards, 1200w for
 * the detail page. Anything else (external URLs in custom entries) gets no srcset.
 */
export function imageSet(image) {
  if (typeof image !== "string" || !image.endsWith("-1200.webp")) return null;
  return `${image.replace(/-1200\.webp$/, "-600.webp")} 600w, ${image} 1200w`;
}

const ARS = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

/** Precio en pesos; `null` es "consultar", nunca cero. */
export function formatPrice(value) {
  if (value === null || value === undefined || value === "") return "—";
  const amount = Number(value);
  return Number.isFinite(amount) ? ARS.format(amount) : "—";
}

/**
 * Fallback art for vehicles without a photo (or when it fails to load): the
 * supplied silhouette, painted with the theme colour through a CSS mask.
 */
export function createBikeArt(doc) {
  const art = doc.createElement("span");
  art.className = "vehicle-art";
  art.setAttribute("role", "presentation");
  art.setAttribute("aria-hidden", "true");
  return art;
}

function createVehicleCard(doc, vehicle) {
  const card = doc.createElement("article");
  card.className = "vehicle-card";

  const detailHash = `#/vehiculo/${vehicle.id}`;

  // Toda la ficha es un único enlace (S20): foto, nombre, datos y CTA viven
  // dentro del mismo <a>, sin anclas ni controles anidados.
  const link = doc.createElement("a");
  link.className = "vehicle-card__link";
  link.setAttribute("href", detailHash);
  link.setAttribute("aria-label", `Ver ficha técnica de ${vehicle.name}`);

  const media = doc.createElement("div");
  media.className = "vehicle-card__media";
  media.setAttribute("data-tilt", "");

  // El badge es opcional: el stock usado no lleva "0 km" y no debe quedar
  // una píldora vacía en la esquina de la foto.
  if (vehicle.badge) {
    const tag = doc.createElement("span");
    tag.className = "vehicle-card__tag";
    tag.textContent = vehicle.badge;
    media.append(tag);
  }

  if (vehicle.image) {
    const image = doc.createElement("img");
    image.className = "vehicle-card__image";
    image.setAttribute("src", vehicle.image);
    // Solo las fotos propias traen variantes 600/1200: una URL del panel se
    // sirve tal cual y la caja 4:3 de la tarjeta la recorta con object-fit.
    const set = imageSet(vehicle.image);
    if (set) {
      image.setAttribute("srcset", set);
      image.setAttribute("sizes", "(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 30vw");
    }
    image.setAttribute("alt", [vehicle.name, vehicle.category].filter(Boolean).join(" — "));
    image.setAttribute("loading", "lazy");
    image.setAttribute("decoding", "async");
    // Las fotos remotas (URL del panel) pueden venir de otro origen.
    image.setAttribute("referrerpolicy", "no-referrer");
    image.setAttribute("width", "600");
    image.setAttribute("height", "400");
    const reveal = () => {
      image.dataset.loaded = "";
    };
    image.addEventListener("load", reveal);
    if (image.complete && image.naturalWidth) reveal();
    image.addEventListener("error", () => {
      image.replaceWith(createBikeArt(doc));
      // El fallback también cierra el shimmer: la silueta es la imagen final.
      media.dataset.loaded = "";
    });
    media.append(image);
  } else {
    media.append(createBikeArt(doc));
  }

  // Badge de precio flotante (maqueta Rivas Auto): caja oscura con aro verde
  // solo cuando la unidad tiene precio; sin precio no hay placeholder.
  if (Number.isFinite(vehicle.price)) {
    const price = doc.createElement("span");
    price.className = "vehicle-card__price";
    price.textContent = formatCardPrice(vehicle.price);
    media.append(price);
  }

  const body = doc.createElement("div");
  body.className = "vehicle-card__body";

  // Bicolorimetría del isologotipo aplicada al título: marca en verde neón,
  // modelo en blanco. Sin marca conocida queda todo en blanco.
  const title = doc.createElement("h3");
  title.className = "vehicle-card__name";
  const brandText = typeof vehicle.brand === "string" ? vehicle.brand.trim() : "";
  if (brandText && vehicle.name.startsWith(brandText)) {
    const brand = doc.createElement("span");
    brand.className = "vehicle-card__brand";
    brand.textContent = brandText;
    const model = doc.createElement("span");
    model.textContent = vehicle.name.slice(brandText.length);
    title.append(brand, model);
  } else {
    title.textContent = vehicle.name;
  }

  const miniSpecs = doc.createElement("ul");
  miniSpecs.className = "mini-specs";
  const chips = [vehicle.year, vehicle.km, vehicle.version].filter(Boolean);
  for (const item of chips) {
    const li = doc.createElement("li");
    li.textContent = item;
    miniSpecs.append(li);
  }

  // CTA dibujado como botón pero sin ser un control: el enlace es la ficha.
  const cta = doc.createElement("span");
  cta.className = "btn btn--ghost vehicle-card__cta";
  cta.textContent = "Ver Ficha Técnica";

  body.append(title, miniSpecs, cta);

  // Pastilla de contacto directo + barra de ubicación (esquema de marca):
  // decorativos dentro del único enlace; el WhatsApp real vive en el float.
  const contact = doc.createElement("span");
  contact.className = "vehicle-card__contact";
  contact.textContent = "3446-505101 · 3446-349774";

  const place = doc.createElement("span");
  place.className = "vehicle-card__place";
  place.textContent = "Primera Junta 1022 · Gualeguaychú · Entre Ríos";

  link.append(media, body, contact, place);
  card.append(link);
  return card;
}

/** Precio de tarjeta en formato argentino: $12.900.000. */
export function formatCardPrice(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "";
  return `$${new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }).format(amount)}`;
}

/**
 * "Nuevos ingresos" (S13): el carrusel de arriba del catálogo muestra siempre
 * cinco fichas, las últimas en entrar. `data/vehicles.js` pide el stock
 * ordenado por `created_at` descendente, así que el orden del array ya es el
 * de ingreso; el respaldo local, que no trae fechas, conserva ese mismo
 * criterio sin inventar ninguna.
 */
export const NEW_ARRIVALS_COUNT = 5;

/**
 * Las fichas del carrusel, o `[]` si no hay stock suficiente: con menos de
 * cinco la sección no se muestra. Puro, sin DOM ni red.
 */
export function newArrivals(vehicles, count = NEW_ARRIVALS_COUNT) {
  const list = Array.isArray(vehicles) ? vehicles : [];
  return list.length < count ? [] : list.slice(0, count);
}

/**
 * Fichas visibles por vista: una en el celular y tres en escritorio, igual que
 * el `@media (min-width: 601px)` de `components.css`. El paso del carrusel se
 * calcula con este número para que las flechas muevan exactamente una ficha.
 */
function newArrivalsPerView(win) {
  if (typeof win.matchMedia !== "function") return 1;
  return win.matchMedia("(min-width: 601px)").matches ? 3 : 1;
}

/**
 * Carrusel "Nuevos ingresos": reusa la tarjeta del catálogo (misma ficha y
 * mismo enlace), con marcos delicados y poco aire entre cuadrados. Las flechas
 * a los costados mueven una ficha por vez y se apagan en los extremos, igual
 * que el carrusel de financiación. También se arrastra con el dedo o el mouse
 * (S26): el desplazamiento queda topado en la primera y la última ficha y al
 * soltar se asienta en la más cercana. El deslizamiento es CSS (520 ms) y se
 * apaga con `prefers-reduced-motion`; las flechas siguen funcionando.
 */
function createNewArrivalsSection(
  doc,
  vehicles,
  { reduceMotion = false, perView = () => 1, win = globalThis } = {},
) {
  const section = doc.createElement("section");
  section.className = "section new-arrivals";
  section.setAttribute("data-new-arrivals", "");
  section.setAttribute("data-motion", reduceMotion ? "off" : "on");
  section.setAttribute("aria-label", "Nuevos ingresos");

  const container = doc.createElement("div");
  container.className = "container";

  const head = doc.createElement("div");
  head.className = "section__head";

  const heading = doc.createElement("div");
  const eyebrow = doc.createElement("p");
  eyebrow.className = "section__eyebrow";
  eyebrow.textContent = "Recién llegados";
  const title = doc.createElement("h2");
  title.className = "new-arrivals__title";
  title.textContent = "Nuevos ingresos";
  heading.append(eyebrow, title);

  const lead = doc.createElement("p");
  lead.className = "new-arrivals__lead";
  lead.textContent = "Los últimos 5 vehículos en ingresar a la concesionaria.";

  head.append(heading, lead);

  const viewport = doc.createElement("div");
  viewport.className = "new-arrivals__viewport";

  const arrow = (direction, label, glyph) => {
    const button = doc.createElement("button");
    button.type = "button";
    button.className = `new-arrivals__arrow new-arrivals__arrow--${direction}`;
    button.setAttribute("aria-label", label);
    button.textContent = glyph;
    return button;
  };

  const prev = arrow("prev", "Ver el vehículo anterior de Nuevos ingresos", "‹");
  const next = arrow("next", "Ver el siguiente vehículo de Nuevos ingresos", "›");

  const track = doc.createElement("div");
  track.className = "new-arrivals__track";
  track.setAttribute("role", "group");
  track.setAttribute("aria-roledescription", "carrusel");
  track.setAttribute("aria-label", "Últimos vehículos en ingresar");

  const slides = [];
  for (const vehicle of vehicles) {
    const slide = doc.createElement("div");
    slide.className = "new-arrivals__slide";
    slide.setAttribute("role", "group");
    slide.setAttribute("aria-roledescription", "vehículo");
    slide.setAttribute("aria-label", vehicle.name);
    // La ficha es exactamente la del catálogo (S20: todo el cuadrado enlaza).
    slide.append(createVehicleCard(doc, vehicle));
    track.append(slide);
    slides.push(slide);
  }

  // La ventana de recorte vive en su propio elemento, separada del carril que
  // se traslada: si el `overflow: hidden` estuviera en el carril, el recorte
  // viajaría con el `translateX` y el carrusel se saldría de su columna en vez
  // de mostrar las fichas siguientes (bug reportado en S26).
  const windowClip = doc.createElement("div");
  windowClip.className = "new-arrivals__window";
  windowClip.append(track);

  const visiblePerView = () => Math.max(1, perView());
  const lastIndex = () => Math.max(0, slides.length - visiblePerView());
  // Tope en los dos extremos: ni antes de la primera ficha ni después de la
  // última (S26). Sirve igual para el paso entero de las flechas y para la
  // posición fraccionaria del arrastre.
  const clampPosition = (value) =>
    Number.isFinite(value) ? Math.min(Math.max(value, 0), lastIndex()) : 0;

  // `index` es siempre la ficha asentada; mientras el puntero arrastra se pinta
  // una posición fraccionaria y al soltar se redondea a la más cercana.
  let index = 0;

  const paint = (position) => {
    const step = 100 / visiblePerView();
    // La ficha resaltada y las flechas siguen a la ficha más cercana que se ve.
    const current = Math.round(position);
    track.style.transform = `translateX(-${position * step}%)`;
    section.setAttribute("data-carousel-index", String(current));
    slides.forEach((slide, slideIndex) => {
      // La principal es la primera que se ve: resalta apenas, con el acento.
      const active = slideIndex === current;
      if (active) slide.classList.add("is-active");
      else slide.classList.remove("is-active");
      slide.setAttribute("aria-current", active ? "true" : "false");
    });
    prev.disabled = current === 0;
    next.disabled = current === lastIndex();
  };

  const sync = () => {
    // Si el ancho cambió de breakpoint, el índice se acomoda al nuevo tope.
    index = clampPosition(index);
    paint(index);
  };

  const go = (step) => {
    const target = clampPosition(index + step);
    if (target === index) return;
    index = target;
    sync();
  };

  // Arrastre/toque (S26): el carril responde al puntero en los dos sentidos y
  // el desplazamiento queda clavado en la primera y en la última ficha. Al
  // soltar, la ficha más cercana queda asentada y las flechas siguen su paso.
  const DRAG_THRESHOLD = 6;
  let pointer = null;
  let swallowClick = false;

  const elementWidth = (node) => {
    if (typeof node.getBoundingClientRect === "function") {
      const rect = node.getBoundingClientRect();
      if (rect && Number.isFinite(rect.width) && rect.width > 0) return rect.width;
    }
    if (Number.isFinite(node.clientWidth) && node.clientWidth > 0) return node.clientWidth;
    return 0;
  };

  // Un paso = una ficha. El carril mide exactamente lo que se ve, y cada ficha
  // ocupa 1/fichas-por-vista de ese ancho.
  const dragStepPx = () => {
    const width =
      elementWidth(track) ||
      elementWidth(viewport) ||
      (Number.isFinite(win.innerWidth) && win.innerWidth > 0 ? win.innerWidth : 0) ||
      240;
    return Math.max(1, width / visiblePerView());
  };

  track.addEventListener("pointerdown", (event) => {
    // Solo el botón principal del mouse o un dedo.
    if (Number.isFinite(event.button) && event.button > 0) return;
    swallowClick = false;
    pointer = {
      id: event.pointerId,
      startX: Number.isFinite(event.clientX) ? event.clientX : 0,
      startIndex: index,
      position: index,
      stepPx: dragStepPx(),
      moved: false,
    };
  });

  const handleDrag = (event) => {
    if (!pointer) return;
    if (pointer.id !== undefined && event.pointerId !== undefined && pointer.id !== event.pointerId) {
      return;
    }
    const clientX = Number.isFinite(event.clientX) ? event.clientX : pointer.startX;
    const delta = clientX - pointer.startX;
    if (!pointer.moved) {
      // Un toque sin desplazamiento sigue siendo un clic hacia la ficha.
      if (Math.abs(delta) < DRAG_THRESHOLD) return;
      pointer.moved = true;
      section.setAttribute("data-dragging", "");
      // Mientras el dedo manda no hay transición: el carril lo sigue.
      track.style.transition = "none";
      if (typeof track.setPointerCapture === "function" && pointer.id !== undefined) {
        try {
          track.setPointerCapture(pointer.id);
        } catch {
          // Sin captura el gesto sigue igual, solo que dentro del carril.
        }
      }
    }
    event.preventDefault?.();
    // Arrastrar hacia la izquierda avanza; hacia la derecha vuelve. El tope se
    // aplica en el acto, así que no hay forma de pasarse del límite.
    pointer.position = clampPosition(pointer.startIndex - delta / pointer.stepPx);
    paint(pointer.position);
  };
  track.addEventListener("pointermove", handleDrag);

  const endDrag = (event) => {
    if (!pointer) return;
    if (pointer.id !== undefined && event?.pointerId !== undefined && pointer.id !== event.pointerId) {
      return;
    }
    const { moved, position } = pointer;
    pointer = null;
    if (!moved) return;
    section.removeAttribute("data-dragging");
    index = clampPosition(Math.round(position));
    // Menos movimiento: asienta de una. Con animación vuelve la transición de
    // CSS (520 ms) antes de mover el carril, así el snap se ve deslizar.
    track.style.transition = reduceMotion ? "none" : "";
    if (typeof track.getBoundingClientRect === "function") track.getBoundingClientRect();
    paint(index);
    // El clic que cierra un arrastre no debe abrir la ficha.
    swallowClick = true;
  };
  track.addEventListener("pointerup", endDrag);
  track.addEventListener("pointercancel", endDrag);

  // Sin esto, arrastrar sobre una foto dispara el arrastre nativo del navegador
  // y se pierde el gesto del carrusel.
  track.addEventListener("dragstart", (event) => event.preventDefault?.());

  track.addEventListener(
    "click",
    (event) => {
      if (!swallowClick) return;
      swallowClick = false;
      event.preventDefault?.();
      event.stopPropagation?.();
    },
    true,
  );

  prev.addEventListener("click", () => go(-1));
  next.addEventListener("click", () => go(1));
  sync();

  viewport.append(prev, windowClip, next);
  container.append(head, viewport);
  section.append(container);
  return section;
}

/**
 * Planes de financiación propia (S16). El carrusel muestra un plan por vez
 * dentro de la misma celda de la grilla que ocupaba la tarjeta promo.
 */
const FINANCING_PLANS = [
  { cuotas: "12", note: "Entrega inmediata" },
  { cuotas: "18", note: "Cuota equilibrada" },
  { cuotas: "24", note: "Cuota más baja" },
];

/**
 * Carrusel de planes de financiación: marcos delicados, un plan resaltado por
 * vez y flechas a los costados. El deslizamiento es CSS (350–450 ms) y se
 * apaga con `prefers-reduced-motion`; la flecha sigue funcionando.
 */
function createFinancingCarousel(doc, { reduceMotion = false } = {}) {
  // El `promo-card` se mantiene: misma huella que una ficha de auto (alto
  // completo de la celda) y la misma animación de aparición al bajar.
  const card = doc.createElement("article");
  card.className = "promo-card financing-carousel";
  card.setAttribute("data-financing-carousel", "");
  card.setAttribute("data-motion", reduceMotion ? "off" : "on");

  const body = doc.createElement("div");
  body.className = "promo-card__body";

  const eyebrow = doc.createElement("p");
  eyebrow.className = "promo-card__eyebrow";
  eyebrow.textContent = "Oportunidad del mes";

  const title = doc.createElement("h3");
  title.className = "promo-card__title";
  title.textContent = "Financiación propia";

  const copy = doc.createElement("p");
  copy.className = "promo-card__copy";
  copy.textContent =
    "12, 18 y 24 cuotas con tasa preferencial, permuta y entrega inmediata en Gualeguaychú.";

  body.append(eyebrow, title, copy);

  const viewport = doc.createElement("div");
  viewport.className = "financing-carousel__viewport";

  const arrow = (direction, label, glyph) => {
    const button = doc.createElement("button");
    button.type = "button";
    button.className = `financing-carousel__arrow financing-carousel__arrow--${direction}`;
    button.setAttribute("aria-label", label);
    button.textContent = glyph;
    return button;
  };

  const prev = arrow("prev", "Ver el plan de financiación anterior", "‹");
  const next = arrow("next", "Ver el siguiente plan de financiación", "›");

  const track = doc.createElement("div");
  track.className = "financing-carousel__track";
  track.setAttribute("role", "group");
  track.setAttribute("aria-roledescription", "carrusel");
  track.setAttribute("aria-label", "Planes de financiación propia");

  const slides = [];
  for (const plan of FINANCING_PLANS) {
    const slide = doc.createElement("article");
    slide.className = "financing-plan";
    slide.setAttribute("role", "group");
    slide.setAttribute("aria-roledescription", "plan");
    slide.setAttribute("aria-label", `${plan.cuotas} cuotas`);

    const amount = doc.createElement("p");
    amount.className = "financing-plan__amount";
    amount.textContent = plan.cuotas;

    const unit = doc.createElement("span");
    unit.className = "financing-plan__unit";
    unit.textContent = "cuotas";
    amount.append(unit);

    const note = doc.createElement("p");
    note.className = "financing-plan__note";
    note.textContent = plan.note;

    slide.append(amount, note);
    track.append(slide);
    slides.push(slide);
  }

  // Ventana de recorte propia, igual que en "Nuevos ingresos": el carril que
  // se traslada nunca es el que recorta, así el plan entra en la vista en
  // lugar de arrastrar la ventana fuera de la celda (bug de S26 en celular).
  const windowClip = doc.createElement("div");
  windowClip.className = "financing-carousel__window";
  windowClip.append(track);

  viewport.append(prev, windowClip, next);

  // Mismo CTA de siempre: el diálogo de contacto escucha `data-contact-whatsapp`.
  const cta = doc.createElement("a");
  cta.className = "btn btn--ghost";
  cta.setAttribute("href", "https://wa.me/5493446349774");
  cta.setAttribute("target", "_blank");
  cta.setAttribute("rel", "noopener");
  cta.dataset.contactWhatsapp = "";
  cta.textContent = "CONSULTAR FINANCIACIÓN";

  let index = 0;
  const sync = () => {
    track.style.transform = `translateX(-${index * 100}%)`;
    card.setAttribute("data-carousel-index", String(index));
    slides.forEach((slide, position) => {
      const current = position === index;
      if (current) slide.classList.add("is-active");
      else slide.classList.remove("is-active");
      // `aria-current` se apaga con "false": sigue siendo el plan seleccionado
      // solo el activo, sin borrar atributos a mano.
      slide.setAttribute("aria-current", current ? "true" : "false");
    });
    // En los extremos la flecha se apaga: no hay plan para ese lado.
    prev.disabled = index === 0;
    next.disabled = index === slides.length - 1;
  };

  const go = (step) => {
    const target = Math.min(Math.max(index + step, 0), slides.length - 1);
    if (target === index) return;
    index = target;
    sync();
  };

  prev.addEventListener("click", () => go(-1));
  next.addEventListener("click", () => go(1));
  sync();

  card.append(body, viewport, cta);
  return card;
}

/**
 * Filtro puro del catálogo: tipo + rangos de km y precio. Los vehículos sin
 * precio ("consultar") quedan fuera cuando se pide un rango de precio.
 */
export function filterCatalog(
  vehicles,
  { category = "Todas", brand = "", kmMin = "", kmMax = "", yearMin = "", yearMax = "" } = {},
) {
  const number = (value) => {
    if (value === "" || value === null || value === undefined) return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  };

  const minKm = number(kmMin);
  const maxKm = number(kmMax);
  const minYear = number(yearMin);
  const maxYear = number(yearMax);

  return vehicles.filter((vehicle) => {
    if (category !== "Todas" && vehicle.category !== category) return false;
    if (brand && vehicle.brand !== brand) return false;
    if (minKm !== null && (vehicle.kmValue == null || vehicle.kmValue < minKm)) return false;
    if (maxKm !== null && (vehicle.kmValue == null || vehicle.kmValue > maxKm)) return false;
    const year = vehicle.year == null ? null : Number(vehicle.year);
    if (minYear !== null && (year == null || year < minYear)) return false;
    if (maxYear !== null && (year == null || year > maxYear)) return false;
    return true;
  });
}

/**
 * @param {{ doc?: Document, vehicles?: object[]|Function, getVehicles?: Function }} options
 */
export function initCatalog({ doc = document, vehicles, getVehicles } = {}) {
  const win = globalThis;
  const grid = doc.getElementById("catalog-grid");
  const filters = doc.getElementById("catalog-filters");
  const typeField = doc.getElementById("catalog-filter-type");
  const brandField = doc.getElementById("catalog-filter-brand");
  const kmMinField = doc.getElementById("catalog-filter-km-min");
  const kmMaxField = doc.getElementById("catalog-filter-km-max");
  const yearMinField = doc.getElementById("catalog-filter-year-min");
  const yearMaxField = doc.getElementById("catalog-filter-year-max");
  const resetButton = doc.getElementById("catalog-filter-reset");

  // Tope de año igual que en el panel: 1970..año actual.
  const currentYear = new Date().getFullYear();
  for (const field of [yearMinField, yearMaxField]) {
    if (!field) continue;
    field.min = "1970";
    field.max = String(currentYear);
  }

  const noop = {
    selectCategory: () => {},
    refresh: () => {},
    getCategory: () => "Todas",
    showUnavailable: () => {},
  };
  if (!grid || !filters) return noop;

  const resolveVehicles = () => {
    if (typeof getVehicles === "function") return getVehicles();
    if (typeof vehicles === "function") return vehicles();
    return vehicles ?? [];
  };

  let activeFilters = {
    category: "Todas",
    brand: "",
    kmMin: "",
    kmMax: "",
    yearMin: "",
    yearMax: "",
  };
  // Mientras no llegue la primera respuesta, el HTML conserva sus skeletons:
  // no se pinta ningún vehículo de ejemplo.
  let loaded = false;

  // Catálogo dinámico: al bajar se ven pocas fichas y un botón "Ver todo el
  // catálogo" carga el resto. Con filtros activos la lista se muestra entera.
  const INITIAL_CARDS = 4;
  let expanded = false;

  const reduceMotion =
    typeof win.matchMedia === "function" && win.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Motion del filtro (S12): un fundido corto cada vez que un filtro vuelve a
  // pintar la grilla. Nunca anima si el sistema pide menos movimiento.
  let hasRendered = false;
  let refreshTimer = null;
  const flashGrid = () => {
    if (reduceMotion) return;
    grid.classList?.add("is-refreshing");
    if (typeof win.clearTimeout === "function") win.clearTimeout(refreshTimer);
    if (typeof win.setTimeout !== "function") return;
    refreshTimer = win.setTimeout(() => grid.classList?.remove("is-refreshing"), 260);
  };

  // La sección "Nuevos ingresos" se inyecta en la home, justo antes del
  // catálogo (S13): así el markup estático no cambia y en las subpáginas la
  // sección no existe. Se reconstruye en cada refresh con el stock completo.
  const catalogoSection = doc.getElementById("catalogo");
  let arrivalsSection = null;

  const syncNewArrivals = (list) => {
    if (!catalogoSection) return;
    const host = catalogoSection.parentNode;
    if (!host || typeof host.insertBefore !== "function") return;
    if (arrivalsSection && typeof arrivalsSection.remove === "function") {
      arrivalsSection.remove();
    }
    arrivalsSection = null;

    const newest = newArrivals(list);
    if (newest.length === 0) return;

    arrivalsSection = createNewArrivalsSection(doc, newest, {
      reduceMotion,
      perView: () => newArrivalsPerView(win),
      win,
    });
    host.insertBefore(arrivalsSection, catalogoSection);
  };

  let revealObserver = null;
  const observeReveal = (cards) => {
    if (reduceMotion || !("IntersectionObserver" in win)) return;
    revealObserver?.disconnect();
    revealObserver = new win.IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-visible");
          revealObserver?.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    for (const card of cards) revealObserver.observe(card);
  };

  const readFilters = () => ({
    category: typeField?.value || "Todas",
    brand: brandField?.value ?? "",
    kmMin: kmMinField?.value ?? "",
    kmMax: kmMaxField?.value ?? "",
    yearMin: yearMinField?.value ?? "",
    yearMax: yearMaxField?.value ?? "",
  });

  const hasActiveFilters = () =>
    activeFilters.category !== "Todas" ||
    activeFilters.brand !== "" ||
    ["kmMin", "kmMax", "yearMin", "yearMax"].some((key) => activeFilters[key] !== "");

  const render = ({ animate = false } = {}) => {
    if (!loaded) return;
    const items = filterCatalog(resolveVehicles(), activeFilters);
    grid.classList?.remove("is-refreshing");
    grid.textContent = "";

    const filtering = hasActiveFilters();
    const initial = !expanded && !filtering && items.length > INITIAL_CARDS;
    const visible = initial ? items.slice(0, INITIAL_CARDS) : items;

    // El carrusel de financiación ocupa una celda de la grilla, igual que la
    // vieja tarjeta promo: solo con el catálogo sin filtrar y sin colapsar.
    const financing = !filtering && !initial ? createFinancingCarousel(doc, { reduceMotion }) : null;
    if (financing) grid.append(financing);

    if (items.length === 0) {
      const empty = doc.createElement("p");
      empty.className = "catalog__empty";
      empty.textContent = "No hay vehículos que coincidan con los filtros.";
      grid.append(empty);
      if (financing) observeReveal([financing]);
      return;
    }

    // El carrusel aparece con el resto de la grilla: sin `.is-visible` la
    // animación de aparición lo dejaba en opacidad 0.
    const cards = financing ? [financing] : [];
    for (const vehicle of visible) {
      const card = createVehicleCard(doc, vehicle);
      cards.push(card);
      grid.append(card);
    }

    if (initial) {
      const more = doc.createElement("button");
      more.type = "button";
      more.className = "catalog__more btn btn--ghost";
      more.textContent = `Ver todo el catálogo (${items.length} vehículos)`;
      more.addEventListener("click", () => {
        expanded = true;
        render({ animate: true });
      });
      grid.append(more);
    }

    // Animación al bajar: cada ficha aparece cuando entra en pantalla.
    observeReveal(cards);

    if (animate && hasRendered) flashGrid();
    hasRendered = true;
  };

  const syncTypeOptions = () => {
    if (!typeField) return;
    const categories = collectCategories(resolveVehicles())
      .slice(1)
      .sort((a, b) => a.localeCompare(b, "es"));
    const current = typeField.value || activeFilters.category;
    typeField.textContent = "";
    for (const category of ["Todas", ...categories]) {
      const option = doc.createElement("option");
      option.value = category;
      option.textContent = category;
      typeField.append(option);
    }
    typeField.value = current === "Todas" || categories.includes(current) ? current : "Todas";
  };

  const syncBrandOptions = () => {
    if (!brandField) return;
    const brands = collectBrands(resolveVehicles());
    const current = brandField.value || activeFilters.brand;
    brandField.textContent = "";

    const all = doc.createElement("option");
    all.value = "";
    all.textContent = "Todas";
    brandField.append(all);

    for (const brand of brands) {
      const option = doc.createElement("option");
      option.value = brand;
      option.textContent = brand;
      brandField.append(option);
    }
    brandField.value = brands.includes(current) ? current : "";
  };

  const scrollToCatalog = () => {
    const section = doc.getElementById("catalogo");
    if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const applyFilters = ({ scroll = false, animate = false } = {}) => {
    activeFilters = readFilters();
    render({ animate });
    if (scroll) scrollToCatalog();
  };

  const selectCategory = (category) => {
    if (typeField) typeField.value = category;
    applyFilters({ scroll: true, animate: true });
  };

  typeField?.addEventListener("change", () => applyFilters({ scroll: true, animate: true }));
  brandField?.addEventListener("change", () => applyFilters({ scroll: true, animate: true }));
  for (const field of [kmMinField, kmMaxField, yearMinField, yearMaxField]) {
    // Mientras escribe no se mueve la página ni se anima la grilla; al
    // confirmar (change) sí.
    field?.addEventListener("input", () => applyFilters());
    field?.addEventListener("change", () => applyFilters({ scroll: true, animate: true }));
  }

  resetButton?.addEventListener("click", () => {
    if (typeField) typeField.value = "Todas";
    if (brandField) brandField.value = "";
    for (const field of [kmMinField, kmMaxField, yearMinField, yearMaxField]) {
      if (field) field.value = "";
    }
    applyFilters({ scroll: true, animate: true });
  });

  const refresh = () => {
    loaded = true;
    syncTypeOptions();
    syncBrandOptions();
    syncNewArrivals(resolveVehicles());
    applyFilters();
  };

  const showUnavailable = () => {
    loaded = true;
    grid.textContent = "";
    const message = doc.createElement("p");
    message.className = "catalog__empty";
    message.textContent = "No pudimos cargar el catálogo. Revisá la conexión y recargá la página.";
    grid.append(message);
  };

  return {
    selectCategory,
    refresh,
    getCategory: () => activeFilters.category,
    showUnavailable,
  };
}
