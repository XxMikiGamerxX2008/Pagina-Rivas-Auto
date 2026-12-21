/**
 * Esquema Zod de `vehicles` (supuesto S3) + utilidades de validación por campo.
 *
 * Dos usos distintos:
 *   1. `parseVehicleRow`  → valida lo que llega de Supabase antes de pintarlo.
 *   2. `parseVehicleField`→ valida UNA celda editada en la grilla, antes de
 *      mandarla a la base. Es la misma regla que usa el servidor, así lo que
 *      acepta la UI lo acepta Postgres.
 */
import { z } from "zod";

// ---------------------------------------------------------------------------
// Enums (valores exactos de la base)
// ---------------------------------------------------------------------------
export const STATUS_VALUES = [
  "available",
  "reserved",
  "unavailable",
  "sold",
  "in_service",
] as const;
/**
 * Estados que el panel permite elegir: Disponible, No disponible, Reservado y
 * Vendido. "in_service" queda solo como histórico de fichas viejas.
 */
export const STATUS_EDITABLE_VALUES = [
  "available",
  "unavailable",
  "reserved",
  "sold",
] as const;

/**
 * Formato de dominio (patente argentina). Espeja el check
 * `vehicles_domain_format` de la migración 010: autos viejos AAA999, autos
 * nuevos AA999BB y motos A999AAA.
 */
export const DOMAIN_PATTERN = /^(?:[A-Z]{3}[0-9]{3}|[A-Z]{2}[0-9]{3}[A-Z]{2}|[A-Z][0-9]{3}[A-Z]{3})$/;

/** Fecha ISO corta (YYYY-MM-DD) de "Fecha ingreso" y "Fecha publicación". */
export const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Fecha ISO que además exista en el calendario (rechaza 2026-13-45). */
function isoDateSchema(message: string) {
  return z
    .string()
    .regex(ISO_DATE_PATTERN, message)
    .refine(
      (value) => !Number.isNaN(new Date(`${value}T00:00:00`).getTime()),
      { message },
    );
}

/**
 * Categorías del catálogo público. Es el espejo del check de la migración
 * `003_catalog_fields.sql`: si se agrega una, primero va la base.
 */
export const VEHICLE_CATEGORY_VALUES = ["Hatchback", "Pickup", "Sedán", "SUV", "Utilitario"] as const;

/**
 * Marcas admitidas. Es el espejo del check `vehicles_brand_allowed` de la
 * migración `006_vehicle_form_fields.sql`: no se permiten marcas libres.
 */
export const BRAND_VALUES = [
  "Audi",
  "BAIC",
  "BMW",
  "Chery",
  "Chevrolet",
  "Citroën",
  "DFSK",
  "Fiat",
  "Ford",
  "Honda",
  "Hyundai",
  "Jeep",
  "Kia",
  "Mercedes-Benz",
  "Mitsubishi",
  "Nissan",
  "Peugeot",
  "RAM",
  "Renault",
  "Toyota",
  "Volkswagen",
] as const;

/** Formato del slug de la foto: minúsculas, números y guiones simples. */
export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const statusSchema = z.enum(STATUS_VALUES);
export const statusEditSchema = z.enum(STATUS_EDITABLE_VALUES);
export const categorySchema = z.enum(VEHICLE_CATEGORY_VALUES);
export const brandSchema = z.enum(BRAND_VALUES);

export type Brand = z.infer<typeof brandSchema>;

/**
 * Modelos precargados por marca (mercado argentino). Son sugerencias
 * independientes del stock: siempre están disponibles para no cargar mal un
 * modelo desde el principio. Los modelos que ya están en la base y no figuran
 * acá se agregan a la lista en la UI.
 */
