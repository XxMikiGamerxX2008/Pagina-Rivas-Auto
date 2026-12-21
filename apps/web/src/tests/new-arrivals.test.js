import { readFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { initCatalog } from "../js/catalog.js";

/**
 * S13: "Nuevos ingresos", un carrusel con los últimos 5 vehículos en ingresar,
 * inyectado justo antes del catálogo principal.
 *
 * Las pruebas miran el resultado por la interfaz pública (`initCatalog`): la
 * sección inyectada, las fichas que reusa del catálogo, las flechas y el
 * freno por `prefers-reduced-motion`. El fake de DOM cubre solo lo que el
 * render usa (createElement, append, insertBefore, remove, atributos, dataset,
 * classList, listeners y `disabled`), así que no trae dependencias de DOM.
 */
function createElement(tagName) {
  const node = {
    tagName: String(tagName).toUpperCase(),
    children: [],
    attributes: {},
    dataset: {},
    listeners: {},
    className: "",
    style: {},
    ownText: "",
    parent: null,
    disabled: false,
    append(...items) {
      for (const item of items) {
        item.parent = node;
        node.children.push(item);
      }
    },
    insertBefore(item, reference) {
      const index = reference ? node.children.indexOf(reference) : -1;
      if (index === -1) return item;
      item.parent = node;
      node.children.splice(index, 0, item);
      return item;
    },
    remove() {
      const parent = node.parent;
      if (!parent) return;
      const index = parent.children.indexOf(node);
      if (index !== -1) parent.children.splice(index, 1);
      node.parent = null;
    },
    setAttribute(name, value) {
      node.attributes[name] = String(value);
    },
    getAttribute(name) {
      return Object.hasOwn(node.attributes, name) ? node.attributes[name] : null;
    },
    removeAttribute(name) {
      delete node.attributes[name];
    },
    addEventListener(type, handler) {
      (node.listeners[type] ??= []).push(handler);
    },
    classList: {
      add(...names) {
        const set = new Set(node.className.split(/\s+/).filter(Boolean));
        for (const name of names) set.add(name);
        node.className = [...set].join(" ");
      },
      remove(...names) {
        const drop = new Set(names);
        node.className = node.className
          .split(/\s+/)
          .filter((name) => name && !drop.has(name))
          .join(" ");
      },
      contains(name) {
        return node.className.split(/\s+/).includes(name);
      },
    },
  };

  Object.defineProperty(node, "textContent", {
    get: () => node.ownText + node.children.map((child) => child.textContent).join(""),
    set: (value) => {
      node.ownText = value === null || value === undefined ? "" : String(value);
      node.children.length = 0;
    },
  });

  // La sección nueva se cuelga del contenedor de la home: el código real usa
  // `parentNode` + `insertBefore`, así que el fake expone lo mismo.
  Object.defineProperty(node, "parentNode", { get: () => node.parent });

  return node;
}

function createFakeDocument() {
  const home = createElement("div");
  const catalogo = createElement("section");
  catalogo.className = "section";
  catalogo.setAttribute("id", "catalogo");
  home.append(catalogo);

  const grid = createElement("div");
  grid.className = "catalog__grid";
  const filters = createElement("details");
  filters.className = "catalog__filters";

  const byId = {
    "view-home": home,
    catalogo,
    "catalog-grid": grid,
    "catalog-filters": filters,
    "catalog-filter-type": createElement("select"),
  };

  return {
    home,
    catalogo,
    grid,
    createElement,
    getElementById: (id) => byId[id] ?? null,
  };
}

function descendants(node) {
  const found = [];
  for (const child of node.children) {
    found.push(child, ...descendants(child));
  }
  return found;
}

const byClass = (node, className) =>
  descendants(node).filter((child) => child.className.split(/\s+/).includes(className));

/** Stock ya ordenado por ingreso (created_at desc): el primero es el último. */
const STOCK = Array.from({ length: 7 }, (_, index) => ({
  id: `auto-${index}`,
  name: `Auto ${index}`,
  category: index % 2 === 0 ? "SUV" : "Pickup",
  brand: "Ford",
  year: "2023",
  km: "10.000 km",
  version: "Base",
  image: `/img/ig/stock/auto-${index}-1200.webp`,
}));

const NEWEST_FIVE = STOCK.slice(0, 5);

/** Escritorio: tres fichas por vista. Sin la consulta de ancho, una. */
function useViewport({ desktop = true, reduceMotion = false } = {}) {
  globalThis.matchMedia = (query) => ({
    matches: query.includes("prefers-reduced-motion")
      ? reduceMotion
      : query.includes("min-width: 601px")
        ? desktop
        : false,
  });
}

function renderCatalogue(stock = STOCK) {
  const doc = createFakeDocument();
  const catalog = initCatalog({ doc, vehicles: stock });
  catalog.refresh();
  return { doc, catalog };
}

const sectionOf = (doc) => byClass(doc.home, "new-arrivals")[0];
const slidesOf = (section) => byClass(section, "new-arrivals__slide");
const activeSlides = (section) =>
  slidesOf(section).filter((slide) => slide.getAttribute("aria-current") === "true");
const trackOf = (section) => byClass(section, "new-arrivals__track")[0];
const arrowOf = (section, direction) => byClass(section, `new-arrivals__arrow--${direction}`)[0];
const click = (node) => {
  expect(node.listeners.click?.length).toBe(1);
  node.listeners.click[0]();
};

/**
 * Arrastre (S26): el carrusel se maneja con eventos de puntero sobre el carril.
 * El fake no trae DOM real, así que el ancho del carril se declara a mano
 * (`clientWidth`): el paso es ancho / fichas por vista. Con 900 px y tres
 * fichas por vista cada ficha mide 300 px.
 */
const fire = (node, type, options = {}) => {
  const handlers = node.listeners[type] ?? [];
  expect(handlers.length).toBeGreaterThan(0);
  const event = {
    button: 0,
    pointerId: 1,
    clientX: 0,
    defaultPrevented: false,
    propagationStopped: false,
    ...options,
  };
  event.preventDefault = () => {
    event.defaultPrevented = true;
  };
  event.stopPropagation = () => {
    event.propagationStopped = true;
  };
  for (const handler of handlers) handler(event);
  return event;
};

function prepareDrag(section, clientWidth) {
  const track = trackOf(section);
  track.clientWidth = clientWidth;
  return {
    down: (clientX) => fire(track, "pointerdown", { clientX }),
    move: (clientX) => fire(track, "pointermove", { clientX }),
    up: (clientX) => fire(track, "pointerup", { clientX }),
    click: () => fire(track, "click", {}),
    track,
  };
}

const desktopStep = 100 / 3;

const settledIndex = (section) => section.getAttribute("data-carousel-index");
const liveIndex = (section) => Math.round(Number(section.getAttribute("data-carousel-index")));

/** Regla CSS por selector exacto (sin anidar), para leer la hoja como texto. */
const cssRule = (css, selector) => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`))?.[1];
};

afterEach(() => {
  delete globalThis.matchMedia;
});

describe("new arrivals carousel (S13)", () => {
  it("sits right before the main catalogue, with the five newest vehicles", () => {
    useViewport();
    const { doc } = renderCatalogue();
    const section = sectionOf(doc);

    expect(section).toBeDefined();
    // Una sola sección, dentro de la home y pegada al catálogo (no antes del
    // banner ni dentro de la grilla, que es donde vive la promo/financiación).
    expect(byClass(doc.home, "new-arrivals")).toEqual([section]);
    expect(section.parent).toBe(doc.home);
    expect(doc.home.children.indexOf(section)).toBe(doc.home.children.indexOf(doc.catalogo) - 1);
    expect(byClass(doc.grid, "new-arrivals")).toEqual([]);

    // Los últimos 5 en ingresar, en el orden en que llegan desde la base
    // (created_at descendente): ni uno más, ni uno menos.
    const names = byClass(section, "vehicle-card__name").map((node) => node.ownText);
    expect(names).toEqual(NEWEST_FIVE.map((vehicle) => vehicle.name));
    expect(slidesOf(section)).toHaveLength(5);
  });

  it("reuses the catalogue card, so every square links to its own file", () => {
    useViewport();
    const { doc } = renderCatalogue();
    const section = sectionOf(doc);

    // Misma tarjeta que el catálogo: artículo + enlace único de ficha.
    expect(byClass(section, "vehicle-card")).toHaveLength(5);
    const links = byClass(section, "vehicle-card__link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      NEWEST_FIVE.map((vehicle) => `#/vehiculo/${vehicle.id}`),
    );
    expect(byClass(section, "vehicle-card__cta")).toHaveLength(5);
    for (const link of links) {
      expect(link.getAttribute("aria-label")).toContain("Ver ficha técnica de");
    }
  });

  it("labels the region and gives both arrows an accessible name", () => {
    useViewport();
    const { doc } = renderCatalogue();
    const section = sectionOf(doc);

    expect(section.getAttribute("aria-label")).toBe("Nuevos ingresos");
    expect(trackOf(section).getAttribute("role")).toBe("group");
    expect(trackOf(section).getAttribute("aria-roledescription")).toBe("carrusel");
    expect(arrowOf(section, "prev").getAttribute("aria-label")).toBe(
      "Ver el vehículo anterior de Nuevos ingresos",
    );
    expect(arrowOf(section, "next").getAttribute("aria-label")).toBe(
      "Ver el siguiente vehículo de Nuevos ingresos",
    );
  });

  it("starts on the newest card, emphasised, with no way back", () => {
    useViewport();
    const { doc } = renderCatalogue();
    const section = sectionOf(doc);
    const slides = slidesOf(section);

    expect(activeSlides(section)).toEqual([slides[0]]);
    expect(slides[0].classList.contains("is-active")).toBe(true);
    expect(section.getAttribute("data-carousel-index")).toBe("0");
    expect(trackOf(section).style.transform).toBe("translateX(-0%)");
    expect(arrowOf(section, "prev").disabled).toBe(true);
    expect(arrowOf(section, "next").disabled).toBe(false);
  });

  it("slides the visible card forward and back with the side arrows", () => {
    useViewport({ desktop: true });
    const { doc } = renderCatalogue();
    const section = sectionOf(doc);
    const slides = slidesOf(section);
    // Tres por vista: dos pasos llegan al final de los cinco.
    const step = 100 / 3;

    click(arrowOf(section, "next"));
    expect(activeSlides(section)).toEqual([slides[1]]);
    expect(section.getAttribute("data-carousel-index")).toBe("1");
    expect(trackOf(section).style.transform).toBe(`translateX(-${step}%)`);
    expect(arrowOf(section, "prev").disabled).toBe(false);
    expect(arrowOf(section, "next").disabled).toBe(false);

    click(arrowOf(section, "next"));
    expect(activeSlides(section)).toEqual([slides[2]]);
    expect(section.getAttribute("data-carousel-index")).toBe("2");
    expect(arrowOf(section, "next").disabled).toBe(true);

    click(arrowOf(section, "prev"));
    expect(activeSlides(section)).toEqual([slides[1]]);
    expect(section.getAttribute("data-carousel-index")).toBe("1");
    expect(trackOf(section).style.transform).toBe(`translateX(-${step}%)`);

    // En el extremo la flecha se apaga y no mueve nada más.
    click(arrowOf(section, "prev"));
    arrowOf(section, "prev").listeners.click[0]();
    expect(section.getAttribute("data-carousel-index")).toBe("0");
    expect(activeSlides(section)).toEqual([slides[0]]);
  });

  it("shows one card per view on a phone", () => {
    useViewport({ desktop: false });
    const { doc } = renderCatalogue();
    const section = sectionOf(doc);
    const slides = slidesOf(section);

    for (let index = 1; index <= 4; index += 1) {
      click(arrowOf(section, "next"));
      expect(activeSlides(section)).toEqual([slides[index]]);
      expect(trackOf(section).style.transform).toBe(`translateX(-${index * 100}%)`);
    }

    // Cuatro pasos recorren las cinco fichas de a una: no hay una sexta.
    expect(arrowOf(section, "next").disabled).toBe(true);
    click(arrowOf(section, "next"));
    expect(section.getAttribute("data-carousel-index")).toBe("4");
  });

  it("turns the slide off when the visitor asks for less motion", () => {
    useViewport({ desktop: true, reduceMotion: true });
    const { doc } = renderCatalogue();
    const section = sectionOf(doc);

    expect(section.getAttribute("data-motion")).toBe("off");

    // Sigue siendo usable: las flechas cambian la ficha, solo que sin deslizar.
    click(arrowOf(section, "next"));
    expect(section.getAttribute("data-carousel-index")).toBe("1");
  });

  it("skips the section entirely with fewer than five vehicles", () => {
    useViewport();
    const short = renderCatalogue(STOCK.slice(0, 4));
    expect(byClass(short.doc.home, "new-arrivals")).toEqual([]);
    // El catálogo sigue pintando sus fichas: la sección se saltea, no rompe.
    expect(byClass(short.doc.grid, "vehicle-card")).toHaveLength(4);
  });

  it("drops the section when a later refresh brings fewer than five", () => {
    useViewport();
    let stock = STOCK;
    const doc = createFakeDocument();
    const catalog = initCatalog({ doc, getVehicles: () => stock });
    catalog.refresh();
    expect(sectionOf(doc)).toBeDefined();

    stock = STOCK.slice(0, 4);
    catalog.refresh();
    expect(byClass(doc.home, "new-arrivals")).toEqual([]);
    // Queda la home como estaba: solo el catálogo, sin sección huérfana.
    expect(doc.home.children).toEqual([doc.catalogo]);
  });
});

