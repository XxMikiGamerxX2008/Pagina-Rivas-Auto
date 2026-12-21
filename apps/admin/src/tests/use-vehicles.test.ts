// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useVehicles, type MutationResult } from "../features/vehicles/useVehicles";

afterEach(cleanup);

/** Monta el hook y espera la primera carga del adaptador. */
async function mountLoaded() {
  const hook = renderHook(() => useVehicles());
  await waitFor(() => expect(hook.result.current.loading).toBe(false));
  return hook;
}

describe("carga inicial", () => {
  it("trae las sucursales y el stock", async () => {
    const { result } = await mountLoaded();
    expect(result.current.error).toBe(null);
    expect(result.current.branches.length).toBeGreaterThan(0);
    expect(result.current.vehicles.length).toBeGreaterThan(0);
    expect(result.current.lastSyncAt).toBeInstanceOf(Date);
  });

  it("valida cada fila con Zod antes de mostrarla", async () => {
    const { result } = await mountLoaded();
    for (const vehicle of result.current.vehicles) {
      expect(typeof vehicle.id).toBe("string");
      expect(vehicle.brand.length).toBeGreaterThan(0);
    }
  });
});

describe("autoguardado de una celda", () => {
  it("guarda un valor válido y lo deja en el estado", async () => {
    const { result } = await mountLoaded();
    const target = result.current.vehicles[0];

    let outcome: MutationResult | undefined;
    await act(async () => {
      outcome = await result.current.updateField(target.id, "price", 12345678, target.price);
    });

    expect(outcome?.ok).toBe(true);
    const updated = result.current.vehicles.find((vehicle) => vehicle.id === target.id);
    expect(updated?.price).toBe(12345678);
  });

  it("revierte el valor cuando la base rechaza el cambio", async () => {
    const { result } = await mountLoaded();
    const target = result.current.vehicles[0];
    const original = target.year;

    let outcome: MutationResult | undefined;
    await act(async () => {
      outcome = await result.current.updateField(target.id, "year", 1890, original);
    });

    expect(outcome?.ok).toBe(false);
    const after = result.current.vehicles.find((vehicle) => vehicle.id === target.id);
    expect(after?.year).toBe(original);
  });

  it("rechaza un color con números sin tocar la base", async () => {
    const { result } = await mountLoaded();
    const target = result.current.vehicles[0];
    const original = target.color;

    let outcome: MutationResult | undefined;
    await act(async () => {
      outcome = await result.current.updateField(target.id, "color", "Rojo 2", original);
    });

    expect(outcome?.ok).toBe(false);
    expect(outcome?.error).toContain("números");
    expect(result.current.vehicles.find((vehicle) => vehicle.id === target.id)?.color).toBe(original);
  });

  it("permite vaciar el precio y guardarlo como nulo", async () => {
    const { result } = await mountLoaded();
    const target = result.current.vehicles[0];

    let outcome: MutationResult | undefined;
    await act(async () => {
      outcome = await result.current.updateField(target.id, "price", "", target.price);
    });

    expect(outcome?.ok).toBe(true);
    expect(result.current.vehicles.find((vehicle) => vehicle.id === target.id)?.price).toBeNull();
  });
});

describe("alta y baja", () => {
  it("crea una ficha en la sucursal indicada", async () => {
    const { result } = await mountLoaded();
    const branchId = result.current.branches[0].id;
    const before = result.current.vehicles.length;

    let createdId: string | undefined;
    await act(async () => {
      const outcome = await result.current.createVehicle(branchId);
      createdId = outcome.id;
    });

    expect(createdId).toBeTruthy();
    expect(result.current.vehicles).toHaveLength(before + 1);
    const created = result.current.vehicles.find((vehicle) => vehicle.id === createdId);
    expect(created?.branch_id).toBe(branchId);
    expect(created?.status).toBe("available");
  });

  it("no crea nada sin sucursal", async () => {
    const { result } = await mountLoaded();
    const before = result.current.vehicles.length;

    let outcome: MutationResult | undefined;
    await act(async () => {
      outcome = await result.current.createVehicle("");
    });

    expect(outcome?.ok).toBe(false);
    expect(result.current.vehicles).toHaveLength(before);
  });

  it("elimina la ficha creada", async () => {
    const { result } = await mountLoaded();
    const branchId = result.current.branches[0].id;

    let createdId: string | undefined;
    await act(async () => {
      createdId = (await result.current.createVehicle(branchId)).id;
    });

    await act(async () => {
      const outcome = await result.current.removeVehicle(createdId as string);
      expect(outcome.ok).toBe(true);
    });

    expect(result.current.vehicles.some((vehicle) => vehicle.id === createdId)).toBe(false);
  });
});
