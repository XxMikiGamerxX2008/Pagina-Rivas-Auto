/**
 * Vehicle detail page — specs, gallery and CTA back into the contact form.
 */

import { createBikeArt, formatPrice, imageSet } from "./catalog.js";
import { buildWhatsAppLink, vehicleMessage } from "./whatsapp.js";

/** Galería propia del vehículo: portada + fotos cargadas, sin duplicados. */
export function galleryFor(vehicle, _all) {
  if (!vehicle) return [];
  const own = [vehicle.poster ?? vehicle.image, ...(vehicle.photos ?? [])].filter(Boolean);
  return [...new Set(own)];
}

export function initVehiclePage({ doc = document, onBack = () => {} } = {}) {
  const container = doc.getElementById("vehicle-detail");
  if (!container) return { render: () => {} };

  const render = (vehicle, _all, { loading = false } = {}) => {
    container.textContent = "";
    if (!vehicle) {
      // Mientras llega el stock no se afirma que el vehículo no exista.
      if (loading) {
        const loadingMessage = doc.createElement("p");
        loadingMessage.className = "catalog__empty";
        loadingMessage.textContent = "Cargando ficha…";
        container.append(loadingMessage);
        return;
      }

      const missing = doc.createElement("p");
      missing.className = "catalog__empty";
      missing.textContent = "No encontramos ese vehículo en el catálogo.";
      const back = doc.createElement("button");
      back.type = "button";
      back.className = "btn btn--ghost";
      back.textContent = "Volver al catálogo";
      back.addEventListener("click", () => onBack());
      container.append(missing, back);
      return;
    }

    const head = doc.createElement("div");
    head.className = "detail__head";

    const back = doc.createElement("button");
    back.type = "button";
    back.className = "btn btn--quiet detail__back";
    back.textContent = "← Volver al catálogo";
    back.addEventListener("click", () => onBack());

    const eyebrow = doc.createElement("p");
    eyebrow.className = "section__eyebrow";
    eyebrow.textContent = [vehicle.category, vehicle.badge].filter(Boolean).join(" · ");

    const title = doc.createElement("h1");
    title.className = "detail__title";
    title.textContent = vehicle.name;

    const price = doc.createElement("p");
    price.className = "detail__price";
    price.textContent = vehicle.price
      ? `${formatPrice(vehicle.price)} · IVA incluido`
      : "Precio a consultar · Financiación personalizada";

    head.append(back);
    if (eyebrow.textContent) head.append(eyebrow);
    head.append(title, price);

    const gallery = doc.createElement("div");
    gallery.className = "detail__gallery";

    const images = galleryFor(vehicle);
    const mainSource = images[0] ?? null;
    let main = null;

    // El stock se carga antes que las fotos: sin imagen la ficha cae al arte
    // de las cards en lugar de dejar un src vacío.
    if (!mainSource) {
      gallery.append(createBikeArt(doc));
    } else {
      main = doc.createElement("img");
      main.className = "detail__main";
      main.src = mainSource;
      const mainSet = imageSet(main.src);
      if (mainSet) {
        main.srcset = mainSet;
        main.sizes = "(max-width: 900px) 92vw, 620px";
      }
      main.alt = `${vehicle.name} — imagen principal`;
      main.referrerPolicy = "no-referrer";
      main.width = 800;
      main.height = 533;
      const revealMain = () => {
        main.dataset.loaded = "";
      };
      main.addEventListener("load", revealMain);
      if (main.complete && main.naturalWidth) revealMain();
      gallery.append(main);
    }

    const thumbs = doc.createElement("div");
    thumbs.className = "detail__thumbs";

    if (images.length < 2) thumbs.hidden = true;

    images.forEach((source, index) => {
      const thumb = doc.createElement("button");
      thumb.type = "button";
      thumb.className = "detail__thumb";
      thumb.setAttribute("aria-label", `Ver imagen ${index + 1} de ${vehicle.name}`);
      thumb.setAttribute("aria-pressed", String(index === 0));

      const img = doc.createElement("img");
      img.src = source;
      const thumbSet = imageSet(source);
      if (thumbSet) {
        img.srcset = thumbSet;
        img.sizes = "160px";
      }
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      img.width = 160;
      img.height = 107;
      thumb.append(img);

      thumb.addEventListener("click", () => {
        if (main) main.src = source;
        for (const other of thumbs.querySelectorAll("button")) {
          other.setAttribute("aria-pressed", String(other === thumb));
        }
      });

      thumbs.append(thumb);
    });

    gallery.append(thumbs);

    const specs = doc.createElement("div");
    specs.className = "detail__specs";

    const specsTitle = doc.createElement("h2");
    specsTitle.className = "detail__subtitle";
    specsTitle.textContent = "Ficha técnica";

    const table = doc.createElement("table");
    table.className = "tech-table";
    const tbody = doc.createElement("tbody");
    for (const [label, value] of Object.entries(vehicle.specs ?? {})) {
      const row = doc.createElement("tr");
      const th = doc.createElement("th");
      th.scope = "row";
      th.textContent = label;
      const td = doc.createElement("td");
      td.textContent = value;
      row.append(th, td);
      tbody.append(row);
    }
    table.append(tbody);

    const cta = doc.createElement("a");
    cta.className = "btn btn--primary detail__cta";
    cta.href = buildWhatsAppLink(vehicleMessage(vehicle.name));
    cta.dataset.contactWhatsapp = "";
    cta.dataset.vehicle = vehicle.name;
    // La ficha fija el vehículo: el diálogo no permite elegir otro.
    cta.dataset.lockVehicle = "true";
    cta.target = "_blank";
    cta.rel = "noopener";
    cta.textContent = "CONSULTAR POR WHATSAPP";

    specs.append(specsTitle, table, cta);

    const layout = doc.createElement("div");
    layout.className = "detail__layout";
    layout.append(gallery, specs);

    container.append(head, layout);
  };

  return { render };
}
