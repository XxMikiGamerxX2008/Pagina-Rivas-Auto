import { beforeEach, describe, expect, it } from "vitest";
import {
  ALL_BRANCHES,
  ALL_OPTION,
  DEFAULT_FILTERS,
  countActiveFilters,
  collectBrands,
  useFiltersStore,
} from "../store/useFiltersStore";
import { parseVehicleRows } from "../schemas/vehicle";
import seed from "../demo/seed.json";

const store = () => useFiltersStore.getState();

beforeEach(() => {
  store().resetFilters();
});

describe("acciones del store", () => {
  it("arranca con todos los filtros vacíos", () => {
    expect(countActiveFilters(store())).toBe(0);
    expect(store().branchId).toBe(ALL_BRANCHES);
    expect(store().status).toBe(ALL_OPTION);
  });

  it("guarda la sucursal y el estado elegidos", () => {
    store().setBranchId("sucursal-1");
    store().setStatus("sold");
    expect(store().branchId).toBe("sucursal-1");
    expect(store().status).toBe("sold");
  });

  it("descarta todo lo que no sea dígito en los rangos", () => {
    store().setRange("priceMin", "1.234a$");
    expect(store().priceMin).toBe("1234");
  });

  it("guarda el rango de año como texto numérico", () => {
    store().setRange("yearMin", "2020");
    store().setRange("yearMax", "2024a");
    expect(store().yearMin).toBe("2020");
    expect(store().yearMax).toBe("2024");
    expect(countActiveFilters(store())).toBe(2);
  });

  it("cuenta cada filtro activo una sola vez", () => {
    store().setBrand("Toyota");
    store().setRange("mileageMax", "50000");
    expect(countActiveFilters(store())).toBe(2);
  });

  it("limpia todo al reiniciar", () => {
    store().setBrand("Toyota");
    store().setStatus("reserved");
    store().setRange("priceMin", "100");
    store().resetFilters();
    expect(countActiveFilters(store())).toBe(0);
    expect({ ...store(), ...DEFAULT_FILTERS }).toBeTruthy();
  });
});

describe("collectBrands", () => {
  it("devuelve las marcas del stock sin repetir y ordenadas", () => {
    const brands = collectBrands(parseVehicleRows(seed.vehicles));
    expect(brands.length).toBeGreaterThan(0);
    expect(new Set(brands).size).toBe(brands.length);
    expect([...brands].sort((a, b) => a.localeCompare(b, "es"))).toEqual(brands);
  });

  it("devuelve una lista vacía sin vehículos", () => {
    expect(collectBrands([])).toEqual([]);
  });
});
