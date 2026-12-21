/**
 * Formulario de alta de vehículo.
 *
 * Campos ordenados por importancia comercial (sucursal → marca → modelo →
 * año/km → precio → categoría/estado → datos técnicos → fotos → notas).
 * La marca es un select con las marcas permitidas por la base y las fotos se
 * suben al bucket (o se guardan como data URL en la demo local).
 */
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { toast } from "../../components/Toast";
import { fileToDataUrl, toWebP } from "../../lib/files";
import { isLocalDemo, uploadVehiclePhoto } from "../../lib/supabase";
import type { Branch } from "../../schemas/branch";
import {
  BRAND_VALUES,
  MODELS_BY_BRAND,
  STATUS_EDITABLE_VALUES,
  STATUS_LABELS,
  VEHICLE_CATEGORY_VALUES,
  vehicleEditableSchema,
  type Brand,
  type Vehicle,
} from "../../schemas/vehicle";
import type { MutationResult, VehicleFormPayload } from "./useVehicles";

interface VehicleFormProps {
  open: boolean;
  branches: Branch[];
  /** Stock actual: de acá salen las sugerencias de modelo y versión. */
  vehicles: Vehicle[];
  defaultBranchId: string;
  onClose: () => void;
  onCreate: (payload: VehicleFormPayload) => Promise<MutationResult>;
}

/** Valor del select que abre el input de texto libre. */
const OTHER = "__other__";

/** Modelos distintos ya cargados, opcionalmente filtrados por marca. */
function distinctModels(vehicles: Vehicle[], brand: string): string[] {
  const models = new Set<string>();
  for (const vehicle of vehicles) {
    if (vehicle.brand === brand && vehicle.model.trim()) models.add(vehicle.model.trim());
  }
  return [...models].sort((a, b) => a.localeCompare(b, "es"));
}


const CURRENT_YEAR = new Date().getFullYear();

interface FormState {
  branch_id: string;
  brand: string;
  model: string;
  modelOther: string;
  year: string;
  mileage: string;
  price: string;
  color: string;
  status: string;
  category: string;
  domain: string;
  ownerName: string;
  listedAt: string;
  published: boolean;
  publishedAt: string;
  slug: string;
  vin: string;
  notes: string;
  photos: string[];
}

function initialState(defaultBranchId: string): FormState {
  return {
    branch_id: defaultBranchId,
    brand: "Toyota",
    model: "",
    modelOther: "",
    year: String(CURRENT_YEAR),
    mileage: "0",
    price: "",
    color: "",
    status: "available",
    category: "SUV",
    domain: "",
    ownerName: "",
    listedAt: new Date().toISOString().slice(0, 10),
    published: false,
    publishedAt: "",
    slug: "",
    vin: "",
    notes: "",
    photos: [],
  };
}

