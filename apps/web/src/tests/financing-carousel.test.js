import { afterEach, describe, expect, it } from "vitest";

import { initCatalog } from "../js/catalog.js";

/**
 * S16: la tarjeta promo de financiación se reemplaza por un carrusel de planes
 * (12, 18 y 24 cuotas) dentro de la misma celda de la grilla del catálogo.
 *
 * Estas pruebas miran el resultado por la interfaz pública (`initCatalog`):
 * el carrusel, sus planes, las flechas y el CTA. El fake de DOM cubre solo lo
 * que el render usa (createElement, append, atributos, dataset, classList,
 * listeners y estado `disabled`), así los tests no traen dependencias.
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

  return node;
}

function createFakeDocument() {
  const grid = createElement("div");
  const filters = createElement("details");
  const byId = {
    "catalog-grid": grid,
    "catalog-filters": filters,
    "catalog-filter-type": createElement("select"),
  };

  return {
    grid,
    filters,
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
const byTag = (node, tagName) => descendants(node).filter((child) => child.tagName === tagName);

const STOCK = [
  {
    id: "ford-territory",
    name: "Ford Territory",
    category: "SUV",
    brand: "Ford",
    year: "2024",
    km: "0 km",
    version: "Titanium",
    image: "/img/ig/stock/ford-territory-1200.webp",
  },
  {
    id: "toyota-hilux",
    name: "Toyota Hilux",
    category: "Pickup",
    brand: "Toyota",
    year: "2022",
    km: "45.000 km",
    version: "SRX",
    image: "/img/ig/stock/toyota-hilux-1200.webp",
  },
];

const MANY = Array.from({ length: 6 }, (_, index) => ({
  id: `auto-${index}`,
  name: `Auto ${index}`,
  category: index % 2 === 0 ? "SUV" : "Pickup",
  year: "2023",
  km: "10.000 km",
  version: "Base",
  image: `/img/ig/stock/auto-${index}-1200.webp`,
}));

function renderCatalogue(page = STOCK) {
  const doc = createFakeDocument();
  const catalog = initCatalog({ doc, vehicles: page });
  catalog.refresh();
  const [carousel] = byClass(doc.grid, "financing-carousel");
  return { doc, catalog, carousel };
}

const plansOf = (carousel) => byClass(carousel, "financing-plan");
const activePlans = (carousel) =>
  plansOf(carousel).filter((plan) => plan.getAttribute("aria-current") === "true");
const click = (node) => {
  expect(node.listeners.click?.length).toBe(1);
  node.listeners.click[0]();
};

afterEach(() => {
  delete globalThis.matchMedia;
});

describe("financing plans carousel (S16)", () => {
  it("replaces the single promo card with one delicate card per plan", () => {
    const { doc, carousel } = renderCatalogue();

    // Una sola celda de la grilla: el carrusel, sin la vieja tarjeta promo al lado.
    expect(carousel).toBeDefined();
    expect(carousel.parent).toBe(doc.grid);
    expect(byClass(doc.grid, "promo-card")).toEqual([carousel]);

    const plans = plansOf(carousel);
    expect(plans).toHaveLength(3);
    expect(plans.map((plan) => byClass(plan, "financing-plan__amount")[0].ownText)).toEqual([
      "12",
      "18",
      "24",
    ]);
    for (const plan of plans) {
      expect(byClass(plan, "financing-plan__unit")[0].textContent).toBe("cuotas");
    }
  });

  it("keeps the 'Oportunidad del mes' / 'Financiación propia' framing", () => {
    const { carousel } = renderCatalogue();

    expect(byClass(carousel, "promo-card__eyebrow")[0].textContent).toBe("Oportunidad del mes");
    expect(byClass(carousel, "promo-card__title")[0].textContent).toBe("Financiación propia");
    expect(byClass(carousel, "promo-card__copy")[0].textContent).toContain("tasa preferencial");
    expect(byClass(carousel, "promo-card__copy")[0].textContent).toContain("permuta");
  });

  it("starts on the 12-cuota plan with only that card emphasised", () => {
    const { carousel } = renderCatalogue();
    const [prev, next] = [byClass(carousel, "financing-carousel__arrow--prev")[0], byClass(carousel, "financing-carousel__arrow--next")[0]];
    const track = byClass(carousel, "financing-carousel__track")[0];

    expect(activePlans(carousel)).toEqual([plansOf(carousel)[0]]);
    expect(carousel.getAttribute("data-carousel-index")).toBe("0");
    expect(track.style.transform).toBe("translateX(-0%)");

    // Sin plan anterior: la flecha izquierda arranca deshabilitada.
    expect(prev.disabled).toBe(true);
    expect(next.disabled).toBe(false);
  });

  it("moves the emphasised plan with the side arrows, forwards and back", () => {
    const { carousel } = renderCatalogue();
    const plans = plansOf(carousel);
    const track = byClass(carousel, "financing-carousel__track")[0];
    const prev = byClass(carousel, "financing-carousel__arrow--prev")[0];
    const next = byClass(carousel, "financing-carousel__arrow--next")[0];

    click(next);
    expect(activePlans(carousel)).toEqual([plans[1]]);
    expect(carousel.getAttribute("data-carousel-index")).toBe("1");
    expect(track.style.transform).toBe("translateX(-100%)");
    expect(prev.disabled).toBe(false);

    click(next);
    expect(activePlans(carousel)).toEqual([plans[2]]);
    expect(next.disabled).toBe(true);

    click(prev);
    expect(activePlans(carousel)).toEqual([plans[1]]);
    expect(track.style.transform).toBe("translateX(-100%)");
    expect(next.disabled).toBe(false);

    click(prev);
    expect(activePlans(carousel)).toEqual([plans[0]]);
    expect(prev.disabled).toBe(true);
  });

  it("exposes the plans as a labelled group for screen readers", () => {
    const { carousel } = renderCatalogue();
    const track = byClass(carousel, "financing-carousel__track")[0];

    expect(track.getAttribute("role")).toBe("group");
    expect(track.getAttribute("aria-roledescription")).toBe("carrusel");
    expect(track.getAttribute("aria-label")).toBe("Planes de financiación propia");
    expect(byClass(carousel, "financing-carousel__arrow--prev")[0].getAttribute("aria-label")).toBe(
      "Ver el plan de financiación anterior",
    );
    expect(byClass(carousel, "financing-carousel__arrow--next")[0].getAttribute("aria-label")).toBe(
      "Ver el siguiente plan de financiación",
    );
    for (const plan of plansOf(carousel)) {
      expect(plan.getAttribute("aria-roledescription")).toBe("plan");
    }
  });

  it("keeps the WhatsApp CTA wired to the contact dialog", () => {
    const { carousel } = renderCatalogue();
    const ctas = byTag(carousel, "A").filter((node) => "contactWhatsapp" in node.dataset);

    expect(ctas).toHaveLength(1);
    const [cta] = ctas;
    expect(cta.dataset.contactWhatsapp).toBe("");
    expect(cta.getAttribute("href")).toContain("wa.me/");
    expect(cta.getAttribute("target")).toBe("_blank");
    expect(cta.getAttribute("rel")).toBe("noopener");
    expect(cta.textContent).toBe("CONSULTAR FINANCIACIÓN");
  });

  it("slides gently, staying clickable, for visitors who allow motion", () => {
    const { carousel } = renderCatalogue();

    expect(carousel.getAttribute("data-motion")).toBe("on");
  });

  it("turns the slide off when the visitor asks for less motion", () => {
    globalThis.matchMedia = (query) => ({ matches: query.includes("prefers-reduced-motion") });
    const { carousel } = renderCatalogue();

    expect(carousel.getAttribute("data-motion")).toBe("off");

    // Sigue siendo un carrusel usable: cambia de plan, solo que sin deslizar.
    const next = byClass(carousel, "financing-carousel__arrow--next")[0];
    click(next);
    expect(activePlans(carousel)).toEqual([plansOf(carousel)[1]]);
  });
});

describe("carousel injection preserved", () => {
  it("still skips the carousel while the catalogue is collapsed or filtered", () => {
    const collapsed = renderCatalogue(MANY);
    expect(byClass(collapsed.doc.grid, "financing-carousel")).toEqual([]);

    globalThis.matchMedia = () => ({ matches: false });
    const filtered = renderCatalogue();
    filtered.catalog.selectCategory("SUV");
    expect(byClass(filtered.doc.grid, "financing-carousel")).toEqual([]);
  });

  it("still renders the carousel next to a short, unfiltered catalogue", () => {
    const { doc, carousel } = renderCatalogue();

    expect(byClass(doc.grid, "vehicle-card")).toHaveLength(2);
    expect(byClass(doc.grid, "financing-carousel")).toEqual([carousel]);
    // El carrusel no reemplaza fichas: quedan las dos de la página.
    expect(byClass(carousel, "vehicle-card")).toEqual([]);
  });
});
