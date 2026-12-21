/**
 * Filtros del panel superior (supuesto S7).
 *
 * - Estado en memoria con Zustand: al recargar la demo los filtros vuelven a
 *   "Todas las sucursales". La persistencia en localStorage es un ajuste de la
 *   Fase 2 (ver docs/roadmap.md).
 * - Los filtros del panel se aplican ANTES de entregar las filas a AG Grid;
 *   los filtros por columna de la grilla actúan sobre ese subconjunto.
 * - `applyFilters` es una función pura: se puede probar sin DOM (Fase 4).
 */
import { create } from "zustand";
import {
  STATUS_EDITABLE_VALUES,
  type Vehicle,
  type VehicleStatus,
} from "../schemas/vehicle";

/** Valor centinela del selector "Todas las sucursales". */
export const ALL_BRANCHES = "all";
/** Valor centinela de los selectores "Todos". */
export const ALL_OPTION = "all";

export interface FiltersSnapshot {
  branchId: string;
  status: VehicleStatus | typeof ALL_OPTION;
  brand: string;
  mileageMin: string;
  mileageMax: string;
  priceMin: string;
  priceMax: string;
  yearMin: string;
  yearMax: string;
}

export const DEFAULT_FILTERS: FiltersSnapshot = {
  branchId: ALL_BRANCHES,
  status: ALL_OPTION,
  brand: ALL_OPTION,
  mileageMin: "",
  mileageMax: "",
  priceMin: "",
  priceMax: "",
  yearMin: "",
  yearMax: "",
};

/** Campos de rango: se guardan como texto para no pelear con el input vacío. */
export type RangeField =
  | "mileageMin"
  | "mileageMax"
  | "priceMin"
  | "priceMax"
  | "yearMin"
  | "yearMax";

interface FiltersState extends FiltersSnapshot {
  setBranchId: (branchId: string) => void;
  setStatus: (status: FiltersSnapshot["status"]) => void;
  setBrand: (brand: string) => void;
  setRange: (field: RangeField, value: string) => void;
  resetFilters: () => void;
}

export const useFiltersStore = create<FiltersState>()((set) => ({
  ...DEFAULT_FILTERS,
  setBranchId: (branchId) => set({ branchId }),
  setStatus: (status) => set({ status }),
  setBrand: (brand) => set({ brand }),
  setRange: (field, value) => set({ [field]: value.replace(/[^\d]/g, "") }),
  resetFilters: () => set({ ...DEFAULT_FILTERS }),
}));

// ---------------------------------------------------------------------------
// Utilidades puras
// ---------------------------------------------------------------------------

/** "" → null. Cualquier texto no numérico se ignora (el filtro no aplica). */
function toNumberOrNull(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === "") return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

const normalizeBrand = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

/**
 * Aplica los filtros del panel a la lista completa de vehículos.
 * Si un extremo del rango está vacío, ese lado no filtra.
 */
export function applyFilters(vehicles: Vehicle[], filters: FiltersSnapshot): Vehicle[] {
  const mileageMin = toNumberOrNull(filters.mileageMin);
  const mileageMax = toNumberOrNull(filters.mileageMax);
  const priceMin = toNumberOrNull(filters.priceMin);
  const priceMax = toNumberOrNull(filters.priceMax);
  const yearMin = toNumberOrNull(filters.yearMin);
  const yearMax = toNumberOrNull(filters.yearMax);
  const brand = filters.brand === ALL_OPTION ? null : normalizeBrand(filters.brand);

  return vehicles.filter((vehicle) => {
    if (filters.branchId !== ALL_BRANCHES && vehicle.branch_id !== filters.branchId) return false;
    if (filters.status !== ALL_OPTION && vehicle.status !== filters.status) return false;
    if (brand && normalizeBrand(vehicle.brand) !== brand) return false;
    if (mileageMin !== null && vehicle.mileage < mileageMin) return false;
    if (mileageMax !== null && vehicle.mileage > mileageMax) return false;
    if (yearMin !== null && vehicle.year < yearMin) return false;
    if (yearMax !== null && vehicle.year > yearMax) return false;
    // Una unidad "a consultar" no se puede afirmar dentro de un rango de
    // precio: con un filtro activo queda afuera, en vez de aparecer por 0.
    if (priceMin !== null || priceMax !== null) {
      if (vehicle.price === null || vehicle.price === undefined) return false;
      if (priceMin !== null && vehicle.price < priceMin) return false;
      if (priceMax !== null && vehicle.price > priceMax) return false;
    }
    return true;
  });
}

/** Cuántos filtros están activos: se usa para el badge y para el botón limpiar. */
export function countActiveFilters(filters: FiltersSnapshot): number {
  let count = 0;
  if (filters.branchId !== ALL_BRANCHES) count += 1;
  if (filters.status !== ALL_OPTION) count += 1;
  if (filters.brand !== ALL_OPTION) count += 1;
  if (filters.mileageMin.trim() !== "") count += 1;
  if (filters.mileageMax.trim() !== "") count += 1;
  if (filters.priceMin.trim() !== "") count += 1;
  if (filters.priceMax.trim() !== "") count += 1;
  if (filters.yearMin.trim() !== "") count += 1;
  if (filters.yearMax.trim() !== "") count += 1;
  return count;
}

/** Marcas distintas y ordenadas para el selector (derivadas del stock cargado). */
export function collectBrands(vehicles: Vehicle[]): string[] {
  const brands = new Set<string>();
  for (const vehicle of vehicles) {
    const brand = vehicle.brand?.trim();
    if (brand) brands.add(brand);
  }
  return [...brands].sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }));
}

/** Estados que el panel permite filtrar (solo disponible y reservado). */
export const STATUS_OPTIONS: readonly VehicleStatus[] = STATUS_EDITABLE_VALUES;
