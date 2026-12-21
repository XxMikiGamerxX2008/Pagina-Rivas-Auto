/**
 * Definición de columnas de la grilla (AG Grid Community).
 *
 * El orden y las etiquetas siguen el Excel del cliente:
 *   Marca · Modelo · Año · Color · KM · Valor · Dominio · Tipo · Titular ·
 *   F. Ingreso · Ubicación Física · Estado (hoy «Visibilidad» en el panel) · Fecha
 * y después las columnas técnicas del panel (Condición, VIN, slug, foto,
 * notas, actualizado).
 *
 * Semáforo de "Fecha ingreso" (pedido del cliente, se ve en esa columna):
 * cambia SOLO el color de la fuente de la celda; el fondo de la grilla queda
 * igual en todas las filas (retoque del dueño, 2026-12).
 *   - Sin color (blanco): nuevo ingreso (menos de 30 días listado).
 *   - Verde: vendido.
 *   - Amarillo: ya no está en el local (reparación o cambios).
 *   - Naranja: 30 a 90 días listado.
 *   - Rojo: más de 90 días listado.
 */
import type { ColDef } from "ag-grid-community";
import type { Branch } from "../../schemas/branch";
import {
  BRAND_VALUES,
  MODELS_BY_BRAND,
  NUEVO_INGRESO_DIAS,
  PUBLISHED_LABELS,
  STATUS_EDITABLE_VALUES,
  STATUS_LABELS,
  VEHICLE_CATEGORY_VALUES,
  formatDateTime,
  formatNumber,
  formatPrice,
  type Brand,
  type Vehicle,
} from "../../schemas/vehicle";
import { PhotoCell } from "./PhotoCell";

/** Guarda la foto subida en la fila (image_url). */
export type SavePhoto = (
  id: string,
  url: string,
  oldUrl: unknown,
) => Promise<{ ok: boolean }>;

/** Días listado del vehículo (respecto de hoy). */
export function diasListado(vehicle: Vehicle): number {
  if (!vehicle.listed_at) return 0;
  const listed = new Date(`${vehicle.listed_at}T00:00:00`);
  if (Number.isNaN(listed.getTime())) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((today.getTime() - listed.getTime()) / 86400000));
}

export type IngresoColor = "blanco" | "verde" | "amarillo" | "naranja" | "rojo";

/** Clave del semáforo según estado y días listado (pedido del cliente). */
export function colorFechaIngresoKey(
  vehicle: Pick<Vehicle, "listed_at" | "status">,
): IngresoColor {
  if (vehicle.status === "sold") return "verde";
  if (vehicle.status === "unavailable" || vehicle.status === "in_service") return "amarillo";
  const dias = diasListado(vehicle as Vehicle);
  if (dias < NUEVO_INGRESO_DIAS) return "blanco";
  if (dias <= 90) return "naranja";
  return "rojo";
}

/** Color de fuente del semáforo según estado y días listado (pedido del cliente).
 *
 * Solo define el COLOR DE FUENTE de la celda: el fondo de la grilla no se
 * toca y queda uniforme (retoque del dueño, 2026-12). `null` significa
 * "usar el color por defecto" (nuevo ingreso). Los tonos están elegidos para
 * leerse sobre el tema oscuro del panel.
 */
export function colorFechaIngreso(
  vehicle: Pick<Vehicle, "listed_at" | "status">,
): { color: string | null; label: string } {
  switch (colorFechaIngresoKey(vehicle)) {
    case "verde":
      return { color: "#7ee08a", label: "Vendido" };
    case "amarillo":
      return { color: "#ffd166", label: "Fuera del local" };
    case "naranja": {
      const dias = diasListado(vehicle as Vehicle);
      return { color: "#ffa94d", label: `${dias} días listado` };
    }
    case "rojo": {
      const dias = diasListado(vehicle as Vehicle);
      return { color: "#ff8f8f", label: `${dias} días listado` };
    }
    default:
      return { color: null, label: "Nuevo ingreso" };
  }
}

/** Etiqueta de ubicación física a partir del branch_id (celda y filtro). */
function branchFormatter(branches: Branch[]) {
  const names = new Map(branches.map((branch) => [branch.id, branch.name]));
  // Se aceptan los params de `valueFormatter` (traen `value`) y los de
  // `filterValueGetter` (no traen `value`: se lee de la fila).
  return (params: { value?: unknown; data?: Vehicle | null }): string => {
    const raw = typeof params.value === "string" ? params.value : params.data?.branch_id;
    return (typeof raw === "string" && names.get(raw)) || "—";
  };
}

