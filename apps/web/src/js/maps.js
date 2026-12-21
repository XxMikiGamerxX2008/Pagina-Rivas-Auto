/**
 * OpenStreetMap embed (Leaflet) with a graceful fallback.
 *
 * No API key and no Google SDK: raster tiles straight from openstreetmap.org,
 * pan/zoom/pinch for the visitor, and a deep link to Google Maps when they want
 * the actual route. Leaflet is imported on demand, so it never blocks the page.
 */

export const MAP_FALLBACK_NOTE = "El mapa interactivo no está disponible ahora. Usá el enlace de abajo.";

export const RIVAS_LOCATION = {
  label: "Concesionaria Rivas Auto",
  address: "Primera Junta 1022, Gualeguaychú, Entre Ríos, Argentina",
  lat: -32.993329,
  lng: -58.521745,
  zoom: 16,
};

export const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

export const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';

export function buildMapsLink({ address }) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

/**
 * Opens Google Maps ready to navigate. The destination is the postal address so
 * it resolves to the business listing; coordinates are only the fallback.
 */
export function buildDirectionsLink({ address = "", lat, lng } = {}) {
  const destination = address ? encodeURIComponent(address) : encodeURIComponent(`${lat},${lng}`);
  return `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
}

function showFallback({ canvas, fallback, note, message = MAP_FALLBACK_NOTE }) {
  if (canvas) canvas.hidden = true;
  if (fallback) fallback.hidden = false;
  if (note) note.textContent = message;
}

export async function initMap({ doc = document, win = window, location = RIVAS_LOCATION } = {}) {
  const canvas = doc.getElementById("map-canvas");
  const fallback = doc.getElementById("map-fallback");
  const note = doc.getElementById("map-note");

  if (!canvas) return { ok: false, reason: "no-canvas" };

  // The static fallback stays up until the tiles are actually mounted.
  if (note) note.textContent = "";

  try {
    const [{ default: L }] = await Promise.all([
      import("leaflet"),
      import("leaflet/dist/leaflet.css"),
    ]);

    const map = L.map(canvas, {
      center: [location.lat, location.lng],
      zoom: location.zoom,
      minZoom: 3,
      maxZoom: 19,
      // The page keeps the wheel: zoom is available with the buttons and pinch.
      scrollWheelZoom: false,
      zoomControl: true,
    });

    L.tileLayer(TILE_URL, {
      maxZoom: 19,
      attribution: TILE_ATTRIBUTION,
    }).addTo(map);

    const marker = L.marker([location.lat, location.lng], {
      title: location.label,
      icon: L.divIcon({
        className: "map__marker",
        html: "",
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      }),
    }).addTo(map);

    const popup = doc.createElement("div");
    popup.className = "map__popup";
    const title = doc.createElement("strong");
    title.textContent = location.label;
    const address = doc.createElement("span");
    address.textContent = location.address;
    popup.append(title, address);
    marker.bindPopup(popup);

    canvas.hidden = false;
    if (fallback) fallback.hidden = true;
    map.invalidateSize();

    const resize = () => map.invalidateSize();
    win.addEventListener("resize", resize);
    doc.addEventListener("ms:modechange", resize);

    return { ok: true, map };
  } catch (error) {
    showFallback({ canvas, fallback, note });
    return { ok: false, reason: error?.message ?? "map-error" };
  }
}
