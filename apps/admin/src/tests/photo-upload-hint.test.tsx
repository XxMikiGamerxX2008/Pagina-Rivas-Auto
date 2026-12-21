// @vitest-environment jsdom
/**
 * S11 — Al subir fotos, el panel aclara las proporciones de cámara recomendadas:
 * foto apaisada (horizontal) en 4:3 o 16:9, vehículo centrado y completo dentro
 * del cuadro, y el pipeline la convierte a WebP de máx. 1600 px de ancho.
 *
 * El texto es el que ve el operador, así que se afirma literal: si alguien lo
 * reescribe (o lo borra) el test lo delata.
 */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PhotoCell } from "../features/vehicles/PhotoCell";
import { VehicleForm } from "../features/vehicles/VehicleForm";
import type { Branch } from "../schemas/branch";
import { parseVehicleRow, type Vehicle } from "../schemas/vehicle";

afterEach(cleanup);

const branches = [
  { id: "00000000-0000-4000-8000-00000000b001", name: "Eskina Gualeguaychú" },
] as unknown as Branch[];

const vehicle = parseVehicleRow({
  id: "00000000-0000-4000-8000-00000000v001",
  branch_id: branches[0].id,
  brand: "Toyota",
  model: "Hilux",
  year: 2020,
  mileage: 85000,
  price: 30000000,
  status: "available",
  category: "Pickup",
  domain: "AB123CD",
  listed_at: "2026-12-01",
  published: true,
  slug: "toyota-hilux",
  image_url: "https://example.test/hilux.webp",
  photos: [],
}) as Vehicle;

const upload = (props: Partial<Parameters<typeof PhotoCell>[0]> = {}) => (
  <PhotoCell value={null} data={vehicle} onSavePhoto={async () => ({ ok: true })} {...props} />
);

/** La guía de cámara completa, tal como se muestra al operador. */
const CAMERA_HINT =
  "Apaisada (horizontal, no vertical), en 4:3 o 16:9, con el vehículo centrado y completo dentro del cuadro.";

describe("hint de proporciones al subir fotos (S11)", () => {
  it("el formulario de alta explica la proporción recomendada y el WebP final", () => {
    render(
      <VehicleForm
        open={false}
        branches={branches}
        vehicles={[vehicle]}
        defaultBranchId={branches[0].id}
        onClose={() => {}}
        onCreate={async () => ({ ok: true })}
      />,
    );

    const photos = document.querySelector("#vehicle-form-photos");
    expect(photos).toBeTruthy();
    const hint = photos?.parentElement?.querySelector(".field__hint");
    const text = hint?.textContent ?? "";

    // La indicación anterior sigue estando (PRESERVE).
    expect(text).toContain(
      "La primera foto es la portada. Podés subir varias y quitarlas antes de guardar.",
    );
    // Y se suma la guía de cámara pedida.
    expect(text).toContain(CAMERA_HINT);
    expect(text).toContain("WebP");
    expect(text).toContain("1600 px");
  });

  it("la celda de foto de la grilla lleva la misma guía en el botón de subida", () => {
    render(upload());

    const button = screen.getByRole("button", { name: "Subir foto" });
    expect(button.getAttribute("title")).toContain(CAMERA_HINT);
  });

  it("la guía también está cuando la foto ya existe y el botón dice Cambiar", () => {
    render(upload({ value: "https://example.test/hilux.webp" }));

    const button = screen.getByRole("button", { name: "Cambiar" });
    expect(button.getAttribute("title")).toContain(CAMERA_HINT);
  });
});