export const MODELS_BY_BRAND: Record<Brand, readonly string[]> = {
  Toyota: ["Corolla", "Corolla Cross", "Etios", "Hilux", "SW4", "Yaris"],
  Volkswagen: ["Amarok", "Gol Trend", "Nivus", "Polo", "Saveiro", "T-Cross", "Taos", "Vento"],
  Ford: ["EcoSport", "Focus", "Ka", "Maverick", "Ranger", "Territory"],
  Fiat: ["Cronos", "Fiorino", "Mobi", "Pulse", "Strada", "Toro"],
  Chevrolet: ["Cruze", "Onix", "Prisma", "S10", "Spin", "Tracker"],
  Renault: ["Captur", "Duster", "Kangoo", "Kwid", "Logan", "Oroch", "Sandero"],
  Peugeot: ["2008", "208", "3008", "Boxer", "Partner"],
  Nissan: ["Frontier", "Kicks", "Leaf", "Sentra", "Versa", "X-Trail"],
  Jeep: ["Commander", "Compass", "Renegade", "Wrangler"],
  Hyundai: ["Creta", "HB20", "HB20S", "Santa Fe", "Tucson"],
  Honda: ["City", "Civic", "CR-V", "HR-V", "WR-V"],
  "Citroën": ["Berlingo", "C3", "C4 Cactus", "C5 Aircross", "Jumpy"],
  Kia: ["Cerato", "Rio", "Seltos", "Sorento", "Sportage"],
  Mitsubishi: ["ASX", "Eclipse Cross", "L200", "Outlander"],
  "Mercedes-Benz": ["Clase A", "Clase C", "GLA", "GLC", "Sprinter"],
  BMW: ["Serie 1", "Serie 3", "X1", "X3", "X5"],
  Audi: ["A1", "A3", "A4", "Q3", "Q5"],
  RAM: ["1500", "2500", "Dakota", "Rampage"],
  Chery: ["QQ", "Tiggo 2", "Tiggo 4", "Tiggo 7", "Tiggo 8"],
  BAIC: ["BJ40", "X35", "X55", "X7"],
  DFSK: ["C31", "C32", "Glory 500", "Glory 580"],
};

export type VehicleStatus = z.infer<typeof statusSchema>;
export type VehicleCategory = z.infer<typeof categorySchema>;

// ---------------------------------------------------------------------------
// Etiquetas en español (la base guarda inglés, la UI muestra español)
// ---------------------------------------------------------------------------
export const STATUS_LABELS: Record<VehicleStatus, string> = {
  available: "Disponible",
  reserved: "Reservado",
  unavailable: "No disponible",
  sold: "Vendido",
  in_service: "En servicio",
};

/** Etiquetas de Visibilidad (columna "Estado" del Excel) del control de publicación. */
export const PUBLISHED_LABELS = { true: "Publicado", false: "Sin Publicar" } as const;

// ---------------------------------------------------------------------------
// Esquema completo
// ---------------------------------------------------------------------------
const idText = z.string().min(1, "El identificador es obligatorio");
const optionalText = z.string().nullish();

/** URL https de foto cargada desde el panel, o data URL (solo demo local). */
const optionalImageUrl = z
  .string()
  .trim()
  .regex(
    /^(https:\/\/[^\s]+|data:image\/[^\s]+)$/,
    "La foto debe ser una URL https o una imagen cargada",
  )
  .nullish();
const CURRENT_YEAR = new Date().getFullYear();

// Base sin refinamientos: sobre ella se montan el esquema completo (con la
// regla cruzada dominio/VIN) y el esquema editable de la grilla (.omit()).
const vehicleSchemaBase = z.object({
  id: idText,
  branch_id: z.string().min(1, "La sucursal es obligatoria"),
  vin: optionalText,
  brand: brandSchema,
  model: z.string().trim().min(1, "El modelo es obligatorio"),
  version: optionalText,
  year: z.coerce
    .number()
    .int()
    // Espejo del check `vehicles_year_range` de la migración 008.
    .min(1970)
    .max(CURRENT_YEAR),
  mileage: z.coerce.number().int().min(0),
  // Nullable: el catálogo público publica unidades "a consultar". Ojo con el
  // orden: `.nullish()` sobre el schema coercido deja pasar null sin
  // convertirlo en 0 (Number(null) === 0).
  price: z.coerce.number().min(0).nullish(),
  color: optionalText,
  status: statusSchema.default("available"),
  category: categorySchema.nullish(),
  // Dominio (patente): se guarda en mayúsculas; obligatorio salvo que haya VIN
  // (regla de la migración 010: nunca faltan los dos a la vez).
  domain: z
    .string()
    .trim()
    .toUpperCase()
    .regex(DOMAIN_PATTERN, "Patente inválida (usá AAA999, AA999BB o A999AAA)")
    .nullish(),
  // Titular del vehículo (columna del Excel del cliente).
  owner_name: optionalText,
  // Fecha ingreso: día en que el vehículo entró al listado. Alimenta el
  // semáforo de colores del panel.
  listed_at: isoDateSchema("Fecha ingreso inválida (usá AAAA-MM-DD)").nullish(),
  // Estado de publicación en la web: Publicado / Sin Publicar.
  published: z.boolean().default(false),
  // Fecha de publicación (columna "Fecha" del Excel).
  published_at: isoDateSchema("Fecha de publicación inválida (usá AAAA-MM-DD)").nullish(),
  slug: z
    .string()
    .trim()
    .regex(SLUG_PATTERN, "El slug solo admite minúsculas, números y guiones simples")
    .nullish(),
  image_url: optionalImageUrl,
  photos: z
    .array(
      z
        .string()
        .trim()
        .regex(
          /^(https:\/\/[^\s]+|data:image\/[^\s]+)$/,
          "La foto debe ser una URL https o una imagen cargada",
        ),
    )
    .default([]),
  // Notas opcionales (DECISIÓN TEMPORAL a revisar): el detalle por estado no se
  // exige. Espeja el drop del check `vehicles_status_notes_required` de la 010.
  notes: z.string().trim().nullish(),
  created_at: optionalText,
  updated_at: optionalText,
});

