/**
 * Capa de datos de vehículos y sucursales.
 *
 * Decisiones de la demo:
 *  - Paginación y filtrado client-side (supuesto S8): se carga todo el stock
 *    una sola vez. Con más de ~1000 filas se migra a server-side (Fase 3).
 *  - Autoguardado por celda (supuesto S6): se valida con Zod, se actualiza de
 *    forma optimista y, si Supabase falla, se revierte el valor y se avisa.
 *  - Toda fila que llega de la base se valida con Zod antes de entrar al estado.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { describeSupabaseError, supabase } from "../../lib/supabase";
import { parseBranchRow, type Branch } from "../../schemas/branch";
import {
  parseVehicleField,
  parseVehicleRows,
  type Vehicle,
  type VehicleEditableField,
} from "../../schemas/vehicle";
import { toast } from "../../components/Toast";

export interface MutationResult {
  ok: boolean;
  error?: string;
  /** Id de la fila creada (solo en las altas). */
  id?: string;
}

/** Datos completos del formulario de alta (sin versión: fuera de la UI). */
export interface VehicleFormPayload {
  branch_id: string;
  brand: string;
  model: string;
  year: number;
  mileage: number;
  price: number | null;
  color: string | null;
  status: string;
  category: string | null;
  slug: string | null;
  vin: string | null;
  domain: string | null;
  owner_name: string | null;
  listed_at: string;
  published: boolean;
  published_at: string | null;
  notes: string;
  photos: string[];
  image_url: string | null;
}

/** Valores por defecto para una fila nueva: cumplen los NOT NULL de la base. */
function draftVehicle(branchId: string): Partial<Vehicle> {
  const today = new Date().toISOString().slice(0, 10);
  return {
    branch_id: branchId,
    // La base exige dominio o VIN (migración 010): la ficha rápida arranca con
    // un VIN provisional único para editar en cuanto se cargan los datos.
    vin: `PEND-${Date.now().toString(36).toUpperCase()}`,
    domain: null,
    owner_name: null,
    brand: "Toyota",
    model: "Completar modelo",
    version: null,
    category: null,
    slug: null,
    image_url: null,
    year: new Date().getFullYear(),
    mileage: 0,
    price: null,
    color: null,
    status: "available",
    notes: null,
    listed_at: today,
    published: false,
    published_at: null,
  };
}

export interface UseVehiclesResult {
  branches: Branch[];
  vehicles: Vehicle[];
  loading: boolean;
  saving: boolean;
  error: string | null;
  lastSyncAt: Date | null;
  refresh: () => Promise<void>;
  updateField: (
    id: string,
    field: VehicleEditableField,
    rawValue: unknown,
    rawOldValue?: unknown,
    row?: Partial<Vehicle> | null,
  ) => Promise<MutationResult>;
  createVehicle: (branchId: string) => Promise<MutationResult>;
  createVehicleFromForm: (payload: VehicleFormPayload) => Promise<MutationResult>;
  removeVehicle: (id: string) => Promise<MutationResult>;
}

