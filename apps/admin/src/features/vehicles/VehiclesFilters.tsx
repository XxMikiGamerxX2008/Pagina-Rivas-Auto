/**
 * Panel de filtros (supuesto S7).
 *
 * Los filtros viven en Zustand (`useFiltersStore`) y se aplican sobre la lista
 * completa de vehículos antes de entregarlos a la grilla. Los filtros por
 * columna de AG Grid actúan sobre ese subconjunto: dos capas complementarias.
 *
 * El selector de ubicación física vive acá, junto al resto de los filtros
 * (retoque del dueño, 2026-12): el header queda solo con marca y usuario.
 */
import { useShallow } from "zustand/react/shallow";
import type { Branch } from "../../schemas/branch";
import { STATUS_LABELS, type Vehicle } from "../../schemas/vehicle";
import {
  ALL_BRANCHES,
  ALL_OPTION,
  STATUS_OPTIONS,
  collectBrands,
  countActiveFilters,
  useFiltersStore,
  type FiltersSnapshot,
} from "../../store/useFiltersStore";

/** Piso y techo del filtro de año (mismo rango que la web pública). */
const MIN_YEAR = 1970;
const CURRENT_YEAR = new Date().getFullYear();

interface VehiclesFiltersProps {
  branches: Branch[];
  vehicles: Vehicle[];
}

export function VehiclesFilters({ branches, vehicles }: VehiclesFiltersProps) {
  const filters = useFiltersStore(
    useShallow((state): FiltersSnapshot => ({
      branchId: state.branchId,
      status: state.status,
      brand: state.brand,
      mileageMin: state.mileageMin,
      mileageMax: state.mileageMax,
      priceMin: state.priceMin,
      priceMax: state.priceMax,
      yearMin: state.yearMin,
      yearMax: state.yearMax,
    })),
  );
  const setStatus = useFiltersStore((state) => state.setStatus);
  const setBrand = useFiltersStore((state) => state.setBrand);
  const setBranchId = useFiltersStore((state) => state.setBranchId);
  const setRange = useFiltersStore((state) => state.setRange);
  const resetFilters = useFiltersStore((state) => state.resetFilters);

  const brands = collectBrands(vehicles);
  const activeCount = countActiveFilters(filters);

  return (
    <section className="filters" aria-labelledby="filters-title">
      <div className="filters__head">
        <h2 className="section-title" id="filters-title">
          Filtros
        </h2>
        <button
          type="button"
          className="button button--ghost"
          onClick={resetFilters}
          disabled={activeCount === 0}
        >
          Limpiar filtros{activeCount > 0 ? ` (${activeCount})` : ""}
        </button>
      </div>

      <div className="filters__group">
        <label className="filters__label" htmlFor="filter-branch">
          Ubicación física
        </label>
        <select
          id="filter-branch"
          className="filters__select"
          value={filters.branchId}
          onChange={(event) => setBranchId(event.target.value)}
        >
          <option value={ALL_BRANCHES}>Todas</option>
          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.name}
            </option>
          ))}
        </select>
      </div>

      <div className="filters__group">
        <span className="filters__label" id="label-km">
          Kilómetros
        </span>
        <div className="filters__range" role="group" aria-labelledby="label-km">
          <input
            className="filters__input"
            type="number"
            min={0}
            step={1000}
            inputMode="numeric"
            placeholder="Mín."
            aria-label="Kilometraje mínimo"
            value={filters.mileageMin}
            onChange={(event) => setRange("mileageMin", event.target.value)}
          />
          <span aria-hidden="true">–</span>
          <input
            className="filters__input"
            type="number"
            min={0}
            step={1000}
            inputMode="numeric"
            placeholder="Máx."
            aria-label="Kilometraje máximo"
            value={filters.mileageMax}
            onChange={(event) => setRange("mileageMax", event.target.value)}
          />
        </div>
      </div>

      <div className="filters__group">
        <span className="filters__label" id="label-price">
          Precio (ARS)
        </span>
        <div className="filters__range" role="group" aria-labelledby="label-price">
          <input
            className="filters__input"
            type="number"
            min={0}
            step={100000}
            inputMode="numeric"
            placeholder="Mín."
            aria-label="Precio mínimo"
            value={filters.priceMin}
            onChange={(event) => setRange("priceMin", event.target.value)}
          />
          <span aria-hidden="true">–</span>
          <input
            className="filters__input"
            type="number"
            min={0}
            step={100000}
            inputMode="numeric"
            placeholder="Máx."
            aria-label="Precio máximo"
            value={filters.priceMax}
            onChange={(event) => setRange("priceMax", event.target.value)}
          />
        </div>
      </div>

      <div className="filters__group">
        <span className="filters__label" id="label-year">
          Año
        </span>
        <div className="filters__range" role="group" aria-labelledby="label-year">
          <input
            className="filters__input"
            type="number"
            min={MIN_YEAR}
            max={CURRENT_YEAR}
            step={1}
            inputMode="numeric"
            placeholder="Mín."
            aria-label="Año mínimo"
            value={filters.yearMin}
            onChange={(event) => setRange("yearMin", event.target.value)}
          />
          <span aria-hidden="true">–</span>
          <input
            className="filters__input"
            type="number"
            min={MIN_YEAR}
            max={CURRENT_YEAR}
            step={1}
            inputMode="numeric"
            placeholder="Máx."
            aria-label="Año máximo"
            value={filters.yearMax}
            onChange={(event) => setRange("yearMax", event.target.value)}
          />
        </div>
      </div>

      <div className="filters__group">
        <label className="filters__label" htmlFor="filter-status">
          Condición
        </label>
        <select
          id="filter-status"
          className="filters__select"
          value={filters.status}
          onChange={(event) => setStatus(event.target.value as FiltersSnapshot["status"])}
        >
          <option value={ALL_OPTION}>Todos</option>
          {STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </div>

      <div className="filters__group">
        <label className="filters__label" htmlFor="filter-brand">
          Marca
        </label>
        <select
          id="filter-brand"
          className="filters__select"
          value={filters.brand}
          onChange={(event) => setBrand(event.target.value)}
        >
          <option value={ALL_OPTION}>Todas</option>
          {brands.map((brand) => (
            <option key={brand} value={brand}>
              {brand}
            </option>
          ))}
        </select>
      </div>

    </section>
  );
}
