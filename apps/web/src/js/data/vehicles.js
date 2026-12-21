/**
 * Fuente de datos del catálogo público.
 *
 * Detrás hay dos backends y un solo contrato:
 *
 *  - `null`  → no se pudo leer (sin credenciales, red caída, respuesta inválida).
 *              El llamador conserva lo que ya estaba pintado.
 *  - `[]`    → la base respondió y no hay stock disponible. Es un catálogo vacío
 *              real: no se debe reemplazar por datos estáticos.
 *  - `Array` → filas ya traducidas a la forma que consume `catalog.js`.
 *
 * La lectura usa la clave `anon`: las políticas de `002_rls.sql` limitan a
 * `status = 'available'` y a sucursales activas. La clave es pública por diseño;
 * el filtrado lo hace la base, no el navegador.
 */

/** Campos que la UI del catálogo consume (ver createVehicleCard y vehicle-page). */
const IMAGE_BASE = "/img/ig/stock";

const mileageFormatter = new Intl.NumberFormat("es-AR");

/** "27500" → "27.500 km". `null` cuando no hay un número válido. */
export function formatMileage(value) {
  const n = Number(value);
  return Number.isFinite(n) ? `${mileageFormatter.format(n)} km` : null;
}

function imageFor(slug, imageUrl) {
  const remote = typeof imageUrl === "string" ? imageUrl.trim() : "";
  if (remote && /^https:\/\/[^\s]+$/.test(remote)) return remote;
  return typeof slug === "string" && slug ? `${IMAGE_BASE}/${slug}-1200.webp` : null;
}

/**
 * Ficha técnica de la web a partir de una fila de Postgres.
 * Mantiene la paridad exacta con lo que hoy muestran las fichas estáticas.
 */
export function buildSpecs(row) {
  const specs = {};
  if (row.brand) specs.Marca = row.brand;
  if (row.model) specs.Modelo = row.model;
  if (row.version) specs.Versión = row.version;
  if (row.year !== null && row.year !== undefined) specs.Año = String(row.year);
  const km = formatMileage(row.mileage);
  if (km) specs.Kilómetros = km;
  specs.Financiación = "Personalizada, hasta 24 cuotas";
  specs.Garantía = "Consultar por unidad";
  return specs;
}

/**
 * Fila de `public.vehicles` → objeto del catálogo.
 * Puro: no toca red ni DOM. Un vehículo sin slug conserva el uuid como id, así
 * la ruta `#/vehiculo/:id` sigue funcionando aunque todavía no tenga foto.
 */
export function mapVehicleRow(row) {
  const source = row ?? {};
  const slug = typeof source.slug === "string" && source.slug ? source.slug : null;
  const rawUrl = typeof source.image_url === "string" ? source.image_url.trim() : "";
  const remote = /^https:\/\/[^\s]+$/.test(rawUrl) ? rawUrl : null;
  const photos = Array.isArray(source.photos)
    ? source.photos.filter(
        (url) => typeof url === "string" && /^https:\/\/[^\s]+$/.test(url.trim()),
      )
    : [];
  const image = remote ?? photos[0] ?? imageFor(slug);
  const price = source.price === null || source.price === undefined ? null : Number(source.price);
  const mileageNumber =
    source.mileage === null || source.mileage === undefined ? null : Number(source.mileage);
  const name = [source.brand, source.model].filter(Boolean).join(" ").trim();

  return {
    id: slug ?? String(source.id ?? ""),
    name,
    brand: source.brand ?? null,
    type: "auto",
    category: source.category ?? null,
    badge: Number(source.mileage) === 0 ? "0 km" : null,
    price: Number.isFinite(price) ? price : null,
    poster: image,
    image,
    photos,
    year: source.year === null || source.year === undefined ? null : String(source.year),
    km: formatMileage(source.mileage),
    // Número crudo para los filtros de rango (el `km` visible va formateado).
    kmValue: Number.isFinite(mileageNumber) ? mileageNumber : null,
    version: source.version ?? null,
    // Fecha de ingreso tal como la devuelve la base: ordena "Nuevos ingresos"
    // (S13). El respaldo local no la trae y queda null: nunca se inventa. No se
    // muestra en el copy, que sigue sin exponer fechas.
    createdAt: source.created_at ?? null,
    specs: buildSpecs(source),
  };
}

/** URL de PostgREST para el stock publicado. */
export function catalogEndpoint(url) {
  const base = String(url).replace(/\/+$/, "");
  // Ni `price`, ni `status`, ni `domain`/`vin` se piden: esas columnas están
  // revocadas para `anon` (migraciones 006 y 010) y el visitante nunca debe
  // verlas. Qué filas devuelve lo decide la RLS: solo publicadas y disponibles.
  // `id` desempata el `created_at` para un orden estable.
  // `created_at` sí se pide: es la fecha de ingreso que ordena el carrusel de
  // "Nuevos ingresos" (S13) y `anon` puede leerla (migración 010). No se
  // muestra en el copy.
  const fields = "id,brand,model,version,year,mileage,category,slug,image_url,photos,created_at";
  return `${base}/rest/v1/vehicles?select=${fields}&order=created_at.desc,id.asc`;
}

/**
 * Lee el stock publicado.
 * Devuelve `null` ante cualquier falla para que el llamador no pierda lo pintado.
 */
export async function fetchVehicles({ url, anonKey, fetchImpl = globalThis.fetch } = {}) {
  if (!url || !anonKey || typeof fetchImpl !== "function") return null;

  try {
    const response = await fetchImpl(catalogEndpoint(url), {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        Accept: "application/json",
      },
    });

    if (!response || response.ok !== true) return null;

    const rows = await response.json();
    if (!Array.isArray(rows)) return null;

    return rows.map(mapVehicleRow);
  } catch {
    return null;
  }
}

/**
 * Respaldo local de emergencia (`public/data/vehicles-fallback.json`).
 * Se usa solo si Supabase no responde, para que la página se pueda ver.
 * Devuelve `null` si tampoco se puede leer: el llamador muestra el error.
 */
export async function fetchFallbackVehicles({ fetchImpl = globalThis.fetch } = {}) {
  if (typeof fetchImpl !== "function") return null;

  try {
    const response = await fetchImpl("/data/vehicles-fallback.json", {
      headers: { Accept: "application/json" },
    });

    if (!response || response.ok !== true) return null;

    const rows = await response.json();
    if (!Array.isArray(rows)) return null;

    return rows.map(mapVehicleRow);
  } catch {
    return null;
  }
}
