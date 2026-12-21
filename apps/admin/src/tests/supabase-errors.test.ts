import { describe, expect, it } from "vitest";
import { describeSupabaseError } from "../lib/supabase";

describe("describeSupabaseError con duplicados", () => {
  it("nombra el VIN y el valor que chocó (PostgREST)", () => {
    expect(
      describeSupabaseError({
        code: "23505",
        message: 'duplicate key value violates unique constraint "vehicles_vin_key"',
        details: "Key (vin)=(8AJBA3CD5JR012847) already exists.",
      }),
    ).toBe("Ese VIN (8AJBA3CD5JR012847) ya existe en otra ficha. Cambialo o vacialo.");
  });

  it("nombra el slug de foto que chocó (PostgREST)", () => {
    expect(
      describeSupabaseError({
        code: "23505",
        message: "duplicate key value violates unique constraint",
        details: "Key (slug)=(toyota-hilux) already exists.",
      }),
    ).toBe("Ese slug de foto (toyota-hilux) ya existe en otra ficha. Cambialo o vacialo.");
  });

  it("entiende los nombres de restricción de la demo local", () => {
    expect(
      describeSupabaseError({
        code: "23505",
        message: 'duplicate key value violates unique constraint "vehicles_vin_key"',
      }),
    ).toBe("Ese VIN ya existe en otra ficha. Cambialo o vacialo.");
    expect(
      describeSupabaseError({
        code: "23505",
        message: 'duplicate key value violates unique constraint "vehicles_slug_unique"',
      }),
    ).toBe("Ese slug de foto ya existe en otra ficha. Cambialo o vacialo.");
  });

  it("mantiene el mensaje genérico cuando no hay detalle", () => {
    expect(describeSupabaseError({ code: "23505", message: "duplicate key value" })).toContain(
      "ya existe en otra ficha",
    );
  });
});
