// @vitest-environment jsdom
/**
 * El control de publicación decide si el vehículo se ve en la web pública.
 * Su etiqueta visible es "Visibilidad": "Estado" quedó como nombre viejo y no
 * debe reaparecer, porque el dueño lo leía como el estado del vehículo.
 *
 * La condición (available/reserved/…) conserva su etiqueta "Condición" y sus
 * valores en español: acá solo cambió el eje de publicación.
 */
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { VehicleForm } from "../features/vehicles/VehicleForm";
import type { Branch } from "../schemas/branch";

afterEach(cleanup);

const branches = [
  { id: "00000000-0000-4000-8000-00000000b001", name: "Eskina Gualeguaychú" },
] as unknown as Branch[];

const renderForm = () =>
  render(
    <VehicleForm
      open={false}
      branches={branches}
      vehicles={[]}
      defaultBranchId={branches[0].id}
      onClose={() => {}}
      onCreate={async () => ({ ok: true })}
    />,
  );

const labelFor = (id: string) =>
  document.querySelector(`label[for="${id}"]`)?.textContent?.trim();

describe("etiqueta del control de publicación (Visibilidad)", () => {
  it("el alta rotula el control como Visibilidad", () => {
    renderForm();
    expect(labelFor("vehicle-form-published")).toBe("Visibilidad");
  });

  it("no queda ninguna etiqueta Estado en el alta", () => {
    renderForm();
    const labels = [...document.querySelectorAll("label")].map((label) =>
      label.textContent?.trim(),
    );
    expect(labels).not.toContain("Estado");
  });

  it("la condición del vehículo sigue rotulada Condición (PRESERVE)", () => {
    renderForm();
    expect(labelFor("vehicle-form-status")).toBe("Condición");
  });
});