describe("new arrivals drag (S26)", () => {
  it("stops the drag at the last card instead of sliding past the limit", () => {
    useViewport({ desktop: true });
    const { doc } = renderCatalogue();
    const section = sectionOf(doc);
    const drag = prepareDrag(section, 900);

    // Arrastre enorme hacia la izquierda: tres fichas y media cuando
    // solamente quedan dos posiciones por delante (último índice 2).
    drag.down(900);
    drag.move(-300);

    expect(settledIndex(section)).toBe("2");
    expect(trackOf(section).style.transform).toBe(`translateX(-${2 * desktopStep}%)`);
    expect(arrowOf(section, "next").disabled).toBe(true);
    expect(arrowOf(section, "prev").disabled).toBe(false);

    drag.up(-300);
    expect(settledIndex(section)).toBe("2");
    expect(trackOf(section).style.transform).toBe(`translateX(-${2 * desktopStep}%)`);
  });

  it("stops the drag at the first card on the other end", () => {
    useViewport({ desktop: true });
    const { doc } = renderCatalogue();
    const section = sectionOf(doc);
    const drag = prepareDrag(section, 900);

    drag.down(0);
    drag.move(1200);

    expect(settledIndex(section)).toBe("0");
    expect(trackOf(section).style.transform).toBe("translateX(-0%)");
    expect(arrowOf(section, "prev").disabled).toBe(true);
    expect(arrowOf(section, "next").disabled).toBe(false);

    drag.up(1200);
    expect(settledIndex(section)).toBe("0");
    expect(trackOf(section).style.transform).toBe("translateX(-0%)");
  });

  it("comes back when the same long drag turns around", () => {
    useViewport({ desktop: true });
    const { doc } = renderCatalogue();
    const section = sectionOf(doc);
    const drag = prepareDrag(section, 900);

    // Ida hasta el tope, vuelta hasta el otro tope, en un solo gesto.
    drag.down(900);
    drag.move(600);
    expect(settledIndex(section)).toBe("1");

    drag.move(300);
    expect(settledIndex(section)).toBe("2");

    drag.move(900);
    expect(settledIndex(section)).toBe("0");
    expect(trackOf(section).style.transform).toBe("translateX(-0%)");

    // Sigue de largo hacia atrás: el tope es la primera ficha, no "menos dos".
    drag.move(1500);
    expect(settledIndex(section)).toBe("0");

    drag.up(1500);
    expect(settledIndex(section)).toBe("0");
    expect(arrowOf(section, "prev").disabled).toBe(true);
    expect(arrowOf(section, "next").disabled).toBe(false);
  });

  it("snaps to the nearest card on release, animating the settle", () => {
    useViewport({ desktop: true });
    const { doc } = renderCatalogue();
    const section = sectionOf(doc);
    const drag = prepareDrag(section, 900);

    drag.down(900);
    drag.move(480);
    // 420 px de arrastre = 1,4 fichas: se ve la segunda, todavía sin asentar.
    const track = trackOf(section);
    expect(track.style.transition).toBe("none");
    expect(settledIndex(section)).toBe("1");
    expect(track.style.transform).toBe(`translateX(-${1.4 * desktopStep}%)`);

    drag.up(480);
    // Al soltar cae en la ficha más cercana y vuelve la transición de CSS.
    expect(track.style.transition).toBe("");
    expect(settledIndex(section)).toBe("1");
    expect(track.style.transform).toBe(`translateX(-${1 * desktopStep}%)`);
    expect(activeSlides(section)).toEqual([slidesOf(section)[1]]);
    expect(arrowOf(section, "prev").disabled).toBe(false);
    expect(arrowOf(section, "next").disabled).toBe(false);
  });

  it("keeps the arrows working from the dragged index", () => {
    useViewport({ desktop: true });
    const { doc } = renderCatalogue();
    const section = sectionOf(doc);
    const drag = prepareDrag(section, 900);

    drag.down(900);
    drag.move(480);
    drag.up(480);
    expect(settledIndex(section)).toBe("1");

    click(arrowOf(section, "next"));
    expect(settledIndex(section)).toBe("2");
    expect(arrowOf(section, "next").disabled).toBe(true);

    click(arrowOf(section, "prev"));
    expect(settledIndex(section)).toBe("1");
    expect(trackOf(section).style.transform).toBe(`translateX(-${1 * desktopStep}%)`);
  });

  it("clamps at the last of five cards on a phone, one per view", () => {
    useViewport({ desktop: false });
    const { doc } = renderCatalogue();
    const section = sectionOf(doc);
    const drag = prepareDrag(section, 375);

    drag.down(600);
    drag.move(-1400);

    expect(settledIndex(section)).toBe("4");
    expect(trackOf(section).style.transform).toBe("translateX(-400%)");
    expect(arrowOf(section, "next").disabled).toBe(true);

    // Y se puede volver: el gesto contrario recorre las fichas anteriores.
    drag.move(600);
    expect(settledIndex(section)).toBe("0");
    expect(liveIndex(section)).toBe(0);
    drag.up(600);
    expect(arrowOf(section, "prev").disabled).toBe(true);
  });

  it("snaps instantly when the visitor asks for less motion", () => {
    useViewport({ desktop: true, reduceMotion: true });
    const { doc } = renderCatalogue();
    const section = sectionOf(doc);
    const drag = prepareDrag(section, 900);

    expect(section.getAttribute("data-motion")).toBe("off");

    drag.down(900);
    drag.move(480);
    expect(trackOf(section).style.transition).toBe("none");

    drag.up(480);
    expect(settledIndex(section)).toBe("1");
    expect(trackOf(section).style.transition).toBe("none");
  });

  it("swallows the click that closes a drag but keeps a plain tap", () => {
    useViewport({ desktop: true });
    const { doc } = renderCatalogue();
    const section = sectionOf(doc);
    const drag = prepareDrag(section, 900);

    drag.down(900);
    drag.move(480);
    drag.up(480);
    expect(drag.click().defaultPrevented).toBe(true);
    // El bloqueo es de un solo clic: el siguiente toque vuelve a navegar.
    expect(drag.click().defaultPrevented).toBe(false);

    // Un toque sin arrastre deja pasar el clic hacia la ficha.
    drag.down(900);
    drag.up(900);
    expect(drag.click().defaultPrevented).toBe(false);
  });
});

