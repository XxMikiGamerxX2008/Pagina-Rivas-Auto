/**
 * Celda "Foto" de la grilla: miniatura + botón que abre el selector de archivos
 * del sistema operativo. Es el camino intuitivo para cargar una imagen guardada
 * en la PC de la concesionaria, sin tocar URLs ni el pipeline de WebP.
 *
 *  - Modo Supabase: sube el archivo al bucket `vehicle-photos` y guarda la URL
 *    pública en `vehicles.image_url`.
 *  - Modo demo local: convierte la imagen a data URL y la guarda en el estado
 *    local (no llega a Supabase ni a la web pública).
 */
import { useRef, useState, type ChangeEvent } from "react";
import { toast } from "../../components/Toast";
import { fileToDataUrl, toWebP } from "../../lib/files";
import { isLocalDemo, uploadVehiclePhoto } from "../../lib/supabase";
import type { Vehicle } from "../../schemas/vehicle";
import type { MutationResult } from "./useVehicles";

/**
 * Guía de cámara recomendada (S11): la misma que muestra el formulario de alta.
 * Va en el `title` del botón porque la celda es angosta y un texto fijo robaría
 * alto a la fila de la grilla.
 */
const PHOTO_GUIDE =
  "Apaisada (horizontal, no vertical), en 4:3 o 16:9, con el vehículo centrado y completo " +
  "dentro del cuadro. Se convierte a WebP de 1600 px de ancho como máximo.";

interface PhotoCellProps {
  value: unknown;
  data: Vehicle;
  /** Guarda la URL resultante en la fila (image_url). */
  onSavePhoto?: (id: string, url: string, oldUrl: unknown) => Promise<MutationResult>;
}

export function PhotoCell({ value, data, onSavePhoto }: PhotoCellProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const url = typeof value === "string" && value ? value : null;

  const openPicker = () => inputRef.current?.click();

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = ""; // permite re-elegir el mismo archivo
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Elegí una imagen (JPG, PNG, WebP o GIF).");
      return;
    }

    setBusy(true);
    try {
      let nextUrl: string | null = null;
      if (isLocalDemo) {
        nextUrl = await fileToDataUrl(await toWebP(file));
      } else {
        const result = await uploadVehiclePhoto(data.id, file);
        if (!result.ok) {
          toast.error(result.error ?? "No se pudo subir la foto.");
          return;
        }
        nextUrl = result.url ?? null;
      }

      if (!nextUrl) return;
      const outcome = await onSavePhoto?.(data.id, nextUrl, data.image_url);
      if (outcome?.ok) toast.success("Foto actualizada.");
    } catch {
      toast.error("No se pudo procesar la imagen.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="photo-cell">
      {url ? (
        <img className="photo-cell__thumb" src={url} alt="" />
      ) : (
        <span className="photo-cell__empty">{data.slug ? "Foto por slug" : "Sin foto"}</span>
      )}
      <button
        type="button"
        className="photo-cell__btn"
        onClick={openPicker}
        disabled={busy || !onSavePhoto}
        title={
          url
            ? `Reemplazar la foto actual. ${PHOTO_GUIDE}`
            : `Subir una foto desde esta PC. ${PHOTO_GUIDE}`
        }
      >
        {busy ? "Subiendo…" : url ? "Cambiar" : "Subir foto"}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        hidden
        onChange={(event) => void handleFile(event)}
      />
    </div>
  );
}
