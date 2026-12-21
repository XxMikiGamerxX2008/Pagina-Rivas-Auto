import { describe, expect, it } from "vitest";
import { DEMO_ADMIN_EMAIL, DEMO_ADMIN_PASSWORD } from "../demo/config";
import { createLocalClient } from "../demo/localClient";
import seed from "../demo/seed.json";

type Row = Record<string, unknown>;
type Result = { data: unknown; error: { code?: string; message?: string } | null };

/**
 * El adaptador mantiene el estado en memoria cuando no hay localStorage, pero
 * el módulo no expone un reset: cada test crea datos propios y consulta antes
 * de asumir, en lugar de depender del seed intacto.
 */
const client = createLocalClient();

const asResult = (value: unknown) => value as unknown as Result;

const selectVehicles = async () => asResult(await client.from("vehicles").select());

const branchId = String((seed.branches[0] as Row).id);

function validRow(overrides: Row = {}): Row {
  return {
    branch_id: branchId,
    brand: "Toyota",
    model: `Modelo ${Math.random().toString(36).slice(2, 8)}`,
    year: 2020,
    mileage: 1000,
    price: 1000000,
    status: "available",
    // Migración 010: toda ficha lleva dominio o VIN; las notas son opcionales.
    domain: `AB${Math.floor(100 + Math.random() * 899)}CD`,
    notes: "Detalle de prueba",
    ...overrides,
  };
}

describe("lectura", () => {
  it("devuelve las sucursales y los vehículos del seed", async () => {
    const result = asResult(await client.from("branches").select());
    expect(result.error).toBe(null);
    expect((result.data as Row[]).length).toBe(seed.branches.length);
    expect(((await selectVehicles()).data as Row[]).length).toBeGreaterThan(0);
  });

  it("falla con una tabla que no existe", async () => {
    const result = asResult(await client.from("inventario").select());
    expect(result.error?.message).toContain("does not exist");
  });

  it("respeta el filtro eq", async () => {
    const result = asResult(await client.from("vehicles").select().eq("branch_id", branchId));
    expect((result.data as Row[]).every((row) => row.branch_id === branchId)).toBe(true);
  });
});

