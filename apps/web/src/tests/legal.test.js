import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LEGAL_PAGES, LEGAL_SLUGS, legalLabel } from "../js/legal.js";

describe("legalLabel", () => {
  it("devuelve el rótulo visible de cada página", () => {
    expect(legalLabel("privacidad")).toBe("Política de privacidad");
    expect(legalLabel("consumidores")).toBe("Defensa de las y los consumidores");
    expect(legalLabel("aviso")).toBe("Aviso legal");
  });

  it("no filtra el slug técnico ni pierde las tildes", () => {
    expect(legalLabel("gestion")).toBe("Política de gestión");
    expect(legalLabel("gestion")).not.toContain("Gestion");
  });

  it("cae a Información cuando el slug no existe o viene vacío", () => {
    expect(legalLabel("desconocida")).toBe("Información");
    expect(legalLabel("")).toBe("Información");
    expect(legalLabel(undefined)).toBe("Información");
  });
});

describe("LEGAL_SLUGS", () => {
  it("conserva una entrada por página y sin repetir", () => {
    expect(LEGAL_SLUGS).toHaveLength(LEGAL_PAGES.length);
    expect(new Set(LEGAL_SLUGS).size).toBe(LEGAL_SLUGS.length);
  });

  it("cada página tiene un rótulo distinto del slug", () => {
    for (const page of LEGAL_PAGES) {
      expect(page.label).not.toBe(page.slug);
      expect(page.label.trim().length).toBeGreaterThan(0);
    }
  });
});

describe("footer del sitio", () => {
  it("anuncia cada página legal con el mismo rótulo que el título", () => {
    const html = readFileSync(join(import.meta.dirname, "..", "..", "index.html"), "utf8");
    const links = [...html.matchAll(/data-legal-link="([^"]+)"[^>]*>([^<]+)</g)].map(
      ([, slug, label]) => ({ slug, label: label.trim() }),
    );

    expect(links).toHaveLength(LEGAL_PAGES.length);
    for (const link of links) {
      expect(link.label).toBe(legalLabel(link.slug));
    }
  });
});
