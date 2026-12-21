import { afterEach, describe, expect, it } from "vitest";

import { initCatalog } from "../js/catalog.js";

/**
 * The card renderer only needs a tiny slice of the DOM API (`createElement`,
 * append, attributes, text). This fake keeps the tests dependency-free and
 * checks the cards through `initCatalog`, the public entry point.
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
    addEventListener(type, handler) {
      (node.listeners[type] ??= []).push(handler);
    },
    replaceWith(replacement) {
      const parent = node.parent;
      if (!parent) return;
      const index = parent.children.indexOf(node);
      if (index === -1) return;
      parent.children[index] = replacement;
      replacement.parent = parent;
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

function createFakeDocument({ withTypeField = false } = {}) {
  const grid = createElement("div");
  const filters = createElement("details");
  const typeField = withTypeField ? createElement("select") : null;

  const byId = {
    "catalog-grid": grid,
    "catalog-filters": filters,
    "catalog-filter-type": typeField,
  };

  return {
    grid,
    filters,
    typeField,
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

const byTag = (node, tagName) => descendants(node).filter((child) => child.tagName === tagName);
const byClass = (node, className) =>
  descendants(node).filter((child) => child.className.split(/\s+/).includes(className));

const STOCK = [
  {
    id: "ford-territory",
    name: "Ford Territory",
    category: "SUV",
    brand: "Ford",
    year: "2024",
    km: "0 km",
    version: "Titanium",
    // Foto subida desde el panel: URL remota, sin variantes -600/-1200.
    image: "https://abc.supabase.co/storage/v1/object/public/vehicle-photos/territory.webp",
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

function renderCards({ stock = STOCK, ...options } = {}) {
  const doc = createFakeDocument(options);
  const catalog = initCatalog({ doc, vehicles: stock });
  catalog.refresh();
  return { doc, catalog, cards: byClass(doc.grid, "vehicle-card") };
}

afterEach(() => {
  delete globalThis.matchMedia;
});

describe("vehicle card as a whole link (S20)", () => {
  it("renders exactly one card-level link per card, pointing at #/vehiculo/:id", () => {
    const { cards } = renderCards();

    expect(cards).toHaveLength(2);
    expect(cards.map((card) => byTag(card, "A").length)).toEqual([1, 1]);

    const links = cards.map((card) => byTag(card, "A")[0]);
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "#/vehiculo/ford-territory",
      "#/vehiculo/toyota-hilux",
    ]);
  });

  it("puts photo, name, specs and the CTA inside that single link", () => {
    const { cards } = renderCards();
    const [link] = byTag(cards[0], "A");

    expect(byClass(link, "vehicle-card__image")).toHaveLength(1);
    expect(byClass(link, "vehicle-card__name")[0].textContent).toBe("Ford Territory");
    expect(byClass(link, "mini-specs")[0].textContent).toContain("2024");
    expect(byClass(link, "mini-specs")[0].textContent).toContain("0 km");
    expect(byClass(link, "mini-specs")[0].textContent).toContain("Titanium");
    expect(link.textContent).toContain("Ver Ficha Técnica");
  });

  it("keeps the CTA and the card free of nested links or inner controls", () => {
    const { cards } = renderCards();
    const [link] = byTag(cards[0], "A");

    // El CTA sigue el estilo de botón pero no es un control: el enlace es uno solo.
    const cta = byClass(link, "vehicle-card__cta")[0];
    expect(cta).toBeDefined();
    expect(["SPAN", "STRONG", "EM"]).toContain(cta.tagName);
    expect(cta.textContent).toBe("Ver Ficha Técnica");

    expect(byTag(cards[0], "A")).toHaveLength(1);
    for (const tag of ["BUTTON", "INPUT", "SELECT", "TEXTAREA"]) {
      expect(byTag(cards[0], tag)).toEqual([]);
    }
  });

  it("announces the destination for screen readers", () => {
    const { cards } = renderCards();
    const [link] = byTag(cards[0], "A");
    expect(link.getAttribute("aria-label")).toBe("Ver ficha técnica de Ford Territory");
  });
});

describe("price badge on the card (maqueta Rivas)", () => {
  // Sin precio no hay placeholder: la tarjeta queda limpia.
  it("drops the price element from unpriced cards", () => {
    const { cards } = renderCards();

    expect(cards).toHaveLength(2);
    for (const card of cards) {
      expect(byClass(card, "vehicle-card__price")).toEqual([]);
    }
  });

  it("shows a neon price badge only when the stock carries a price", () => {
    const priced = { ...STOCK[1], price: 42900000 };
    const { cards } = renderCards({ stock: [priced] });
    const [card] = cards;
    const [link] = byTag(card, "A");
    const [price] = byClass(card, "vehicle-card__price");

    expect(price).toBeDefined();
    expect(price.textContent).toBe("$42.900.000");
    expect(link.textContent).not.toContain("Consultar precio");
    expect(link.textContent).not.toContain("IVA incluido");
  });

  it("shows the brand in green and the model after it", () => {
    const withBrand = { ...STOCK[0], brand: "Ford", name: "Ford Territory" };
    const { cards } = renderCards({ stock: [withBrand] });
    const [card] = cards;
    const [name] = byClass(card, "vehicle-card__name");
    const [brand] = byClass(card, "vehicle-card__brand");

    expect(name.textContent).toBe("Ford Territory");
    expect(brand.textContent).toBe("Ford");
  });

  it("adds the contact pill and the green location bar", () => {
    const { cards } = renderCards();
    for (const card of cards) {
      const [contact] = byClass(card, "vehicle-card__contact");
      const [place] = byClass(card, "vehicle-card__place");
      expect(contact.textContent).toContain("3446-505101");
      expect(contact.textContent).toContain("3446-349774");
      expect(place.textContent).toContain("Primera Junta 1022");
    }
  });

  it("keeps the card body to name, specs and the CTA", () => {
    const { cards } = renderCards();
    const [body] = byClass(cards[0], "vehicle-card__body");
    const classes = body.children.map((child) => child.className);

    expect(classes).toHaveLength(3);
    expect(classes[0]).toBe("vehicle-card__name");
    expect(classes[1]).toBe("mini-specs");
    expect(classes[2]).toContain("vehicle-card__cta");
  });
});

describe("card photos (S10)", () => {
  it("keeps the local 600w/1200w srcset for stock photos", () => {
    const { cards } = renderCards();
    const [image] = byClass(cards[1], "vehicle-card__image");

    expect(image.getAttribute("src")).toBe("/img/ig/stock/toyota-hilux-1200.webp");
    expect(image.getAttribute("srcset")).toBe(
      "/img/ig/stock/toyota-hilux-600.webp 600w, /img/ig/stock/toyota-hilux-1200.webp 1200w",
    );
    expect(image.getAttribute("sizes")).toContain("max-width: 640px");
  });

  it("renders panel photos without inventing a srcset, in a fixed media box", () => {
    const { cards } = renderCards();
    const [image] = byClass(cards[0], "vehicle-card__image");

    expect(image.getAttribute("src")).toContain("vehicle-photos/territory.webp");
    expect(image.getAttribute("srcset")).toBe(null);
    expect(image.getAttribute("width")).toBe("600");
    expect(image.getAttribute("height")).toBe("400");
    expect(image.getAttribute("loading")).toBe("lazy");
    expect(image.getAttribute("decoding")).toBe("async");
    expect(image.getAttribute("referrerpolicy")).toBe("no-referrer");

    const [media] = byClass(cards[0], "vehicle-card__media");
    expect(media.tagName).toBe("DIV");
    expect(media.getAttribute("data-tilt")).toBe("");
  });

  it("drops the shimmer and falls back to the silhouette when a photo breaks", () => {
    const { cards } = renderCards();
    const card = cards[0];
    const [media] = byClass(card, "vehicle-card__media");
    const [image] = byClass(card, "vehicle-card__image");

    expect(media.dataset.loaded).toBeUndefined();
    image.listeners.error[0]();

    expect(byClass(card, "vehicle-card__image")).toEqual([]);
    expect(byClass(card, "vehicle-art")).toHaveLength(1);
    expect(media.dataset.loaded).toBe("");
    // El enlace sigue siendo uno solo después del fallback.
    expect(byTag(card, "A")).toHaveLength(1);
  });
});

describe("subtle filter motion (S12)", () => {
  it("marks the grid for a short fade when a filter re-renders it", () => {
    const { doc, catalog } = renderCards({ withTypeField: true });

    expect(doc.grid.classList.contains("is-refreshing")).toBe(false);
    catalog.selectCategory("SUV");
    expect(doc.grid.classList.contains("is-refreshing")).toBe(true);
    expect(byClass(doc.grid, "vehicle-card")).toHaveLength(1);
  });

  it("does not animate the grid when the visitor asks for less motion", () => {
    globalThis.matchMedia = (query) => ({ matches: query.includes("prefers-reduced-motion") });
    const { doc, catalog } = renderCards({ withTypeField: true });

    catalog.selectCategory("SUV");
    expect(doc.grid.classList.contains("is-refreshing")).toBe(false);
  });
});

describe("catalog rendering preserved", () => {
  const many = Array.from({ length: 6 }, (_, index) => ({
    id: `auto-${index}`,
    name: `Auto ${index}`,
    category: index % 2 === 0 ? "SUV" : "Pickup",
    year: "2023",
    km: "10.000 km",
    version: "Base",
    image: `/img/ig/stock/auto-${index}-1200.webp`,
  }));

  it("still shows four cards plus the button that reveals the rest", () => {
    const doc = createFakeDocument();
    const catalog = initCatalog({ doc, vehicles: many });
    catalog.refresh();

    expect(byClass(doc.grid, "vehicle-card")).toHaveLength(4);
    const [more] = byClass(doc.grid, "catalog__more");
    expect(more.textContent).toBe("Ver todo el catálogo (6 vehículos)");

    more.listeners.click[0]();
    expect(byClass(doc.grid, "vehicle-card")).toHaveLength(6);
    expect(byClass(doc.grid, "catalog__more")).toEqual([]);
  });

  it("still appends the promo card next to a short catalogue", () => {
    const doc = createFakeDocument();
    const catalog = initCatalog({ doc, vehicles: many.slice(0, 2) });
    catalog.refresh();

    expect(byClass(doc.grid, "promo-card")).toHaveLength(1);
    expect(byClass(doc.grid, "promo-card")[0].textContent).toContain("Financiación propia");
  });
});
