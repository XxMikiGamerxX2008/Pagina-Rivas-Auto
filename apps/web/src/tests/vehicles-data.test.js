import { describe, expect, it, vi } from "vitest";
import {
  buildSpecs,
  catalogEndpoint,
  fetchFallbackVehicles,
  fetchVehicles,
  formatMileage,
  mapVehicleRow,
} from "../js/data/vehicles.js";

const ROW = {
  id: "11111111-1111-4111-8111-111111111111",
  slug: "toyota-hilux",
  brand: "Toyota",
  model: "Hilux",
  version: "CD 4x4 SRV",
  category: "Pickup",
  year: 2023,
  mileage: 42900,
  price: "41900000.00",
  status: "available",
};

describe("formatMileage", () => {
  it("formats thousands the Argentine way", () => {
    expect(formatMileage(42900)).toBe("42.900 km");
  });

  it("reads zero as zero, not as a missing value", () => {
    expect(formatMileage(0)).toBe("0 km");
  });

  it("returns null when there is no usable number", () => {
    expect(formatMileage(undefined)).toBe(null);
    expect(formatMileage("sin dato")).toBe(null);
  });
});

describe("mapVehicleRow", () => {
  it("translates a database row into the catalog contract", () => {
    expect(mapVehicleRow(ROW)).toEqual({
      id: "toyota-hilux",
      name: "Toyota Hilux",
      brand: "Toyota",
      type: "auto",
      category: "Pickup",
      badge: null,
      price: 41900000,
      poster: "/img/ig/stock/toyota-hilux-1200.webp",
      image: "/img/ig/stock/toyota-hilux-1200.webp",
      year: "2023",
      km: "42.900 km",
      kmValue: 42900,
      photos: [],
      version: "CD 4x4 SRV",
      // Sin `created_at` en la fila, la fecha de ingreso queda null.
      createdAt: null,
      specs: {
        Marca: "Toyota",
        Modelo: "Hilux",
        Versión: "CD 4x4 SRV",
        Año: "2023",
        Kilómetros: "42.900 km",
        Financiación: "Personalizada, hasta 24 cuotas",
        Garantía: "Consultar por unidad",
      },
    });
  });

  it("keeps the entry date for the new arrivals carousel, never inventing one", () => {
    // `created_at` viaja como dato (S13: "últimos 5 en ingresar"), pero no se
    // muestra: la web sigue sin exponer fechas en el copy.
    expect(mapVehicleRow({ ...ROW, created_at: "2026-12-01T12:00:00.000Z" }).createdAt).toBe(
      "2026-12-01T12:00:00.000Z",
    );
    // El respaldo local no trae fecha: queda null, no una fecha inventada.
    expect(mapVehicleRow(ROW).createdAt).toBe(null);
  });

  it("keeps the uuid as id when there is no slug yet", () => {
    const vehicle = mapVehicleRow({ ...ROW, slug: null });
    expect(vehicle.id).toBe(ROW.id);
    expect(vehicle.image).toBe(null);
    expect(vehicle.poster).toBe(null);
  });

  it("marks a zero-kilometre unit with the 0 km badge", () => {
    expect(mapVehicleRow({ ...ROW, mileage: 0 }).badge).toBe("0 km");
  });

  it("keeps an absent price as null instead of zero", () => {
    expect(mapVehicleRow({ ...ROW, price: null }).price).toBe(null);
  });

  it("survives a missing category and an unknown price string", () => {
    const vehicle = mapVehicleRow({ ...ROW, category: null, price: "a convenir" });
    expect(vehicle.category).toBe(null);
    expect(vehicle.price).toBe(null);
  });
});

describe("buildSpecs", () => {
  it("omits rows it cannot fill", () => {
    const specs = buildSpecs({ brand: "Fiat", model: "Cronos" });
    expect(specs.Marca).toBe("Fiat");
    expect(specs.Modelo).toBe("Cronos");
    expect("Versión" in specs).toBe(false);
    expect("Año" in specs).toBe(false);
    expect("Kilómetros" in specs).toBe(false);
  });
});

describe("mapVehicleRow con foto del panel", () => {
  it("prefiere image_url https sobre el slug local", () => {
    const vehicle = mapVehicleRow({
      ...ROW,
      image_url: "https://ejemplo.com/foto.jpg",
    });
    expect(vehicle.image).toBe("https://ejemplo.com/foto.jpg");
    expect(vehicle.poster).toBe("https://ejemplo.com/foto.jpg");
    expect(vehicle.id).toBe("toyota-hilux");
  });

  it("ignora una image_url no https y usa el slug", () => {
    const vehicle = mapVehicleRow({ ...ROW, image_url: "http://no-seguro/foto.jpg" });
    expect(vehicle.image).toBe("/img/ig/stock/toyota-hilux-1200.webp");
  });

  it("usa la URL aunque no haya slug", () => {
    const vehicle = mapVehicleRow({
      ...ROW,
      slug: null,
      image_url: "https://cdn.ejemplo.com/auto.webp",
    });
    expect(vehicle.image).toBe("https://cdn.ejemplo.com/auto.webp");
  });
});