describe("new arrivals drag styling (S26)", () => {
  const css = readFileSync(join(import.meta.dirname, "..", "css", "components.css"), "utf8");

  it("clips in a wrapper, never on the element that is translated", () => {
    // El bug de S26: con `overflow: hidden` en el propio carril, la ventana de
    // recorte viaja con el `translateX` y el carrusel se sale de su columna en
    // lugar de mostrar otras fichas.
    const trackRule = cssRule(css, ".new-arrivals__track");
    expect(trackRule).toBeDefined();
    expect(trackRule).not.toContain("overflow: hidden");

    const windowRule = cssRule(css, ".new-arrivals__window");
    expect(windowRule).toBeDefined();
    expect(windowRule).toContain("overflow: hidden");
  });

  it("puts a clipping window between the viewport and the track", () => {
    useViewport({ desktop: true });
    const { doc } = renderCatalogue();
    const section = sectionOf(doc);
    const track = trackOf(section);

    expect(byClass(section, "new-arrivals__window")).toEqual([track.parent]);
    expect(track.parent.className.split(/\s+/)).toContain("new-arrivals__window");
  });

  it("hands horizontal gestures to the carousel and keeps vertical scroll", () => {
    const [, rule] = css.match(/\.new-arrivals__track\s*\{([^}]*)\}/) ?? [];
    expect(rule).toBeDefined();
    expect(rule).toContain("touch-action: pan-y");
  });

  it("drops the slide transition while the pointer is down", () => {
    const [, rule] =
      css.match(/\.new-arrivals\[data-dragging\] \.new-arrivals__track\s*\{([^}]*)\}/) ?? [];
    expect(rule).toBeDefined();
    expect(rule).toContain("transition: none");
  });
});