export function buildColumnDefs(
  branches: Branch[],
  onSavePhoto?: SavePhoto,
  dbModelsByBrand?: Record<string, string[]>,
  editable = true,
): ColDef<Vehicle>[] {
  const branchName = branchFormatter(branches);
  const branchIds = branches.map((branch) => branch.id);
  /** El operario no edita nada: la grilla queda en modo solo lectura. */
  const canEdit = (flag: boolean) => editable && flag;

  return [
    {
      headerName: "Marca",
      field: "brand",
      width: 140,
      sortable: true,
      editable: canEdit(true),
      // Marcas predefinidas: la base también las valida (migración 006).
      cellEditor: "agSelectCellEditor",
      cellEditorParams: { values: [...BRAND_VALUES] },
      filter: "agTextColumnFilter",
    },
    {
      headerName: "Modelo",
      field: "model",
      width: 230,
      sortable: true,
      editable: canEdit(true),
      // Modelos precargados de la marca + los que ya están en el stock que no
      // figuren ahí, todo en orden alfabético. Los modelos totalmente nuevos
      // entran por el formulario ("Otro"), que valida y crea la ficha completa.
      cellEditorSelector: (params: { data?: Vehicle | null }) => {
        const brand = params.data?.brand as Brand | undefined;
        const preset = (brand && MODELS_BY_BRAND[brand]) ?? [];
        const extra = (brand && dbModelsByBrand?.[brand]) ?? [];
        const values = [...new Set([...preset, ...extra])].sort((a, b) =>
          a.localeCompare(b, "es"),
        );
        return { component: "agSelectCellEditor", params: { values } };
      },
      filter: "agTextColumnFilter",
    },
    {
      headerName: "Año",
      field: "year",
      width: 90,
      sortable: true,
      editable: canEdit(true),
      cellEditor: "agNumberCellEditor",
      cellEditorParams: { min: 1970, max: new Date().getFullYear(), precision: 0 },
      // Sin separador de miles: 2024 debe leerse "2024".
      valueFormatter: (params) => String(params.value ?? ""),
      filter: "agNumberColumnFilter",
      filterParams: { maxNumConditions: 2 },
    },
    {
      headerName: "Color",
      field: "color",
      width: 120,
      sortable: true,
      editable: canEdit(true),
      cellEditor: "agTextCellEditor",
      // El editor bloquea el ingreso de dígitos; Zod es la segunda barrera.
      cellEditorParams: {
        getValidationErrors: ({
          value,
          internalErrors,
        }: {
          value?: unknown;
          internalErrors?: string[] | null;
        }) => {
          const errors = [...(internalErrors ?? [])];
          if (/\d/.test(String(value ?? ""))) {
            errors.push("El color no puede contener números.");
          }
          return errors.length > 0 ? errors : null;
        },
      },
      valueFormatter: (params) => (params.value ? String(params.value) : "—"),
      filter: "agTextColumnFilter",
    },
    {
      headerName: "KM",
      field: "mileage",
      width: 110,
      sortable: true,
      editable: canEdit(true),
      cellEditor: "agNumberCellEditor",
      cellEditorParams: { min: 0, precision: 0 },
      valueFormatter: (params) => formatNumber(params.value),
      filter: "agNumberColumnFilter",
      filterParams: { maxNumConditions: 2 },
    },
    {
      headerName: "Valor",
      field: "price",
      width: 150,
      sortable: true,
      editable: canEdit(true),
      // Editor de texto: acepta lo escrito con o sin puntos de miles
      // ("32900000" o "32.900.000"); parseVehicleField normaliza antes de Zod.
      cellEditor: "agTextCellEditor",
      valueFormatter: (params) => formatPrice(params.value),
      filter: "agNumberColumnFilter",
      filterParams: { maxNumConditions: 2 },
    },
    {
      headerName: "Dominio",
      field: "domain",
      width: 130,
      sortable: true,
      editable: canEdit(true),
      cellEditor: "agTextCellEditor",
      valueFormatter: (params) => (params.value ? String(params.value) : "—"),
      filter: "agTextColumnFilter",
    },
    {
      headerName: "Tipo",
      field: "category",
      width: 130,
      sortable: true,
      editable: canEdit(true),
      cellEditor: "agSelectCellEditor",
      cellEditorParams: { values: ["", ...VEHICLE_CATEGORY_VALUES] },
      valueFormatter: (params) => (params.value ? String(params.value) : "—"),
      filter: "agTextColumnFilter",
    },
    {
      headerName: "Titular",
      field: "owner_name",
      width: 170,
      sortable: true,
      editable: canEdit(true),
      cellEditor: "agTextCellEditor",
      valueFormatter: (params) => (params.value ? String(params.value) : "—"),
      filter: "agTextColumnFilter",
    },
    {
      headerName: "F. Ingreso",
      field: "listed_at",
      width: 140,
      sortable: true,
      editable: canEdit(true),
      cellEditor: "agTextCellEditor",
      // Semáforo del cliente: el color depende del estado y de los días
      // desde la fecha ingreso. Cambia SOLO la fuente; el fondo de la
      // celda queda igual que el resto de la grilla. El tooltip explica el porqué.
      cellStyle: (params) => {
        const row = params.data as Vehicle | undefined;
        if (!row) return null;
        const { color } = colorFechaIngreso(row);
        return color === null ? null : { color };
      },
      tooltipValueGetter: (params) => colorFechaIngreso((params.data as Vehicle | undefined) ?? { listed_at: null, status: "available" }).label,
      valueFormatter: (params) => {
        const raw = params.value as string | null | undefined;
        if (!raw) return "—";
        const date = new Date(`${raw}T00:00:00`);
        return Number.isNaN(date.getTime())
          ? String(raw)
          : new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
      },
      filter: "agDateStringColumnFilter",
    },
    {
      headerName: "Ubicación física",
      field: "branch_id",
      width: 190,
      sortable: true,
      editable: canEdit(true),
      cellEditor: "agSelectCellEditor",
      cellEditorParams: { values: branchIds },
      valueFormatter: branchName,
      // El filtro de texto busca por nombre de ubicación, no por UUID.
      filterValueGetter: (params) => branchName(params),
      filter: "agTextColumnFilter",
    },
    {
      headerName: "Condición",
      field: "status",
      width: 140,
      sortable: true,
      editable: canEdit(true),
      cellEditor: "agSelectCellEditor",
      cellEditorParams: { values: [...STATUS_EDITABLE_VALUES] },
      valueFormatter: (params) =>
        STATUS_LABELS[params.value as keyof typeof STATUS_LABELS] ?? String(params.value ?? "—"),
      filter: "agTextColumnFilter",
      filterValueGetter: (params) =>
        STATUS_LABELS[params.data?.status as keyof typeof STATUS_LABELS] ?? "",
      cellClassRules: {
        "cell-status cell-status--available": (params) => params.value === "available",
        "cell-status cell-status--reserved": (params) => params.value === "reserved",
        "cell-status cell-status--unavailable": (params) => params.value === "unavailable",
        "cell-status cell-status--sold": (params) => params.value === "sold",
        "cell-status cell-status--in_service": (params) => params.value === "in_service",
      },
    },
    {
      headerName: "Visibilidad",
      field: "published",
      width: 130,
      sortable: true,
      editable: canEdit(true),
      // Publicado / Sin Publicar: si está publicado se ve en la web.
      cellEditor: "agSelectCellEditor",
      cellEditorParams: { values: [true, false] },
      valueFormatter: (params) =>
        PUBLISHED_LABELS[String(params.value) as "true" | "false"] ?? "—",
      filter: "agTextColumnFilter",
      filterValueGetter: (params) =>
        PUBLISHED_LABELS[String(params.data?.published) as "true" | "false"] ?? "",
    },
    {
      headerName: "Fecha",
      field: "published_at",
      width: 130,
      sortable: true,
      editable: canEdit(true),
      cellEditor: "agTextCellEditor",
      // Fecha de publicación en la web (columna "Fecha" del Excel).
      valueFormatter: (params) => {
        const raw = params.value as string | null | undefined;
        if (!raw) return "—";
        const date = new Date(`${raw}T00:00:00`);
        return Number.isNaN(date.getTime())
          ? String(raw)
          : new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
      },
      filter: "agDateStringColumnFilter",
    },
    {
      headerName: "VIN",
      field: "vin",
      width: 190,
      sortable: true,
      editable: canEdit(true),
      cellEditor: "agTextCellEditor",
      valueFormatter: (params) => (params.value ? String(params.value) : "—"),
      filter: "agTextColumnFilter",
    },
    {
      headerName: "Slug de foto",
      field: "slug",
      width: 180,
      sortable: true,
      editable: canEdit(true),
      cellEditor: "agTextCellEditor",
      valueFormatter: (params) => (params.value ? String(params.value) : "—"),
      filter: "agTextColumnFilter",
    },
    {
      headerName: "Foto",
      field: "image_url",
      width: 220,
      sortable: true,
      editable: false,
      cellRenderer: PhotoCell,
      cellRendererParams: { onSavePhoto },
      autoHeight: true,
      filter: "agTextColumnFilter",
      filterValueGetter: (params) => (params.data?.image_url ? "Con foto" : "Sin foto"),
    },
    {
      headerName: "Notas",
      field: "notes",
      width: 260,
      sortable: false,
      editable: canEdit(true),
      cellEditor: "agLargeTextCellEditor",
      cellEditorParams: { rows: 4, cols: 46, maxLength: 1000 },
      valueFormatter: (params) => (params.value ? String(params.value) : "—"),
      tooltipValueGetter: (params) => (params.value ? String(params.value) : "Sin notas"),
      filter: "agTextColumnFilter",
    },
    {
      headerName: "Actualizado",
      field: "updated_at",
      width: 170,
      sortable: true,
      editable: false,
      valueFormatter: (params) => formatDateTime(params.value),
      // Filtro de fecha nativo: se le pasa solo la parte YYYY-MM-DD.
      filter: "agDateStringColumnFilter",
      filterValueGetter: (params) =>
        typeof params.data?.updated_at === "string" ? params.data.updated_at.slice(0, 10) : "",
    },
  ];
}
