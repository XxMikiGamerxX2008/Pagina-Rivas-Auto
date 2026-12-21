import { describe, expect, it } from "vitest";
import seed from "../demo/seed.json";
import {
  isEditableField,
  parseVehicleField,
  parseVehicleRow,
  parseVehicleRows,
  SLUG_PATTERN,
  VEHICLE_CATEGORY_VALUES,
} from "../schemas/vehicle";
import { applyFilters, DEFAULT_FILTERS } from "../store/useFiltersStore";

const BASE_ROW = {
  id: "00000000-0000-4000-8000-00000000a001",
  branch_id: "00000000-0000-4000-8000-00000000b101",
  brand: "Toyota",
  model: "Hilux",
  year: 2023,
  mileage: 45000,
  price: 42900000,
  status: "available",
  notes: "Detalle de prueba",
  vin: "8AJBA3CD5JR012847",
  domain: "AB123CD",
};

describe("precio con formato argentino", () => {
  it("acepta miles con puntos", () => {
    expect(parseVehicleField("price", "32.900.000")).toEqual({ ok: true, value: 32900000 });
  });

  it("acepta decimales con coma", () => {
    expect(parseVehicleField("price", "19.999,50")).toEqual({ ok: true, value: 19999.5 });
  });

  it("no confunde el punto decimal con miles", () => {
    expect(parseVehicleField("price", "1.5")).toEqual({ ok: true, value: 1.5 });
  });

  it("sigue aceptando el número plano y vaciando a NULL", () => {
    expect(parseVehicleField("price", "32900000")).toEqual({ ok: true, value: 32900000 });
    expect(parseVehicleField("price", "")).toEqual({ ok: true, value: null });
  });
});

describe("columna Precio ahora es opcional", () => {
  it("guarda NULL al vaciar la celda", () => {
    expect(parseVehicleField("price", "")).toEqual({ ok: true, value: null });
  });

  it("sigue aceptando un número escrito", () => {
    expect(parseVehicleField("price", "41900000")).toEqual({ ok: true, value: 41900000 });
  });

  it("rechaza un precio negativo", () => {
    expect(parseVehicleField("price", "-1").ok).toBe(false);
  });

  it("acepta una fila con price null", () => {
    const vehicle = parseVehicleRow({ ...BASE_ROW, price: null });
    expect(vehicle.price).toBeNull();
  });
});

describe("slug de la foto", () => {
  it("acepta minúsculas separadas por guiones", () => {
    expect(parseVehicleField("slug", "toyota-hilux")).toEqual({
      ok: true,
      value: "toyota-hilux",
    });
  });

  it("rechaza espacios y mayúsculas", () => {
    expect(parseVehicleField("slug", "Toyota Hilux").ok).toBe(false);
    expect(parseVehicleField("slug", "Toyota-Hilux").ok).toBe(false);
  });

  it("rechaza guiones repetidos o en los extremos", () => {
    expect(SLUG_PATTERN.test("-toyota")).toBe(false);
    expect(SLUG_PATTERN.test("toyota--hilux")).toBe(false);
    expect(SLUG_PATTERN.test("toyota-hilux-")).toBe(false);
  });

  it("se guarda vacío como NULL", () => {
    expect(parseVehicleField("slug", "")).toEqual({ ok: true, value: null });
  });
});

describe("categoría del catálogo", () => {
  it("acepta los valores que admite la base", () => {
    for (const category of VEHICLE_CATEGORY_VALUES) {
      expect(parseVehicleField("category", category)).toEqual({ ok: true, value: category });
    }
  });

  it("rechaza una categoría que no existe en el check de la base", () => {
    expect(parseVehicleField("category", "Camioneta").ok).toBe(false);
  });

  it("se guarda vacía como NULL", () => {
    expect(parseVehicleField("category", "")).toEqual({ ok: true, value: null });
  });
});

