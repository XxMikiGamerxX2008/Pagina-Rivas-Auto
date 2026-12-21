import { describe, expect, it } from "vitest";
import { filterCatalog, formatPrice, imageSet } from "../js/catalog.js";
import { collectCategories } from "../js/categories.js";

const FIXTURE = [
  { id: "a", name: "A", category: "SUV" },
  { id: "b", name: "B", category: "Pickup" },
  { id: "c", name: "C", category: "SUV" },
  { id: "d", name: "D", category: null },
];

describe("filterCatalog", () => {
  const offer = [
    { id: "a", category: "SUV", brand: "Toyota", kmValue: 10000, year: "2024" },
    { id: "b", category: "Pickup", brand: "Ford", kmValue: 50000, year: "2020" },
    { id: "c", category: "SUV", brand: "Toyota", kmValue: 80000, year: "2022" },
  ];

  it("filtra por tipo y por rango de kilómetros", () => {
    expect(filterCatalog(offer, { category: "SUV" }).map((vehicle) => vehicle.id)).toEqual(["a", "c"]);
    expect(filterCatalog(offer, { kmMax: 60000 }).map((vehicle) => vehicle.id)).toEqual(["a", "b"]);
  });

  it("filtra por marca", () => {
    expect(filterCatalog(offer, { brand: "Toyota" }).map((vehicle) => vehicle.id)).toEqual([
      "a",
      "c",
    ]);
    expect(filterCatalog(offer, { brand: "Ford" }).map((vehicle) => vehicle.id)).toEqual(["b"]);
  });

  it("filtra por rango de año", () => {
    expect(filterCatalog(offer, { yearMin: "2022" }).map((vehicle) => vehicle.id)).toEqual([
      "a",
      "c",
    ]);
    expect(filterCatalog(offer, { yearMax: "2021" }).map((vehicle) => vehicle.id)).toEqual(["b"]);
  });

  it("devuelve todo cuando los filtros están vacíos", () => {
    expect(filterCatalog(offer)).toHaveLength(3);
  });
});

describe("collectCategories", () => {
  it("antepone Todas y no repite categorías", () => {
    expect(collectCategories(FIXTURE)).toEqual(["Todas", "SUV", "Pickup"]);
  });

  it("ignora las fichas sin categoría", () => {
    expect(collectCategories(FIXTURE)).not.toContain(null);
  });

  it("devuelve solo Todas con el catálogo vacío", () => {
    expect(collectCategories([])).toEqual(["Todas"]);
  });

  it("respeta la etiqueta alternativa", () => {
    expect(collectCategories([], "Todos")).toEqual(["Todos"]);
  });
});

describe("imageSet", () => {
  it("arma el srcset de 600w y 1200w", () => {
    expect(imageSet("/img/ig/stock/toyota-hilux-1200.webp")).toBe(
      "/img/ig/stock/toyota-hilux-600.webp 600w, /img/ig/stock/toyota-hilux-1200.webp 1200w",
    );
  });

  it("no inventa un srcset para otros formatos", () => {
    expect(imageSet("/img/ig/stock/toyota-hilux.webp")).toBe(null);
    expect(imageSet(null)).toBe(null);
    expect(imageSet(undefined)).toBe(null);
  });
});

describe("formatPrice", () => {
  it("formatea en pesos sin decimales", () => {
    expect(formatPrice(42900000)).toContain("42.900.000");
  });

  it("muestra un guion cuando no hay precio, nunca cero", () => {
    expect(formatPrice(null)).toBe("—");
    expect(formatPrice(undefined)).toBe("—");
    expect(formatPrice("")).toBe("—");
    expect(formatPrice("a convenir")).toBe("—");
  });
});