/** Esquema completo de fila, con la regla cruzada dominio/VIN. */
export const vehicleSchema = vehicleSchemaBase.superRefine((row, ctx) => {
  // Regla combinada del cliente: si el auto no tiene dominio, el VIN es
  // obligatorio (también para 0km).
  if (!row.domain && !row.vin) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Sin dominio, el VIN es obligatorio",
      path: ["vin"],
    });
  }
});

export type Vehicle = z.infer<typeof vehicleSchema>;

/** Columnas que la grilla puede editar (todo menos id y timestamps). */
export const vehicleEditableSchema = vehicleSchemaBase
  .omit({
    id: true,
    created_at: true,
    updated_at: true,
    // La versión no se edita en el panel: el campo quedó fuera de la UI.
    version: true,
  })
  .extend({
    // El editor solo ofrece dos estados; sold/in_service quedan como histórico.
    status: statusEditSchema,
  });

export type VehicleEditableField = keyof z.infer<typeof vehicleEditableSchema>;

/** Campos booleanos: la grilla los edita con un select, no con texto. */
export const BOOLEAN_FIELDS = new Set<string>(["published"]);

/** Campos de fecha ISO corta (se muestran y editan como AAAA-MM-DD). */
export const DATE_FIELDS = new Set<string>(["listed_at", "published_at"]);

/** Última fecha de informe del stock (para el semáforo de "Fecha ingreso"). */
export const NUEVO_INGRESO_DIAS = 30;

export const VEHICLE_EDITABLE_FIELDS = Object.keys(vehicleEditableSchema.shape) as VehicleEditableField[];

/** Campos opcionales: si el usuario los vacía, se guarda NULL (no string vacío). */
const OPTIONAL_FIELDS = new Set<string>([
  "vin",
  "domain",
  "owner_name",
  "listed_at",
  "published_at",
  "color",
  "slug",
  "category",
  "image_url",
  // El precio ahora es opcional ("consultar"): vaciar la celda guarda NULL,
  // no un cero que el catálogo mostraría como precio real.
  "price",
]);

export const FIELD_LABELS: Record<VehicleEditableField, string> = {
  branch_id: "Ubicación física",
  vin: "VIN",
  brand: "Marca",
  model: "Modelo",
  year: "Año",
  mileage: "Kilómetros",
  price: "Precio",
  color: "Color",
  status: "Condición",
  category: "Categoría",
  domain: "Dominio",
  owner_name: "Titular",
  listed_at: "Fecha ingreso",
  published: "Visibilidad",
  published_at: "Fecha publicación",
  slug: "Slug de foto",
  image_url: "Foto (URL)",
  photos: "Fotos",
  notes: "Notas",
};

// ---------------------------------------------------------------------------
// Validación de una fila completa
// ---------------------------------------------------------------------------
export function parseVehicleRow(raw: unknown, index = 0): Vehicle {
  const result = vehicleSchema.safeParse(raw);
  if (!result.success) {
    const first = result.error.issues[0];
    throw new Error(`Vehículo inválido en la fila ${index + 1}: ${first?.message ?? "datos inesperados"}`);
  }
  return result.data;
}

export function parseVehicleRows(raw: unknown): Vehicle[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((row, index) => parseVehicleRow(row, index));
}

// ---------------------------------------------------------------------------
// Validación de una celda
// ---------------------------------------------------------------------------
export type FieldParseResult =
  | { ok: true; value: string | number | null }
  | { ok: false; error: string };

const fieldSchemas: Record<string, z.ZodType> = vehicleEditableSchema.shape;

/**
 * Normaliza un precio escrito con formato es-AR ("32.900.000" o "19.999,50")
 * a número plano para Zod. Los puntos solo se quitan cuando agrupan de a
 * tres ("32.900.000" → 32900000), así "1.5" no se convierte en 15 por error.
 */
function normalizePriceText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed === "") return "";
  if (trimmed.includes(",")) {
    return trimmed.replace(/\./g, "").replace(",", ".");
  }
  if (/^-?\d{1,3}(\.\d{3})+$/.test(trimmed)) {
    return trimmed.replace(/\./g, "");
  }
  return trimmed;
}

