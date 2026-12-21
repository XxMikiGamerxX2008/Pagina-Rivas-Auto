import { describe, expect, it } from "vitest";
import {
  buildColumnDefs,
  colorFechaIngresoKey,
} from "../features/vehicles/columns";
import type { Branch } from "../schemas/branch";
import {
  BRAND_VALUES,
  MODELS_BY_BRAND,
  STATUS_EDITABLE_VALUES,
  VEHICLE_CATEGORY_VALUES,
  type Vehicle,
} from "../schemas/vehicle";

const branches = [
  { id: "00000000-0000-4000-8000-00000000b001", name: "Eskina Gualeguaychú" },
] as unknown as Branch[];

const defs = buildColumnDefs(branches);

const defFor = (field: string) => defs.find((def) => def.field === field);

type Formatter = (params: { value: unknown; data?: unknown }) => string;

const format = (field: string, value: unknown): string | undefined => {
  const formatter = defFor(field)?.valueFormatter as unknown as Formatter | undefined;
  return formatter ? formatter({ value }) : undefined;
};

describe("columnas de la grilla", () => {
  it("expone los campos del catálogo sin Versión", () => {
    expect(defFor("slug")).toBeTruthy();
    expect(defFor("category")).toBeTruthy();
    expect(defFor("version")).toBeUndefined();
    expect(defFor("image_url")).toBeTruthy();
  });

  it("los deja editar en la grilla", () => {
    expect(defFor("slug")?.editable).toBe(true);
    expect(defFor("category")?.editable).toBe(true);
  });

  it("carga la foto con un selector de archivos, no como celda de texto", () => {
    const photo = defFor("image_url");
    expect(photo?.editable).toBe(false);
    expect(photo?.cellRenderer).toBeTruthy();
  });

  it("ofrece solo las categorías que admite la base", () => {
    const params = defFor("category")?.cellEditorParams as { values: string[] };
    expect(params.values).toEqual(["", ...VEHICLE_CATEGORY_VALUES]);
  });

  it("ofrece solo las marcas predefinidas", () => {
    const params = defFor("brand")?.cellEditorParams as { values: string[] };
    expect(params.values).toEqual([...BRAND_VALUES]);
  });

  it("el editor de Estado solo ofrece disponible y reservado", () => {
    const params = defFor("status")?.cellEditorParams as { values: string[] };
    expect(params.values).toEqual([...STATUS_EDITABLE_VALUES]);
  });

  it("la columna de publicación se rotula Visibilidad, no Estado", () => {
    expect(defFor("published")?.headerName).toBe("Visibilidad");
  });

  it("la condición del vehículo conserva su propia etiqueta", () => {
    expect(defFor("status")?.headerName).toBe("Condición");
  });

  it("no expone la columna Versión en la grilla", () => {
    expect(defFor("version")).toBeUndefined();
  });

  it("el Modelo ofrece precargados y extras en orden alfabético", () => {
    const withCatalog = buildColumnDefs(branches, undefined, {
      Toyota: ["Supra", "Corolla"],
    });
    const model = withCatalog.find((def) => def.field === "model");
    const selector = model?.cellEditorSelector as (params: {
      data?: { brand?: string } | null;
    }) => { params: { values: string[] } };
    expect(typeof selector).toBe("function");
    // Precargados + extras, todo alfabético: Corolla, Corolla Cross, Etios,
    // Hilux, Supra, SW4, Yaris.
    expect(selector({ data: { brand: "Toyota" } }).params.values).toEqual([
      "Corolla",
      "Corolla Cross",
      "Etios",
      "Hilux",
      "Supra",
      "SW4",
      "Yaris",
    ]);
  });

  it("cada marca trae al menos 3 modelos precargados", () => {
    for (const brand of BRAND_VALUES) {
      expect(MODELS_BY_BRAND[brand].length).toBeGreaterThanOrEqual(3);
    }
  });

  it("las listas precargadas vienen en orden alfabético", () => {
    const sorted = (list: readonly string[]) => [...list].sort((a, b) => a.localeCompare(b, "es"));
    expect([...BRAND_VALUES]).toEqual(sorted(BRAND_VALUES));
    expect([...VEHICLE_CATEGORY_VALUES]).toEqual(sorted(VEHICLE_CATEGORY_VALUES));
    for (const brand of BRAND_VALUES) {
      expect([...MODELS_BY_BRAND[brand]]).toEqual(sorted(MODELS_BY_BRAND[brand]));
    }
  });

  it("el editor de Año respeta 1970..año actual", () => {
    const params = defFor("year")?.cellEditorParams as { min?: number; max?: number };
    expect(params.min).toBe(1970);
    expect(params.max).toBe(new Date().getFullYear());
  });

  it("muestra un guion cuando el campo opcional está vacío", () => {
    expect(format("slug", null)).toBe("—");
    expect(format("category", "")).toBe("—");
  });

  it("deja el precio editable con un editor que acepta puntos de miles", () => {
    const price = defFor("price");
    expect(price?.editable).toBe(true);
    expect(price?.cellEditor).toBe("agTextCellEditor");
  });

  it("muestra un guion en el precio a consultar, no cero", () => {
    expect(format("price", null)).toBe("—");
    expect(format("price", undefined)).toBe("—");
  });

  it("traduce el estado a español en la celda", () => {
    expect(format("status", "available")).toBe("Disponible");
    expect(format("status", "sold")).toBe("Vendido");
    expect(format("status", "in_service")).toBe("En servicio");
  });

  it("traduce la sucursal y cae a un guion si no la conoce", () => {
    const formatter = defFor("branch_id")?.valueFormatter as unknown as Formatter;
    expect(formatter({ value: branches[0].id })).toBe("Eskina Gualeguaychú");
    expect(formatter({ value: "desconocida" })).toBe("—");
  });
});

describe("semáforo de Fecha ingreso (migración 010)", () => {
  const vehicle = (status: Vehicle["status"], daysAgo: number): Vehicle =>
    ({
      ...({} as Vehicle),
      id: `row-${status}-${daysAgo}`,
      listed_at: new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10),
      status,
    }) as Vehicle;

  it("verde para vendido sin importar los días", () => {
    expect(colorFechaIngresoKey(vehicle("sold", 200))).toBe("verde");
  });

  it("amarillo para fuera del local (no disponible e histórico)", () => {
    expect(colorFechaIngresoKey(vehicle("unavailable", 5))).toBe("amarillo");
    expect(colorFechaIngresoKey(vehicle("in_service", 5))).toBe("amarillo");
  });

  it("blanco para nuevo ingreso (menos de 30 días)", () => {
    expect(colorFechaIngresoKey(vehicle("available", 29))).toBe("blanco");
    expect(colorFechaIngresoKey(vehicle("reserved", 0))).toBe("blanco");
  });

  it("naranja entre 30 y 90 días", () => {
    expect(colorFechaIngresoKey(vehicle("available", 30))).toBe("naranja");
    expect(colorFechaIngresoKey(vehicle("available", 90))).toBe("naranja");
  });

  it("rojo a partir de 91 días", () => {
    expect(colorFechaIngresoKey(vehicle("available", 91))).toBe("rojo");
    expect(colorFechaIngresoKey(vehicle("available", 365))).toBe("rojo");
  });
});
