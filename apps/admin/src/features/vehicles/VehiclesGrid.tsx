/**
 * Grilla AG Grid Community con edición inline y autoguardado (supuesto S6).
 *
 * Contrato de la celda editada:
 *   1. AG Grid cierra el editor y dispara `onCellValueChanged`.
 *   2. Se valida con Zod y se hace el UPDATE en Supabase.
 *   3. Si falla, se revierte el valor y se muestra un toast de error.
 */
import { useCallback, useEffect, useMemo, useRef } from "react";
import { AgGridReact } from "ag-grid-react";
import {
  AllCommunityModule,
  ModuleRegistry,
  type CellValueChangedEvent,
  type ColDef,
  type GetRowIdParams,
  type RowSelectionOptions,
} from "ag-grid-community";
import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-quartz.css";

import type { Branch } from "../../schemas/branch";
import { isEditableField, type Vehicle, type VehicleEditableField } from "../../schemas/vehicle";
import type { MutationResult } from "./useVehicles";
import { buildColumnDefs } from "./columns";

// Registro único de módulos Community (v33+): filas client-side, editores,
// filtros de texto/número/fecha y paginación.
ModuleRegistry.registerModules([AllCommunityModule]);

/** El paginador de AG Grid trae textos en inglés: se traducen los que se ven. */
const GRID_LOCALE_ES = {
  page: "Página",
  to: "a",
  of: "de",
  more: "más",
  next: "siguiente",
  last: "última",
  first: "primera",
  previous: "anterior",
  pageSizeSelectorLabel: "Filas por página",
  noRowsToShow: "Sin datos",
  loadingOoo: "Cargando…",
};

interface VehiclesGridProps {
  rows: Vehicle[];
  branches: Branch[];
  loading: boolean;
  saving: boolean;
  /** El operario ve la grilla en modo solo lectura. */
  editable: boolean;
  focusVehicleId: string | null;
  onUpdateField: (
    id: string,
    field: VehicleEditableField,
    rawValue: unknown,
    rawOldValue?: unknown,
    row?: Partial<Vehicle> | null,
  ) => Promise<MutationResult>;
  onSelectVehicle: (id: string | null) => void;
}

export function VehiclesGrid({
  rows,
  branches,
  loading,
  saving,
  editable,
  focusVehicleId,
  onUpdateField,
  onSelectVehicle,
}: VehiclesGridProps) {
  const gridRef = useRef<AgGridReact<Vehicle>>(null);

  // Sube la foto desde PhotoCell y la guarda con el mismo autoguardado que las
  // demás celdas: valida, actualiza de forma optimista y revierte si falla.
  const handleSavePhoto = useCallback(
    async (id: string, url: string, oldUrl: unknown) =>
      onUpdateField(id, "image_url", url, oldUrl),
    [onUpdateField],
  );

  const columnDefs = useMemo<ColDef<Vehicle>[]>(
    () => {
      const dbModelsByBrand: Record<string, string[]> = {};
      for (const row of rows) {
        const model = row.model.trim();
        if (!model) continue;
        const list = (dbModelsByBrand[row.brand] ??= []);
        if (!list.includes(model)) list.push(model);
      }
      for (const list of Object.values(dbModelsByBrand)) {
        list.sort((a, b) => a.localeCompare(b, "es"));
      }
      return buildColumnDefs(branches, handleSavePhoto, dbModelsByBrand, editable);
    },
    [branches, editable, handleSavePhoto, rows],
  );

  // AG Grid cachea el texto de cada celda por valor de dato. La columna Sucursal
  // formatea `branch_id` con un closure sobre `branches`, así que cuando las
  // sucursales llegan después del primer render conserva el "—" anterior. Se
  // fuerza el repintado cuando cambia el conjunto de sucursales.
  const branchesKey = useMemo(() => branches.map((branch) => branch.id).join("|"), [branches]);

  useEffect(() => {
    const api = gridRef.current?.api;
    if (!api) return;
    api.refreshCells({ force: true });
  }, [branchesKey]);

  const defaultColDef = useMemo<ColDef<Vehicle>>(
    () => ({
      resizable: true,
      sortable: true,
      editable: false,
      minWidth: 96,
      suppressHeaderMenuButton: false,
    }),
    [],
  );

  const rowSelection = useMemo<RowSelectionOptions<Vehicle>>(
    () => ({ mode: "singleRow", headerCheckbox: false }),
    [],
  );

  const getRowId = useCallback((params: GetRowIdParams<Vehicle>) => params.data.id, []);

  /** Autoguardado + reversión si la base rechaza el cambio. */
  const handleCellValueChanged = useCallback(
    async (event: CellValueChangedEvent<Vehicle>) => {
      const field = event.colDef.field;
      const rowId = event.data?.id;
      if (!field || !rowId || !isEditableField(field)) return;

      // La fila completa acompaña la edición: habilita la regla cruzada
      // dominio/VIN (si falta el dominio, el VIN es obligatorio).
      const result = await onUpdateField(
        rowId,
        field,
        event.newValue,
        event.oldValue,
        event.data,
      );

      if (!result.ok) {
        // El estado de React ya volvió al valor anterior; forzamos el repintado
        // de la celda para que la grilla no se quede mostrando el valor rechazado.
        const api = gridRef.current?.api;
        api?.refreshCells({ force: true, rowNodes: [event.node] });
      }
    },
    [onUpdateField],
  );

  const handleSelectionChanged = useCallback(() => {
    const api = gridRef.current?.api;
    if (!api) return;
    const selected = api.getSelectedRows();
    onSelectVehicle(selected.length > 0 ? selected[0].id : null);
  }, [onSelectVehicle]);

  // Al crear una ficha nueva, llevarla a la vista y dejarla seleccionada.
  useEffect(() => {
    if (!focusVehicleId) return;
    const api = gridRef.current?.api;
    if (!api) return;

    const node = api.getRowNode(focusVehicleId);
    if (!node) return;
    api.setNodesSelected({ nodes: [node], newValue: true });
    api.ensureNodeVisible(node, "middle");
  }, [focusVehicleId]);

  return (
    <div className="grid-wrapper ag-theme-quartz ag-theme-quartz-dark" data-saving={saving || undefined}>
      <AgGridReact<Vehicle>
        ref={gridRef}
        theme="legacy"
        rowData={rows}
        columnDefs={columnDefs}
        defaultColDef={defaultColDef}
        getRowId={getRowId}
        rowSelection={rowSelection}
        // Si el editor rechaza el valor (por ejemplo números en Color), no se
        // cierra la celda: el visitante ve el error y puede corregirlo.
        invalidEditValueMode="block"
        loading={loading}
        overlayNoRowsTemplate="Ningún vehículo coincide con los filtros seleccionados."
        overlayLoadingTemplate='<span class="grid-loading">Cargando stock…</span>'
        onCellValueChanged={handleCellValueChanged}
        onSelectionChanged={handleSelectionChanged}
        stopEditingWhenCellsLoseFocus
        singleClickEdit={false}
        undoRedoCellEditing={false}
        tooltipShowDelay={400}
        animateRows={false}
        pagination
        paginationPageSize={25}
        paginationPageSizeSelector={[10, 25, 50, 100]}
        localeText={GRID_LOCALE_ES}
        suppressCellFocus={false}
        domLayout="normal"
      />
      {saving ? <span className="grid-saving" aria-hidden="true" /> : null}
    </div>
  );
}
