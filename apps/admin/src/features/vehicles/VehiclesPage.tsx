/**
 * Layout principal del panel: encabezado, filtros, barra de acciones y grilla.
 * Es la única ruta privada de la demo.
 */
import { useCallback, useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { Header } from "../../components/Header";
import { toast } from "../../components/Toast";
import { isLocalDemo, supabaseEnvError } from "../../lib/supabase";
import {
  ALL_BRANCHES,
  applyFilters,
  useFiltersStore,
  type FiltersSnapshot,
} from "../../store/useFiltersStore";
import { formatDateTime } from "../../schemas/vehicle";
import { VehicleForm } from "./VehicleForm";
import { VehiclesFilters } from "./VehiclesFilters";
import { VehiclesGrid } from "./VehiclesGrid";
import { useVehicles, type VehicleFormPayload } from "./useVehicles";
import { useAuthStore } from "../../store/useAuthStore";

export function VehiclesPage() {
  const role = useAuthStore((state) => state.role);
  const canEdit = role === "admin";
  const {
    branches,
    vehicles,
    loading,
    saving,
    error,
    lastSyncAt,
    refresh,
    updateField,
    createVehicleFromForm,
    removeVehicle,
  } = useVehicles();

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

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  // Filtrado client-side (supuesto S8): una sola consulta, filtros en memoria.
  const rows = useMemo(() => applyFilters(vehicles, filters), [vehicles, filters]);

  const defaultBranchId =
    filters.branchId !== ALL_BRANCHES ? filters.branchId : (branches[0]?.id ?? "");

  const handleCreateFromForm = useCallback(
    async (payload: VehicleFormPayload) => {
      const result = await createVehicleFromForm(payload);
      if (result.ok && result.id) setFocusId(result.id);
      return result;
    },
    [createVehicleFromForm],
  );

  const handleDelete = useCallback(async () => {
    if (!selectedId) {
      toast.info("Seleccioná una fila de la grilla para eliminarla.");
      return;
    }
    const vehicle = vehicles.find((item) => item.id === selectedId);
    const label = vehicle ? `${vehicle.brand} ${vehicle.model} (${vehicle.year})` : selectedId;
    // Confirmación nativa a propósito: el diálogo propio es un ajuste de Fase 1.
    const confirmed = window.confirm(`¿Eliminar definitivamente la ficha de ${label}?`);
    if (!confirmed) return;

    const result = await removeVehicle(selectedId);
    if (result.ok) setSelectedId(null);
  }, [removeVehicle, selectedId, vehicles]);

  return (
    <div className="app-shell">
      <Header saving={saving} />

      <main className="workspace">
        {supabaseEnvError ? (
          <div className="alert alert--error" role="alert">
            <strong>Configuración incompleta.</strong>
            <p>{supabaseEnvError}</p>
          </div>
        ) : null}

        {error ? (
          <div className="alert alert--error" role="alert">
            <strong>No se pudieron cargar los datos.</strong>
            <p>{error}</p>
            <button type="button" className="button button--ghost" onClick={() => void refresh()}>
              Reintentar
            </button>
          </div>
        ) : null}

        <VehiclesFilters branches={branches} vehicles={vehicles} />

        <section className="stock" aria-labelledby="stock-title">
          <div className="stock__head">
            <h2 className="section-title" id="stock-title">
              Stock
            </h2>
            <p className="stock__meta" aria-live="polite">
              <strong>{rows.length}</strong> de {vehicles.length} vehículos
              {lastSyncAt ? ` · actualizado ${formatDateTime(lastSyncAt.toISOString())}` : ""}
            </p>
          </div>

          <div className="toolbar">
            <div className="toolbar__actions">
              {canEdit ? (
                <button
                  type="button"
                  className="button button--primary"
                  onClick={() => setFormOpen(true)}
                  disabled={loading || saving || branches.length === 0}
                >
                  Nuevo vehículo
                </button>
              ) : null}
              {canEdit ? (
                <button
                  type="button"
                  className="button button--ghost"
                  onClick={() => void handleDelete()}
                  disabled={loading || saving || !selectedId}
                >
                  Eliminar seleccionada
                </button>
              ) : null}
              <button
                type="button"
                className="button button--ghost"
                onClick={() => void refresh()}
                disabled={loading}
              >
                {loading ? "Cargando…" : "Recargar"}
              </button>
            </div>

            <p className="toolbar__hint">
              {canEdit
                ? "Doble clic para editar una celda"
                : "Modo operario: solo lectura del listado"}
            </p>
          </div>

          <VehiclesGrid
            rows={rows}
            branches={branches}
            loading={loading}
            saving={saving}
            editable={canEdit}
            focusVehicleId={focusId}
            onUpdateField={updateField}
            onSelectVehicle={setSelectedId}
          />
        </section>
      </main>

      <footer className="app-footer">
        <p>
          {isLocalDemo
            ? "Demo local · Los cambios se guardan en este navegador. No se conecta a Supabase ni a la página pública."
            : "Los cambios se guardan en Supabase y son visibles en la página pública cuando la ficha está Publicada y Disponible."}
        </p>
      </footer>

      {canEdit ? (
        <VehicleForm
          open={formOpen}
          branches={branches}
          vehicles={vehicles}
          defaultBranchId={defaultBranchId}
          onClose={() => setFormOpen(false)}
          onCreate={handleCreateFromForm}
        />
      ) : null}
    </div>
  );
}