describe("versión fuera de la UI", () => {
  it("ya no es editable en el panel", () => {
    // El cast es a propósito: en runtime puede llegar cualquier nombre.
    expect(parseVehicleField("version" as never, "CD 4x4 SRV").ok).toBe(false);
    expect(isEditableField("version")).toBe(false);
  });

  it("una fila vieja con versión se sigue leyendo", () => {
    expect(parseVehicleRow({ ...BASE_ROW, version: "CD 4x4 SRV" }).version).toBe("CD 4x4 SRV");
  });
});

describe("estado editable", () => {
  it("acepta disponible, no disponible, reservado y vendido", () => {
    expect(parseVehicleField("status", "available")).toEqual({ ok: true, value: "available" });
    expect(parseVehicleField("status", "reserved")).toEqual({ ok: true, value: "reserved" });
    expect(parseVehicleField("status", "unavailable")).toEqual({ ok: true, value: "unavailable" });
    expect(parseVehicleField("status", "sold")).toEqual({ ok: true, value: "sold" });
  });

  it("rechaza el estado histórico", () => {
    expect(parseVehicleField("status", "in_service").ok).toBe(false);
  });

  it("una fila vieja con sold se sigue leyendo", () => {
    expect(parseVehicleRow({ ...BASE_ROW, status: "sold" }).status).toBe("sold");
  });
});

describe("marca predefinida", () => {
  it("acepta una marca de la lista", () => {
    expect(parseVehicleField("brand", "Toyota")).toEqual({ ok: true, value: "Toyota" });
  });

  it("rechaza una marca libre", () => {
    expect(parseVehicleField("brand", "Tesla").ok).toBe(false);
  });

  it("rechaza una fila con marca desconocida", () => {
    expect(() => parseVehicleRow({ ...BASE_ROW, brand: "Tesla" })).toThrow();
  });
});

describe("galería de fotos", () => {
  it("acepta un array de URLs https", () => {
    const vehicle = parseVehicleRow({
      ...BASE_ROW,
      photos: ["https://ejemplo.com/a.jpg", "https://ejemplo.com/b.jpg"],
    });
    expect(vehicle.photos).toHaveLength(2);
  });

  it("deja el array vacío si falta", () => {
    expect(parseVehicleRow(BASE_ROW).photos).toEqual([]);
  });

  it("rechaza una foto que no es https", () => {
    expect(() => parseVehicleRow({ ...BASE_ROW, photos: ["http://x.jpg"] })).toThrow();
  });
});

describe("foto del vehículo", () => {
  it("acepta una URL https y la guarda recortada", () => {
    expect(parseVehicleField("image_url", "https://ejemplo.com/foto.jpg")).toEqual({
      ok: true,
      value: "https://ejemplo.com/foto.jpg",
    });
  });

  it("acepta una imagen cargada como data URL (demo local)", () => {
    expect(parseVehicleField("image_url", "data:image/jpeg;base64,/9j/4AAQSkZJRg==")).toEqual({
      ok: true,
      value: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
    });
  });

  it("rechaza http y textos que no son URL", () => {
    expect(parseVehicleField("image_url", "http://ejemplo.com/foto.jpg").ok).toBe(false);
    expect(parseVehicleField("image_url", "no-es-url").ok).toBe(false);
  });

  it("se guarda vacía como NULL", () => {
    expect(parseVehicleField("image_url", "")).toEqual({ ok: true, value: null });
  });

  it("acepta una fila con foto remota", () => {
    const vehicle = parseVehicleRow({
      ...BASE_ROW,
      image_url: "https://ejemplo.com/foto.jpg",
    });
    expect(vehicle.image_url).toBe("https://ejemplo.com/foto.jpg");
  });
});

describe("campos editables", () => {
  it("expone los campos nuevos a la grilla", () => {
    expect(isEditableField("slug")).toBe(true);
    expect(isEditableField("category")).toBe(true);
    expect(isEditableField("image_url")).toBe(true);
  });
});