export function useVehicles(): UseVehiclesResult {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState<Date | null>(null);

  // Evita que una respuesta vieja pise una nueva al recargar dos veces seguido.
  const requestToken = useRef(0);

  const load = useCallback(async (): Promise<void> => {
    const token = ++requestToken.current;
    setLoading(true);
    setError(null);

    try {
      // Sucursales primero: el selector del header las necesita siempre.
      const branchesResponse = await supabase
        .from("branches")
        .select("*")
        .eq("is_active", true)
        .order("name", { ascending: true });

      if (branchesResponse.error) throw branchesResponse.error;
      const parsedBranches = (branchesResponse.data ?? []).map((row, index) =>
        parseBranchRow(row, index),
      );

      const vehiclesResponse = await supabase
        .from("vehicles")
        .select("*")
        .order("created_at", { ascending: false })
        // El seed crea todas las fichas con el mismo created_at: sin desempate,
        // el orden cambia entre recargas y una celda editada "salta" de fila.
        .order("id", { ascending: true });

      if (vehiclesResponse.error) throw vehiclesResponse.error;
      const parsedVehicles = parseVehicleRows(vehiclesResponse.data);

      if (token !== requestToken.current) return; // respuesta desactualizada: se descarta
      setBranches(parsedBranches);
      setVehicles(parsedVehicles);
      setLastSyncAt(new Date());
    } catch (caught) {
      if (token !== requestToken.current) return;
      const message = describeSupabaseError(caught);
      setError(message);
      toast.error(`No se pudieron cargar los datos: ${message}`);
    } finally {
      if (token === requestToken.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  /**
   * Autoguardado de una celda.
   * Flujo: validar → optimista → UPDATE → confirmar con la fila del servidor.
   * Si algo falla, se revierte a `rawOldValue` y se informa por toast.
   *
   * Nota técnica: AG Grid muta `event.data` antes de avisar, por eso el valor
   * anterior se recibe como parámetro (viene de `event.oldValue`) y nunca se
   * lee del estado, que para entonces ya estaría "sucio".
   */
  const updateField = useCallback(
    async (
      id: string,
      field: VehicleEditableField,
      rawValue: unknown,
      rawOldValue?: unknown,
      row?: Partial<Vehicle> | null,
    ): Promise<MutationResult> => {
      // El valor anterior se calcula primero: AG Grid muta `event.data` antes
      // de avisar, así que hace falta un objeto nuevo para restaurar la celda.
      const parsedOld =
        rawOldValue === undefined ? null : parseVehicleField(field, rawOldValue);
      const hasOldValue = parsedOld?.ok === true;
      const oldValue = hasOldValue ? parsedOld.value : null;

      const parsed = parseVehicleField(field, rawValue);
      if (!parsed.ok) {
        if (hasOldValue) {
          setVehicles((current) =>
            current.map((vehicle) =>
              vehicle.id === id ? { ...vehicle, [field]: oldValue } : vehicle,
            ),
          );
        }
        toast.error(parsed.error);
        return { ok: false, error: parsed.error };
      }

      // Regla del cliente: si el auto no tiene dominio, el VIN es obligatorio
      // (también para 0km). La fila completa llega desde la grilla.
      if ((field === "domain" || field === "vin") && parsed.value === null && row) {
        const other = field === "domain" ? "vin" : "domain";
        if (!row[other]) {
          const message = "Sin dominio, el VIN es obligatorio.";
          if (hasOldValue) {
            setVehicles((current) =>
              current.map((vehicle) =>
                vehicle.id === id ? { ...vehicle, [field]: oldValue } : vehicle,
              ),
            );
          }
          toast.error(message);
          return { ok: false, error: message };
        }
      }

      // Sin cambio real: no vale la pena golpear la base.
      if (hasOldValue && Object.is(oldValue, parsed.value)) return { ok: true };

      setVehicles((current) =>
        current.map((vehicle) =>
          vehicle.id === id ? { ...vehicle, [field]: parsed.value } : vehicle,
        ),
      );
      setSaving(true);

      try {
        const { data, error: updateError } = await supabase
          .from("vehicles")
          .update({ [field]: parsed.value })
          .eq("id", id)
          .select("*")
          .single();

        if (updateError) throw updateError;

        const [updated] = parseVehicleRows([data]);
        if (updated) {
          setVehicles((current) => current.map((vehicle) => (vehicle.id === id ? updated : vehicle)));
        }
        return { ok: true };
      } catch (caught) {
        // Revertir: la grilla vuelve a mostrar lo que había antes del intento.
        setVehicles((current) =>
          current.map((vehicle) =>
            vehicle.id === id && hasOldValue ? { ...vehicle, [field]: oldValue } : vehicle,
          ),
        );
        const message = describeSupabaseError(caught);
        toast.error(`No se guardó el cambio: ${message}`);
        return { ok: false, error: message };
      } finally {
        setSaving(false);
      }
    },
    [],
  );

  /** Alta rápida desde la grilla: crea una fila editable con valores por defecto. */
  const createVehicle = useCallback(async (branchId: string): Promise<MutationResult> => {
    if (!branchId) {
      const message = "Seleccioná una sucursal antes de crear una ficha.";
      toast.error(message);
      return { ok: false, error: message };
    }

    setSaving(true);
    try {
      const { data, error: insertError } = await supabase
        .from("vehicles")
        .insert(draftVehicle(branchId))
        .select("*")
        .single();

      if (insertError) throw insertError;

      const [created] = parseVehicleRows([data]);
      if (!created) throw new Error("La base no devolvió la ficha creada.");

      setVehicles((current) => [created, ...current]);
      toast.success(
        "Ficha creada con VIN provisional. Cargá dominio o VIN real, marca, modelo, año y precio.",
      );
      return { ok: true, id: created.id };
    } catch (caught) {
      const message = describeSupabaseError(caught);
      toast.error(`No se pudo crear la ficha: ${message}`);
      return { ok: false, error: message };
    } finally {
      setSaving(false);
    }
  }, []);

  /** Alta desde el formulario completo (marca predefinida y galería). */
  const createVehicleFromForm = useCallback(
    async (payload: VehicleFormPayload): Promise<MutationResult> => {
      setSaving(true);
      try {
        const { data, error: insertError } = await supabase
          .from("vehicles")
          .insert(payload)
          .select("*")
          .single();

        if (insertError) throw insertError;

        const [created] = parseVehicleRows([data]);
        if (!created) throw new Error("La base no devolvió la ficha creada.");

        setVehicles((current) => [created, ...current]);
        toast.success("Vehículo creado.");
        return { ok: true, id: created.id };
      } catch (caught) {
        const message = describeSupabaseError(caught);
        toast.error(`No se pudo crear el vehículo: ${message}`);
        return { ok: false, error: message };
      } finally {
        setSaving(false);
      }
    },
    [],
  );

  /** Borrado físico en la demo. El soft delete llega en la Fase 2. */
  const removeVehicle = useCallback(async (id: string): Promise<MutationResult> => {
    setSaving(true);
    try {
      const { error: deleteError } = await supabase.from("vehicles").delete().eq("id", id);
      if (deleteError) throw deleteError;

      setVehicles((current) => current.filter((vehicle) => vehicle.id !== id));
      toast.success("Ficha eliminada.");
      return { ok: true };
    } catch (caught) {
      const message = describeSupabaseError(caught);
      toast.error(`No se pudo eliminar la ficha: ${message}`);
      return { ok: false, error: message };
    } finally {
      setSaving(false);
    }
  }, []);

  return {
    branches,
    vehicles,
    loading,
    saving,
    error,
    lastSyncAt,
    refresh: load,
    updateField,
    createVehicle,
    createVehicleFromForm,
    removeVehicle,
  };
}
