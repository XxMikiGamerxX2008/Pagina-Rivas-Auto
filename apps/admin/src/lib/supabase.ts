/**
 * Cliente del panel de administración.
 *
 * Dos modos:
 *  - Sin variables de entorno: modo demo local (datos en localStorage).
 *  - Con URL y anon key: Supabase real (RLS decide qué ve cada rol).
 *
 * En el modo Supabase el frontend SIEMPRE usa la clave `anon`; la
 * `service_role` bypasea RLS y nunca entra a este bundle.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createLocalClient } from "../demo/localClient";
import { toWebP } from "./files";

const rawUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

/** `true` cuando no hay credenciales: el panel corre contra localStorage. */
export const isLocalDemo = !rawUrl || !rawAnonKey;

/** Solo se muestra si hay un entorno a medias (por ejemplo URL sin key). */
export const supabaseEnvError: string | null = (() => {
  if (isLocalDemo) return null;
  if (rawUrl && !/^https:\/\/.+/i.test(rawUrl)) {
    return "VITE_SUPABASE_URL debe ser una URL https:// completa (ej. https://tu-proyecto.supabase.co).";
  }
  return null;
})();

/**
 * Cliente único de la aplicación. En modo demo se usa el adaptador local con
 * la misma forma que supabase-js, así el resto del código no cambia.
 */
export const supabase: SupabaseClient = isLocalDemo
  ? (createLocalClient() as unknown as SupabaseClient)
  : createClient(rawUrl as string, rawAnonKey as string, {
      auth: {
        persistSession: true, // la sesión sobrevive a un F5
        autoRefreshToken: true,
        detectSessionInUrl: false, // no usamos OAuth con redirect, solo email + contraseña
      },
      global: {
        headers: { "x-application-name": "concesionaria-admin-demo" },
      },
    });

/** Traduce errores de Supabase/PostgREST a mensajes comprensibles en español. */
export function describeSupabaseError(error: unknown): string {
  const err = error as { message?: string; details?: string; hint?: string; code?: string } | null;
  const message = err?.message?.trim();

  if (!message) return "Ocurrió un error inesperado.";

  // La RLS se manifiesta como un fallo de política al insertar/actualizar.
  if (err?.code === "42501" || /row-level security/i.test(message)) {
    return "La base rechazó la operación (política de seguridad RLS). Verificá que la sesión siga activa.";
  }
  if (err?.code === "23505" || /duplicate key/i.test(message)) {
    // PostgREST incluye el campo y el valor en `details`:
    // `Key (vin)=(ABC123) already exists.` La demo local nombra la restricción
    // (`vehicles_vin_key`, `vehicles_slug_unique`).
    const haystack = `${message} ${err?.details ?? ""}`;
    const keyMatch = /Key \((\w+)\)=\(([^)]*)\)/.exec(haystack);
    const field = keyMatch?.[1];
    const rawValue = keyMatch?.[2];
    const value = rawValue ? (rawValue.length > 40 ? `${rawValue.slice(0, 40)}…` : rawValue) : "";
    const label =
      field === "vin" ? "VIN" : field === "slug" ? "slug de foto" : field ? `«${field}»` : null;
    if (label && value) {
      return `Ese ${label} (${value}) ya existe en otra ficha. Cambialo o vacialo.`;
    }
    if (/vehicles_vin_key/i.test(haystack)) {
      return "Ese VIN ya existe en otra ficha. Cambialo o vacialo.";
    }
    if (/vehicles_slug_unique/i.test(haystack)) {
      return "Ese slug de foto ya existe en otra ficha. Cambialo o vacialo.";
    }
    return "Ese valor ya existe en otra ficha (campo único duplicado, por ejemplo el VIN).";
  }
  if (err?.code === "23514" || /check constraint/i.test(message)) {
    return "El valor no cumple las reglas de la base (revisá año, kilómetros y precio).";
  }
  if (err?.code === "23503" || /foreign key/i.test(message)) {
    return "La sucursal indicada no existe o fue dada de baja.";
  }
  if (/fetch failed|networkerror|failed to fetch/i.test(message)) {
    return "No se pudo conectar con Supabase. Revisá la conexión y las variables de entorno.";
  }
  if (/jwt|token|expired/i.test(message)) {
    return "La sesión expiró. Volvé a iniciar sesión.";
  }

  const detail = err?.details?.trim();
  return detail ? `${message} (${detail})` : message;
}

// ---------------------------------------------------------------------------
// Fotos de vehículos (Supabase Storage)
// ---------------------------------------------------------------------------

const PHOTO_BUCKET = "vehicle-photos";

export interface PhotoUploadResult {
  ok: boolean;
  url?: string;
  error?: string;
}

/** Traduce errores de Storage a un mensaje accionable en español. */
function describeStorageError(error: unknown): string {
  const message = (error as { message?: string } | null)?.message ?? "";
  if (/size|too large/i.test(message)) return "La imagen supera el límite de 10 MB.";
  if (/mime|type|content-type/i.test(message)) return "Formato no admitido: usá JPG, PNG, WebP o GIF.";
  if (/duplicate/i.test(message)) return "Ya existe una foto con ese nombre.";
  return "No se pudo subir la foto. Reintentá.";
}

/**
 * Sube la foto de un vehículo al bucket público `vehicle-photos` y devuelve la
 * URL pública. El path es estable por vehículo (una foto por ficha) y se
 * sobrescribe en cada subida; el query param rompe la caché del navegador.
 */
export async function uploadVehiclePhoto(
  vehicleId: string,
  file: File,
  name = "photo",
): Promise<PhotoUploadResult> {
  if (isLocalDemo) {
    return { ok: false, error: "Demo local: conectá Supabase para subir archivos." };
  }

  // Toda foto intenta convertirse a WebP: menos peso en el bucket y en la web.
  // Si el navegador no puede convertirla, `toWebP` devuelve el original y hay
  // que respetar su tipo real en la extensión y el content-type.
  const prepared = await toWebP(file);

  const safeName = name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const extensionByType: Record<string, string | undefined> = {
    "image/webp": ".webp",
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/gif": ".gif",
  };
  const extension = extensionByType[prepared.type] ?? "";
  const fileName = safeName.endsWith(extension) ? safeName : `${safeName}${extension}`;
  const path = `vehicles/${vehicleId}/${fileName}`;

  const { error } = await supabase.storage
    .from(PHOTO_BUCKET)
    .upload(path, prepared, { upsert: true, contentType: prepared.type });

  if (error) return { ok: false, error: describeStorageError(error) };

  const { data } = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path);
  return { ok: true, url: `${data.publicUrl}?v=${Date.now()}` };
}