describe("catalogEndpoint", () => {
  it("asks PostgREST for published stock without the private price", () => {
    // Ni `status` ni `price` se piden: la RLS decide qué filas y columnas ve
    // `anon` (migración 010); el visitante no debe ver el estado del vehículo.
    // `created_at` sí: es la fecha de ingreso que ordena "Nuevos ingresos" (S13).
    expect(catalogEndpoint("https://demo.supabase.co/")).toBe(
      "https://demo.supabase.co/rest/v1/vehicles?select=id,brand,model,version,year,mileage,category,slug,image_url,photos,created_at&order=created_at.desc,id.asc",
    );
  });
});

describe("galería de fotos", () => {
  it("mapea el array de fotos y lo deja vacío si falta", () => {
    const withPhotos = mapVehicleRow({
      ...ROW,
      photos: ["https://ejemplo.com/a.jpg", "https://ejemplo.com/b.jpg"],
    });
    expect(withPhotos.photos).toEqual([
      "https://ejemplo.com/a.jpg",
      "https://ejemplo.com/b.jpg",
    ]);
    expect(mapVehicleRow(ROW).photos).toEqual([]);
  });

  it("usa la primera foto como portada cuando no hay image_url", () => {
    const vehicle = mapVehicleRow({
      ...ROW,
      slug: null,
      image_url: null,
      photos: ["https://ejemplo.com/portada.jpg"],
    });
    expect(vehicle.image).toBe("https://ejemplo.com/portada.jpg");
  });
});

describe("fetchVehicles", () => {
  const okResponse = (rows) => ({ ok: true, json: async () => rows });

  it("returns null without credentials and never calls fetch", async () => {
    const fetchImpl = vi.fn();
    expect(await fetchVehicles({ fetchImpl })).toBe(null);
    expect(await fetchVehicles({ url: "https://x.supabase.co", fetchImpl })).toBe(null);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("sends the anon key as apikey and bearer token", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(okResponse([ROW]));
    await fetchVehicles({ url: "https://x.supabase.co", anonKey: "anon-123", fetchImpl });

    const [url, options] = fetchImpl.mock.calls[0];
    expect(url).toContain("/rest/v1/vehicles");
    expect(options.headers.apikey).toBe("anon-123");
    expect(options.headers.Authorization).toBe("Bearer anon-123");
  });

  it("maps every row it receives", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(okResponse([ROW, { ...ROW, slug: "fiat-cronos" }]));
    const vehicles = await fetchVehicles({ url: "https://x.supabase.co", anonKey: "k", fetchImpl });
    expect(vehicles).toHaveLength(2);
    expect(vehicles[0].id).toBe("toyota-hilux");
    expect(vehicles[1].id).toBe("fiat-cronos");
  });

  it("returns an empty list when the database has no published stock", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(okResponse([]));
    const vehicles = await fetchVehicles({ url: "https://x.supabase.co", anonKey: "k", fetchImpl });
    expect(vehicles).toEqual([]);
  });

  it("returns null when the request fails, so the static catalog stays", async () => {
    expect(
      await fetchVehicles({
        url: "https://x.supabase.co",
        anonKey: "k",
        fetchImpl: vi.fn().mockRejectedValue(new Error("offline")),
      }),
    ).toBe(null);

    expect(
      await fetchVehicles({
        url: "https://x.supabase.co",
        anonKey: "k",
        fetchImpl: vi.fn().mockResolvedValue({ ok: false, json: async () => [] }),
      }),
    ).toBe(null);

    expect(
      await fetchVehicles({
        url: "https://x.supabase.co",
        anonKey: "k",
        fetchImpl: vi.fn().mockResolvedValue(okResponse({ message: "not an array" })),
      }),
    ).toBe(null);
  });
});

describe("fetchFallbackVehicles", () => {
  const okResponse = (rows) => ({ ok: true, json: async () => rows });

  it("lee el respaldo local y lo mapea al catálogo", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(okResponse([ROW]));
    const vehicles = await fetchFallbackVehicles({ fetchImpl });

    expect(fetchImpl.mock.calls[0][0]).toBe("/data/vehicles-fallback.json");
    expect(vehicles).toHaveLength(1);
    expect(vehicles[0].id).toBe("toyota-hilux");
    expect(vehicles[0].image).toBe("/img/ig/stock/toyota-hilux-1200.webp");
  });

  it("devuelve null si el respaldo no está o no es un array", async () => {
    expect(
      await fetchFallbackVehicles({
        fetchImpl: vi.fn().mockResolvedValue({ ok: false, json: async () => [] }),
      }),
    ).toBe(null);

    expect(
      await fetchFallbackVehicles({
        fetchImpl: vi.fn().mockResolvedValue(okResponse({ message: "not an array" })),
      }),
    ).toBe(null);

    expect(
      await fetchFallbackVehicles({
        fetchImpl: vi.fn().mockRejectedValue(new Error("offline")),
      }),
    ).toBe(null);
  });
});