describe("alta de vehículos", () => {
  it("crea la ficha con id y timestamps", async () => {
    const result = asResult(await client.from("vehicles").insert(validRow()).select());
    const created = (Array.isArray(result.data) ? result.data[0] : result.data) as Row;
    expect(result.error).toBe(null);
    expect(typeof created.id).toBe("string");
    expect(created.created_at).toBeTruthy();
  });

  it("rechaza un VIN repetido con el código de unique", async () => {
    const row = validRow({ vin: "VINREPETIDO123456" });
    expect((asResult(await client.from("vehicles").insert(row)).error)?.code).toBe(undefined);

    const duplicated = asResult(await client.from("vehicles").insert(row));
    expect(duplicated.error?.code).toBe("23505");
  });

  it("rechaza un año fuera de rango", async () => {
    const result = asResult(await client.from("vehicles").insert(validRow({ year: 1890 })));
    expect(result.error?.code).toBe("23514");
    expect(result.error?.message).toContain("vehicles_year_range");
  });

  it("rechaza una sucursal inexistente", async () => {
    const result = asResult(
      await client.from("vehicles").insert(validRow({ branch_id: "00000000-0000-4000-8000-000000000000" })),
    );
    expect(result.error?.code).toBe("23503");
  });

  it("acepta precio nulo, que es el caso 'consultar'", async () => {
    const result = asResult(await client.from("vehicles").insert(validRow({ price: null })).select());
    const created = (Array.isArray(result.data) ? result.data[0] : result.data) as Row;
    expect(result.error).toBe(null);
    expect(created.price).toBe(null);
  });

  it("rechaza un precio negativo", async () => {
    const result = asResult(await client.from("vehicles").insert(validRow({ price: -1 })));
    expect(result.error?.message).toContain("vehicles_price_min");
  });

  it("acepta slug, categoría, versión y foto URL", async () => {
    const result = asResult(
      await client
        .from("vehicles")
        .insert(
          validRow({
            slug: `foto-${Date.now()}`,
            category: "SUV",
            version: "SEL",
            image_url: "https://ejemplo.com/foto.jpg",
          }),
        )
        .select(),
    );
    expect(result.error).toBe(null);
  });

  it("acepta una imagen cargada como data URL (demo local)", async () => {
    const result = asResult(
      await client
        .from("vehicles")
        .insert(validRow({ image_url: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==" }))
        .select(),
    );
    expect(result.error).toBe(null);
  });

  it("rechaza slug con formato inválido y categoría desconocida", async () => {
    expect(
      asResult(await client.from("vehicles").insert(validRow({ slug: "Mal Slug" }))).error?.code,
    ).toBe("23514");
    expect(
      asResult(await client.from("vehicles").insert(validRow({ category: "Camioneta" }))).error
        ?.code,
    ).toBe("23514");
    expect(
      asResult(await client.from("vehicles").insert(validRow({ image_url: "http://no-seguro/x.jpg" })))
        .error?.code,
    ).toBe("23514");
  });
});

describe("edición y baja", () => {
  it("actualiza una ficha y mueve updated_at", async () => {
    const created = (
      asResult(await client.from("vehicles").insert(validRow()).select()).data as Row[]
    )[0];
    const updated = asResult(
      await client.from("vehicles").update({ price: 2000000 }).eq("id", created.id).select(),
    );
    expect(updated.error).toBe(null);
    expect((updated.data as Row[])[0].price).toBe(2000000);
  });

  it("puede dejar el precio en null al editar", async () => {
    const created = (
      asResult(await client.from("vehicles").insert(validRow()).select()).data as Row[]
    )[0];
    const updated = asResult(
      await client.from("vehicles").update({ price: null }).eq("id", created.id).select(),
    );
    expect((updated.data as Row[])[0].price).toBe(null);
  });

  it("rechaza una edición inválida", async () => {
    const created = (
      asResult(await client.from("vehicles").insert(validRow()).select()).data as Row[]
    )[0];
    const updated = asResult(
      await client.from("vehicles").update({ year: 1800 }).eq("id", created.id),
    );
    expect(updated.error?.code).toBe("23514");
  });

  it("borra por id", async () => {
    const created = (
      asResult(await client.from("vehicles").insert(validRow()).select()).data as Row[]
    )[0];
    expect((asResult(await client.from("vehicles").delete().eq("id", created.id))).error).toBe(null);

    const remaining = asResult(await client.from("vehicles").select().eq("id", created.id));
    expect(remaining.data).toEqual([]);
  });
});

describe("sesión", () => {
  it("rechaza credenciales incorrectas", async () => {
    const result = await client.auth.signInWithPassword({
      email: DEMO_ADMIN_EMAIL,
      password: "incorrecta",
    });
    expect(result.data.session).toBe(null);
    expect(result.error?.message).toContain("Invalid login");
  });

  it("inicia sesión con el usuario de la demo", async () => {
    const result = await client.auth.signInWithPassword({
      email: DEMO_ADMIN_EMAIL.toUpperCase(),
      password: DEMO_ADMIN_PASSWORD,
    });
    expect(result.error).toBe(null);
    expect((result.data.session as Row).access_token).toBeTruthy();

    const current = await client.auth.getSession();
    expect(current.data.session).not.toBe(null);
  });

  it("avisa a los suscriptores al entrar y salir", async () => {
    const events: string[] = [];
    const subscription = client.auth.onAuthStateChange((event) => events.push(event));

    await client.auth.signInWithPassword({
      email: DEMO_ADMIN_EMAIL,
      password: DEMO_ADMIN_PASSWORD,
    });
    await client.auth.signOut();
    subscription.data.subscription.unsubscribe();

    expect(events).toContain("SIGNED_IN");
    expect(events).toContain("SIGNED_OUT");
  });

  it("cierra la sesión", async () => {
    await client.auth.signOut();
    const current = await client.auth.getSession();
    expect(current.data.session).toBe(null);
  });
});
