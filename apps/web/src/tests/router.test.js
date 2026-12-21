import { describe, expect, it } from "vitest";

import {
  NAV_SECTION_IDS,
  navTargetForRoute,
  parseRoute,
  readingLine,
  resolveActiveSection,
  routeToHash,
} from "../js/router.js";

describe("parseRoute", () => {
  it("resolves the home route", () => {
    expect(parseRoute("").name).toBe("home");
    expect(parseRoute("#").name).toBe("home");
    expect(parseRoute("#/").name).toBe("home");
    expect(parseRoute("/").name).toBe("home");
  });

  it("resolves a vehicle detail route", () => {
    const route = parseRoute("#/vehiculo/ms-rx-150-ghost");
    expect(route.name).toBe("vehiculo");
    expect(route.params.id).toBe("ms-rx-150-ghost");
  });

  it("resolves the institutional page", () => {
    expect(parseRoute("#/nosotros").name).toBe("nosotros");
    expect(parseRoute("#/nosotros/").name).toBe("nosotros");
  });

  it("resolves legal placeholders", () => {
    const route = parseRoute("#/legal/privacidad");
    expect(route.name).toBe("legal");
    expect(route.params.slug).toBe("privacidad");
  });

  it("marks unknown routes as not found", () => {
    expect(parseRoute("#/cualquier-cosa").name).toBe("notfound");
    expect(parseRoute("#/vehiculo").name).toBe("notfound");
    expect(parseRoute("#/legal").name).toBe("notfound");
  });

  it("ignores stray slashes", () => {
    expect(parseRoute("##/vehiculo/x/").name).toBe("vehiculo");
  });
});

describe("readingLine", () => {
  it("sits below the fixed bar, inside the reading area", () => {
    expect(readingLine({ headerHeight: 58, viewportHeight: 900 })).toBe(328);
    expect(readingLine({ headerHeight: 58, viewportHeight: 812 })).toBeCloseTo(301.6, 5);
  });

  it("falls back to the header edge without a viewport", () => {
    expect(readingLine({ headerHeight: 58 })).toBe(58);
    expect(readingLine()).toBe(0);
  });

  it("still marks the section an anchor jump just left under the bar", () => {
    // El salto deja la sección a `--header-h` + 0.75rem: por debajo del borde
    // de la barra pero dentro de la franja de lectura, así el destino queda
    // marcado. Con la línea en el borde de la barra no se marcaba nada.
    const landed = [{ id: "catalogo", top: 70, bottom: 2400 }];
    const line = readingLine({ headerHeight: 58, viewportHeight: 900 });
    expect(resolveActiveSection(landed, line)).toBe("catalogo");
  });
});

describe("resolveActiveSection", () => {
  // Posiciones medidas desde el viewport: `top`/`bottom` de cada sección y la
  // línea de lectura, ya resuelta por `readingLine`.
  const line = readingLine({ headerHeight: 58, viewportHeight: 900 });
  const sections = [
    { id: "catalogo", top: 600, bottom: 2400 },
    { id: "nosotros", top: 2400, bottom: 3200 },
    { id: "contacto", top: 3200, bottom: 3600 },
    { id: "ubicacion", top: 3600, bottom: 4200 },
  ];

  it("follows the section that crosses the reading line", () => {
    expect(resolveActiveSection(sections, 620)).toBe("catalogo");
    expect(resolveActiveSection(sections, 2500)).toBe("nosotros");
    expect(resolveActiveSection(sections, 3300)).toBe("contacto");
    expect(resolveActiveSection(sections, 3700)).toBe("ubicacion");
  });

  it("marks nothing above the first section", () => {
    // Bienvenida y banner: ahí no hay sección que marcar y el marcador no
    // puede quedar pegado en Catálogo.
    expect(resolveActiveSection(sections, line)).toBeNull();
    expect(resolveActiveSection(sections, 0)).toBeNull();
    // Una sección que todavía está más abajo que la línea no manda.
    expect(resolveActiveSection(sections, 599)).toBeNull();
  });

  it("keeps the last section marked over the footer", () => {
    expect(resolveActiveSection(sections, 9000)).toBe("ubicacion");
  });

  it("resolves the section from its own box, not from the array order", () => {
    const shuffled = [sections[2], sections[0], sections[3], sections[1]];
    expect(resolveActiveSection(shuffled, 3300)).toBe("contacto");
    expect(resolveActiveSection(shuffled, 2500)).toBe("nosotros");
  });

  it("returns null when there are no sections to measure", () => {
    expect(resolveActiveSection([], line)).toBeNull();
  });

  it("keeps the nav order of the home sections", () => {
    expect(NAV_SECTION_IDS).toEqual(["catalogo", "nosotros", "contacto", "ubicacion"]);
  });
});

describe("navTargetForRoute", () => {
  it("maps the institutional page to its own item", () => {
    expect(navTargetForRoute({ name: "nosotros", params: {} })).toBe("nosotros");
  });

  it("leaves the home to the scroll-spy", () => {
    // En la home decide la sección que se está leyendo: Catálogo no es el
    // ítem por defecto (S6).
    expect(navTargetForRoute({ name: "home", params: {} })).toBeNull();
  });

  it("marks nothing for routes without an item", () => {
    expect(navTargetForRoute({ name: "legal", params: { slug: "aviso" } })).toBeNull();
    expect(navTargetForRoute({ name: "notfound", params: {} })).toBeNull();
    expect(navTargetForRoute(undefined)).toBeNull();
  });
});

describe("routeToHash", () => {
  it("round-trips every route", () => {
    const routes = [
      { name: "home", params: {} },
      { name: "vehiculo", params: { id: "auto-suv-20" } },
      { name: "nosotros", params: {} },
      { name: "legal", params: { slug: "aviso" } },
    ];

    for (const route of routes) {
      expect(parseRoute(routeToHash(route))).toEqual(route);
    }
  });

  it("falls back to home for unknown names", () => {
    expect(routeToHash({ name: "x", params: {} })).toBe("#/");
  });
});
