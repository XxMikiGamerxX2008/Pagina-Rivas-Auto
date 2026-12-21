#!/usr/bin/env node
/**
 * check-supabase.mjs — verificación de lectura pública sin Postgres simulado.
 *
 * Para que tu compañero pruebe la web contra Supabase real sin levantar
 * Podman ni el panel: lee apps/web/.env (o variables de entorno) y replica el
 * GET real de la página (`catalogEndpoint` en data/vehicles.js: PostgREST con
 * anon key, status=available y las mismas columnas, sin `price`).
 *
 * Uso:
 *   cd apps/web && npm run check:supabase
 */
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const envPath = join(root, ".env");

function loadDotEnv(path) {
  if (!existsSync(path)) return {};
  const out = {};
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    out[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  return out;
}

const fileEnv = loadDotEnv(envPath);
const url = (process.env.VITE_SUPABASE_URL ?? fileEnv.VITE_SUPABASE_URL ?? "").trim();
const anonKey = (process.env.VITE_SUPABASE_ANON_KEY ?? fileEnv.VITE_SUPABASE_ANON_KEY ?? "").trim();

if (!url || !anonKey) {
  console.error("Falta VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY en apps/web/.env.");
  console.error("Copiá .env.example a .env y completá ambas. Sin ellas la web usa el respaldo local.");
  process.exit(2);
}

const endpoint = `${url.replace(/\/+$/, "")}/rest/v1/vehicles?select=id,brand,model,version,year,mileage,category,slug,image_url,photos&status=eq.available&order=created_at.desc,id.asc`;

const res = await fetch(endpoint, {
  headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}`, Accept: "application/json" },
});

if (!res.ok) {
  console.error(`Supabase respondió ${res.status}: ${await res.text()}`);
  process.exit(1);
}

const rows = await res.json();
if (!Array.isArray(rows)) {
  console.error("Respuesta inesperada: no es un array.");
  process.exit(1);
}

const withPhoto = rows.filter((r) => r.image_url || r.slug).length;
const withCategory = rows.filter((r) => r.category).length;
console.log(`OK: ${rows.length} publicados, ${withPhoto} con foto (slug o URL), ${withCategory} con categoría.`);
for (const row of rows.slice(0, 5)) {
  console.log(`- ${row.brand ?? "?"} ${row.model ?? ""} | ${row.category ?? "sin categoría"} | ${row.image_url ?? (row.slug ? `slug:${row.slug}` : "sin foto")}`);
}