/**
 * Normaliza lo que entrega el editor de AG Grid antes de validar:
 * recorta espacios y convierte "vacío" en NULL para los campos opcionales.
 */
function normalizeRawValue(field: string, raw: unknown): unknown {
  if (typeof raw === "string") {
    if (field === "price") {
      const normalized = normalizePriceText(raw);
      return normalized === "" ? null : normalized;
    }
    const trimmed = raw.trim();
    if (trimmed === "" && OPTIONAL_FIELDS.has(field)) return null;
    return trimmed;
  }
  return raw;
}

/** Convierte un issue de Zod en un mensaje accionable en español. */
function describeIssue(field: VehicleEditableField, issue: unknown): string {
  const label = FIELD_LABELS[field];
  const i = issue as {
    code?: string;
    message?: string;
    minimum?: unknown;
    maximum?: unknown;
    expected?: unknown;
  };

  switch (i.code) {
    case "invalid_type":
      // AG Grid entrega `null` al vaciar un editor de texto: no es un error
      // numérico. El mensaje debe hablar del tipo que esperaba el esquema.
      return i.expected === "string"
        ? `${label}: completá un texto válido.`
        : `${label}: se espera un número válido.`;
    case "too_small":
      return `${label} no puede ser menor a ${String(i.minimum)}.`;
    case "too_big":
      return `${label} no puede ser mayor a ${String(i.maximum)}.`;
    case "invalid_value":
    case "invalid_enum_value":
      return `${label}: elegí uno de los valores admitidos.`;
    default:
      return i.message ? `${label}: ${i.message}` : `${label}: el valor no es válido.`;
  }
}

/**
 * Valida y normaliza el nuevo valor de una celda.
 * Devuelve el valor listo para mandar a Supabase, o el error para el toast.
 */
export function parseVehicleField(field: VehicleEditableField, raw: unknown): FieldParseResult {
  const schema = fieldSchemas[field];
  if (!schema) return { ok: false, error: `El campo "${field}" no es editable.` };

  const value = normalizeRawValue(field, raw);
  // Un color es texto: aunque el editor de la grilla ya lo bloquee, nadie debe
  // poder guardar "Rojo 2" viniendo de otro camino (paste, API, consola).
  if (field === "color" && typeof value === "string" && /\d/.test(value)) {
    return { ok: false, error: "Color: no se permiten números." };
  }

  // El dominio se normaliza a mayúsculas antes de validar.
  if (field === "domain" && typeof value === "string") {
    return finishParse(field, value.toUpperCase());
  }

  return finishParse(field, value);
}

function finishParse(
  field: VehicleEditableField,
  value: unknown,
): FieldParseResult {
  const schema = fieldSchemas[field];
  if (!schema) return { ok: false, error: `El campo "${field}" no es editable.` };

  // La foto es una URL https (Supabase) o una data URL (solo demo local).
  if (field === "image_url" && typeof value === "string" && value !== "") {
    if (!/^(https:\/\/[^\s]+|data:image\/[^\s]+)$/.test(value)) {
      return { ok: false, error: "Foto: subí una imagen o pegá una URL https." };
    }
  }

  const result = schema.safeParse(value);

  if (!result.success) {
    return { ok: false, error: describeIssue(field, result.error.issues[0]) };
  }

  const data = result.data;
  // Booleanos y fechas salen tal cual; el resto ya se normalizó arriba.
  // Los textos se guardan recortados; los numéricos ya vienen coercidos.
  if (typeof data === "string") return { ok: true, value: data.trim() === "" ? null : data.trim() };
  if (typeof data === "number") return { ok: true, value: data };
  if (data === null || data === undefined) return { ok: true, value: null };
  return { ok: true, value: String(data) };
}

/** ¿La columna es editable en la grilla? (sirve también para tests) */
export function isEditableField(field: string): field is VehicleEditableField {
  return field in fieldSchemas;
}

// ---------------------------------------------------------------------------
// Formateo para la UI
// ---------------------------------------------------------------------------
const priceFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("es-AR");

export function formatPrice(value: unknown): string {
  // `price` es nullable ("consultar precio"). `Number(null)` es 0, así que sin
  // esta guarda una ficha a convenir mostraría un precio de cero.
  if (value === null || value === undefined || value === "") return "—";
  const n = Number(value);
  return Number.isFinite(n) ? priceFormatter.format(n) : "—";
}

export function formatNumber(value: unknown): string {
  const n = Number(value);
  return Number.isFinite(n) ? numberFormatter.format(n) : "—";
}

export function formatDateTime(value: unknown): string {
  if (typeof value !== "string" || value === "") return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