describe("financing carousel geometry (S26 follow-up)", () => {
  const css = readFileSync(join(import.meta.dirname, "..", "css", "components.css"), "utf8");

  /** Con cuatro autos la grilla no se colapsa: entra la tarjeta de planes. */
  const renderPromo = () => {
    useViewport({ desktop: true });
    const { doc } = renderCatalogue(STOCK.slice(0, 4));
    const carousel = byClass(doc.grid, "financing-carousel")[0];
    expect(carousel).toBeDefined();
    return carousel;
  };

  it("clips in a wrapper so the offset reveals the next plan", () => {
    // La pista se traduce: el recorte tiene que vivir en un padre que no se
    // mueve. Si el `overflow: hidden` está en la pista, la ventana de recorte
    // viaja con el `translateX` y el plan no entra en la vista.
    const trackRule = cssRule(css, ".financing-carousel__track");
    expect(trackRule).toBeDefined();
    expect(trackRule).not.toContain("overflow: hidden");

    const windowRule = cssRule(css, ".financing-carousel__window");
    expect(windowRule).toBeDefined();
    expect(windowRule).toContain("overflow: hidden");

    const carousel = renderPromo();
    const track = byClass(carousel, "financing-carousel__track")[0];
    expect(byClass(carousel, "financing-carousel__window")).toEqual([track.parent]);
    expect(track.parent.className.split(/\s+/)).toContain("financing-carousel__window");

    // Un plan por vista: su ancho es el 100% del carril recortado.
    expect(cssRule(css, ".financing-plan")).toContain("flex: 0 0 100%");
  });

  it("moves exactly one full plan per tap, so the active one stays in view", () => {
    const carousel = renderPromo();
    const track = byClass(carousel, "financing-carousel__track")[0];
    const plans = byClass(carousel, "financing-plan");
    const next = byClass(carousel, "financing-carousel__arrow--next")[0];
    const prev = byClass(carousel, "financing-carousel__arrow--prev")[0];

    const activeIndex = () => plans.findIndex((plan) => plan.classList.contains("is-active"));
    // Un paso equivale a un ancho de plan: el activo queda pegado al borde
    // izquierdo de la ventana, entero dentro de la vista.
    expect(track.style.transform).toBe("translateX(-0%)");
    expect(activeIndex()).toBe(0);

    let steps = 0;
    while (!next.disabled && steps < 5) {
      click(next);
      steps += 1;
      expect(track.style.transform).toBe(`translateX(-${steps * 100}%)`);
      expect(activeIndex()).toBe(steps);
    }
    expect(steps).toBe(2);
    expect(next.disabled).toBe(true);

    click(prev);
    expect(track.style.transform).toBe("translateX(-100%)");
    expect(activeIndex()).toBe(1);
  });
});