export function VehicleForm({
  open,
  branches,
  vehicles,
  defaultBranchId,
  onClose,
  onCreate,
}: VehicleFormProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState<FormState>(() => initialState(defaultBranchId));
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      setValues(initialState(defaultBranchId));
      setError("");
      dialog.showModal();
    }
    if (!open && dialog.open) dialog.close();
  }, [open, defaultBranchId]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  // Modelos sugeridos en orden alfabético: precargados de la marca más los
  // que ya están en la base y no figuran ahí. Al cambiar de marca se reinicia.
  const modelOptions = [
    ...(MODELS_BY_BRAND[values.brand as Brand] ?? []),
    ...distinctModels(vehicles, values.brand).filter(
      (model) => !(MODELS_BY_BRAND[values.brand as Brand] ?? []).includes(model),
    ),
  ].sort((a, b) => a.localeCompare(b, "es"));

  const setBrand = (brand: string) => {
    setValues((current) => ({ ...current, brand, model: "", modelOther: "" }));
  };

  const resolvedModel = values.model === OTHER ? values.modelOther.trim() : values.model;

  const handleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;

    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const [index, file] of files.entries()) {
        if (!file.type.startsWith("image/")) {
          toast.error(`${file.name}: no es una imagen.`);
          continue;
        }
        if (isLocalDemo) {
          uploaded.push(await fileToDataUrl(await toWebP(file)));
          continue;
        }
        const result = await uploadVehiclePhoto(
          `form-${Date.now()}`,
          file,
          `photo-${Date.now()}-${index}`,
        );
        if (!result.ok) {
          toast.error(result.error ?? "No se pudo subir la foto.");
          continue;
        }
        uploaded.push(result.url as string);
      }
      if (uploaded.length) set("photos", [...values.photos, ...uploaded]);
    } catch {
      toast.error("No se pudieron procesar las fotos.");
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = (index: number) => {
    set(
      "photos",
      values.photos.filter((_, current) => current !== index),
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const payload: VehicleFormPayload = {
      branch_id: values.branch_id,
      brand: values.brand,
      model: resolvedModel,
      year: Number(values.year),
      mileage: Number(values.mileage),
      price: values.price.trim() === "" ? null : Number(values.price),
      color: values.color.trim() || null,
      status: values.status,
      category: values.category || null,
      domain: values.domain.trim() ? values.domain.trim().toUpperCase() : null,
      owner_name: values.ownerName.trim() || null,
      listed_at: values.listedAt,
      published: values.published,
      published_at: values.published && values.publishedAt.trim() ? values.publishedAt.trim() : null,
      slug: values.slug.trim() || null,
      vin: values.vin.trim() || null,
      notes: values.notes.trim(),
      photos: values.photos,
      image_url: values.photos[0] ?? null,
    };

    const parsed = vehicleEditableSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisá los datos.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await onCreate(payload);
      if (!result.ok) {
        setError(result.error ?? "No se pudo crear el vehículo.");
        return;
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const field = (name: keyof FormState, label: string, input: ReactNode, full = false) => (
    <div className={`field${full ? " field--full" : ""}`}>
      <label htmlFor={`vehicle-form-${name}`}>{label}</label>
      {input}
    </div>
  );

  return (
    <dialog
      ref={dialogRef}
      className="modal modal--wide vehicle-form"
      onClose={onClose}
      aria-labelledby="vehicle-form-title"
    >
      <form onSubmit={(event) => void handleSubmit(event)}>
        <div className="modal__head">
          <div>
            <p className="modal__sub">Alta de stock</p>
            <h2 className="modal__title" id="vehicle-form-title">
              Nuevo vehículo
            </h2>
          </div>
          <button
            type="button"
            className="modal__close"
            onClick={onClose}
            aria-label="Cerrar formulario"
          >
            ×
          </button>
        </div>

        <div className="modal__body">
          <div className="vehicle-form__grid">
            {field(
              "branch_id",
              "Ubicación física",
              <select
                id="vehicle-form-branch_id"
                value={values.branch_id}
                onChange={(event) => set("branch_id", event.target.value)}
                required
              >
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
              </select>,
            )}

            {field(
              "brand",
              "Marca",
              <select
                id="vehicle-form-brand"
                value={values.brand}
                onChange={(event) => setBrand(event.target.value)}
              >
                {BRAND_VALUES.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand}
                  </option>
                ))}
              </select>,
            )}

            {field(
              "model",
              "Modelo",
              <>
                <select
                  id="vehicle-form-model"
                  value={values.model}
                  onChange={(event) => set("model", event.target.value)}
                  required
                >
                  <option value="">Elegir…</option>
                  {modelOptions.map((model) => (
                    <option key={model} value={model}>
                      {model}
                    </option>
                  ))}
                  <option value={OTHER}>Otro…</option>
                </select>
                {values.model === OTHER ? (
                  <input
                    id="vehicle-form-model-other"
                    value={values.modelOther}
                    onChange={(event) => set("modelOther", event.target.value)}
                    placeholder="Ej. Hilux CD 4x4 SRV"
                    required
                  />
                ) : null}
              </>,
              true,
            )}

            {field(
              "year",
              "Año",
              <input
                id="vehicle-form-year"
                type="number"
                min={1970}
                max={CURRENT_YEAR}
                value={values.year}
                onChange={(event) => set("year", event.target.value)}
                required
              />,
            )}

            {field(
              "mileage",
              "Kilómetros",
              <input
                id="vehicle-form-mileage"
                type="number"
                min={0}
                step={1}
                value={values.mileage}
                onChange={(event) => set("mileage", event.target.value)}
                required
              />,
            )}

            {field(
              "price",
              "Precio (ARS)",
              <input
                id="vehicle-form-price"
                type="text"
                inputMode="numeric"
                value={
                  values.price
                    ? new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }).format(
                        Number(values.price),
                      )
                    : ""
                }
                onChange={(event) =>
                  set("price", event.target.value.replace(/[^\d]/g, "").slice(0, 12))
                }
                placeholder="Vacío = consultar"
              />,
            )}

            {field(
              "category",
              "Categoría",
              <select
                id="vehicle-form-category"
                value={values.category}
                onChange={(event) => set("category", event.target.value)}
              >
                {VEHICLE_CATEGORY_VALUES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>,
            )}

            {field(
              "status",
              "Condición",
              <select
                id="vehicle-form-status"
                value={values.status}
                onChange={(event) => set("status", event.target.value)}
              >
                {STATUS_EDITABLE_VALUES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </option>
                ))}
              </select>,
            )}

            {field(
              "domain",
              "Dominio",
              <input
                id="vehicle-form-domain"
                value={values.domain}
                onChange={(event) => set("domain", event.target.value.toUpperCase())}
                placeholder="Ej. AB123CD"
              />,
            )}

            {field(
              "ownerName",
              "Titular",
              <input
                id="vehicle-form-ownerName"
                value={values.ownerName}
                onChange={(event) => set("ownerName", event.target.value)}
                placeholder="Ej. PEREZ JUAN"
              />,
            )}

            {field(
              "listedAt",
              "Fecha ingreso",
              <input
                id="vehicle-form-listedAt"
                type="date"
                value={values.listedAt}
                onChange={(event) => set("listedAt", event.target.value)}
                required
              />,
            )}

            {field(
              "published",
              "Visibilidad",
              <label className="field__check">
                <input
                  type="checkbox"
                  checked={values.published}
                  onChange={(event) => set("published", event.target.checked)}
                />
                <span>Publicado en la web</span>
              </label>,
            )}

            {field(
              "publishedAt",
              "Fecha publicación",
              <input
                id="vehicle-form-publishedAt"
                type="date"
                value={values.publishedAt}
                onChange={(event) => set("publishedAt", event.target.value)}
                disabled={!values.published}
              />,
            )}

            {field(
              "color",
              "Color",
              <input
                id="vehicle-form-color"
                value={values.color}
                onChange={(event) => set("color", event.target.value)}
                placeholder="Ej. Blanco"
              />,
            )}

            {field(
              "vin",
              "VIN",
              <input
                id="vehicle-form-vin"
                value={values.vin}
                onChange={(event) => set("vin", event.target.value)}
                placeholder="Obligatorio si el auto no tiene dominio"
              />,
            )}

            {field(
              "slug",
              "Slug de foto",
              <input
                id="vehicle-form-slug"
                value={values.slug}
                onChange={(event) => set("slug", event.target.value)}
                placeholder="Ej. toyota-hilux"
              />,
            )}

            <div className="field field--full">
              <label htmlFor="vehicle-form-photos">Fotos</label>
              <input
                id="vehicle-form-photos"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                onChange={(event) => void handleFiles(event)}
                disabled={uploading}
              />
              <p className="field__hint">
                La primera foto es la portada. Podés subir varias y quitarlas antes de guardar.
                Apaisada (horizontal, no vertical), en 4:3 o 16:9, con el vehículo centrado y
                completo dentro del cuadro. Se convierte a WebP de 1600 px de ancho como máximo.
              </p>
              {values.photos.length > 0 ? (
                <ul className="vehicle-form__photos">
                  {values.photos.map((url, index) => (
                    <li key={`${url.slice(-24)}-${index}`} className="vehicle-form__thumb">
                      <img src={url} alt="" />
                      <button
                        type="button"
                        onClick={() => removePhoto(index)}
                        aria-label={`Quitar foto ${index + 1}`}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            {field(
              "notes",
              "Notas (obligatorias)",
              <textarea
                id="vehicle-form-notes"
                rows={3}
                value={values.notes}
                onChange={(event) => set("notes", event.target.value)}
                placeholder="Especificá el detalle según la condición del vehículo"
                required
              />,
              true,
            )}
          </div>

          {error ? (
            <p className="field__error" role="alert">
              {error}
            </p>
          ) : null}

          <div className="vehicle-form__actions">
            <button
              type="button"
              className="button button--ghost"
              onClick={onClose}
              disabled={submitting}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="button button--primary"
              disabled={submitting || uploading}
            >
              {submitting ? "Guardando…" : "Crear vehículo"}
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