describe("seed de la demo", () => {
  it("pasa la validación aunque todavía no tenga los campos nuevos", () => {
    expect(() => parseVehicleRows(seed.vehicles)).not.toThrow();
    expect(parseVehicleRows(seed.vehicles)).toHaveLength(seed.vehicles.length);
  });

  it("mantiene el precio de las fichas existentes", () => {
    const vehicles = parseVehicleRows(seed.vehicles);
    expect(vehicles.every((vehicle) => vehicle.price !== null)).toBe(true);
  });
});

describe("rango de año 1970..actual", () => {
  it("rechaza años anteriores a 1970", () => {
    expect(parseVehicleField("year", 1969).ok).toBe(false);
    expect(parseVehicleField("year", "1950").ok).toBe(false);
  });

  it("rechaza el año próximo", () => {
    expect(parseVehicleField("year", new Date().getFullYear() + 1).ok).toBe(false);
  });

  it("acepta 1970 y el año actual", () => {
    expect(parseVehicleField("year", 1970)).toEqual({ ok: true, value: 1970 });
    expect(parseVehicleField("year", new Date().getFullYear()).ok).toBe(true);
  });
});

describe("filtro de año", () => {
  const newer = parseVehicleRow({ ...BASE_ROW, id: "newer", year: 2024 });
  const older = parseVehicleRow({ ...BASE_ROW, id: "older", year: 2010 });

  it("respeta el rango mínimo y máximo", () => {
    const filters = { ...DEFAULT_FILTERS, yearMin: "2015", yearMax: "2025" };
    expect(applyFilters([newer, older], filters).map((vehicle) => vehicle.id)).toEqual(["newer"]);
  });
});

describe("filtro de precio con unidades a consultar", () => {
  const priced = parseVehicleRow({ ...BASE_ROW, price: 30000000 });
  const toConsult = parseVehicleRow({ ...BASE_ROW, id: "otra-ficha", price: null });

  it("muestra la unidad a consultar cuando no hay rango de precio", () => {
    expect(applyFilters([priced, toConsult], DEFAULT_FILTERS)).toHaveLength(2);
  });

  it("la excluye al filtrar por precio, en lugar de contarla como cero", () => {
    const filters = { ...DEFAULT_FILTERS, priceMin: "20000000", priceMax: "45000000" };
    expect(applyFilters([priced, toConsult], filters)).toEqual([priced]);
  });
});

describe("dominio y VIN (migración 010)", () => {
  const daysAgo = (n: number) =>
    new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);

  it("normaliza el dominio a mayúsculas y valida el formato", () => {
    expect(parseVehicleField("domain", "ab123cd")).toEqual({ ok: true, value: "AB123CD" });
    expect(parseVehicleField("domain", "abc12").ok).toBe(false);
    expect(parseVehicleField("domain", "AB123CDX99").ok).toBe(false);
    expect(parseVehicleField("domain", "")).toEqual({ ok: true, value: null });
  });

  it("exige dominio o VIN en la fila completa", () => {
    const sinAmbos = { ...BASE_ROW, domain: null, vin: null };
    expect(() => parseVehicleRow(sinAmbos)).toThrow(/VIN es obligatorio/);
    expect(parseVehicleRow({ ...BASE_ROW, domain: null }).domain).toBeNull();
    expect(parseVehicleRow({ ...BASE_ROW, vin: null }).domain).toBe("AB123CD");
  });

  it("las notas son opcionales (decisión temporal a revisar)", () => {
    expect(parseVehicleField("notes", "").ok).toBe(true);
    expect(parseVehicleRow({ ...BASE_ROW, notes: null }).notes).toBeNull();
  });

  it("acepta campos nuevos: titular, fecha ingreso y publicación", () => {
    const row = parseVehicleRow({
      ...BASE_ROW,
      owner_name: "PEREZ JUAN",
      listed_at: daysAgo(5),
      published: true,
      published_at: daysAgo(5),
    });
    expect(row.owner_name).toBe("PEREZ JUAN");
    expect(row.published).toBe(true);
    expect(parseVehicleField("listed_at", "2026-13-45").ok).toBe(false);
  });
});