describe("new arrivals styling (S13)", () => {
  const css = readFileSync(
    join(import.meta.dirname, "..", "css", "components.css"),
    "utf8",
  );

  it("slides slowly (450–600 ms) and stops under prefers-reduced-motion", () => {
    const [, rule] = css.match(/\.new-arrivals__track\s*\{([^}]*)\}/) ?? [];
    expect(rule).toBeDefined();
    const duration = Number(/transition:\s*transform\s+(\d+)ms/.exec(rule)?.[1]);
    expect(duration).toBeGreaterThanOrEqual(450);
    expect(duration).toBeLessThanOrEqual(600);

    // Menos movimiento: el propio JS marca data-motion y el CSS lo apaga.
    const still = css.match(
      /\.new-arrivals\[data-motion="off"\][^{]*\{([^}]*)\}/,
    )?.[1];
    expect(still).toContain("transition: none");
  });

  it("keeps delicate frames and a small gap between squares", () => {
    // Las fichas del carrusel son las del catálogo: marco fino, sin sombra.
    const [, card] = css.match(/(?:^|\n)\.vehicle-card\s*\{([^}]*)\}/) ?? [];
    expect(card).toBeDefined();
    expect(card).toContain("border: 1px solid var(--line)");
    expect(card).not.toContain("box-shadow");

    // Poco espacio entre cuadrado y cuadrado: medio rem de aire compartido.
    const [, track] = css.match(/\.new-arrivals__track\s*\{([^}]*)\}/) ?? [];
    expect(track).toBeDefined();
    expect(track).toContain("--new-arrivals-gap: 0.5rem");

    // La ficha principal resalta con el acento, sin sombras pesadas.
    const [, active] =
      css.match(/\.new-arrivals__slide\.is-active \.vehicle-card\s*\{([^}]*)\}/) ?? [];
    expect(active).toBeDefined();
    expect(active).toContain("border-color: var(--accent-primary)");
    expect(active).not.toContain("box-shadow");
  });
});
