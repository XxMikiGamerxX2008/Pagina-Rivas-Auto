/**
 * Downloads a clean exterior photo per catalog car from Wikimedia Commons.
 * Tries "<model> white background" first, then falls back to the best-ranked
 * landscape exterior shot. No text overlays, no dealership posters.
 *
 * Usage: node scripts/fetch-stock-cars.mjs [--force]
 */

import { mkdir, writeFile, access } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "assets-src", "ig", "stock");
const UA = "EskinaDemo/1.0 (demo; contact: demo@example.com)";
const ALLOWED = /^(cc0|public domain|cc by|cc-by)/i;
const BLOCKED = /interior|dashboard|tablero|engine|motor\b|police|polic|patrullero|fire|bomberos|wreck|crash/i;

const CARS = [
  { slug: "volkswagen-amarok", query: "Volkswagen Amarok 2023" },
  { slug: "ford-territory", query: "Ford Territory 2024" },
  { slug: "fiat-strada", query: "Fiat Strada 2021" },
  { slug: "nissan-frontier", query: "Nissan Frontier 2023" },
  { slug: "toyota-etios", query: "Toyota Etios sedan" },
  { slug: "ford-ecosport", query: "Ford Ecosport 2013" },
  { slug: "chevrolet-spin", query: "Chevrolet Spin 2014" },
  { slug: "citroen-c4", query: "Citroen C4 2013" },
  { slug: "ford-focus", query: "Ford Focus III hatch 2012" },
];

const force = process.argv.includes("--force");

function strip(value) {
  return String(value ?? "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}

async function exists(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

async function search(query) {
  const url = new URL("https://commons.wikimedia.org/w/api.php");
  url.search = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: `${query} filetype:bitmap`,
    gsrnamespace: "6",
    gsrlimit: "12",
    prop: "imageinfo",
    iiprop: "url|extmetadata|mime|size",
    iiurlwidth: "1400",
    format: "json",
  }).toString();

  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`api ${res.status}`);
  const data = await res.json();
  const pages = Object.values(data?.query?.pages ?? {}).sort((a, b) => (a.index ?? 99) - (b.index ?? 99));

  const valid = [];
  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info || !/^image\/(jpeg|png)$/.test(info.mime ?? "")) continue;
    if ((info.width ?? 0) < 900) continue;
    if (info.width / (info.height || 1) < 1.15) continue;
    if (BLOCKED.test(page.title)) continue;
    const license = strip(info.extmetadata?.LicenseShortName?.value);
    if (!ALLOWED.test(license)) continue;
    // Prefer three-quarter front views; rear shots only as a fallback.
    let score = 0;
    if (/front/i.test(page.title)) score += 3;
    if (/rear|back/i.test(page.title)) score -= 3;
    if (/\b(19|20)\d{2}\b/.test(page.title)) score += 0.5;
    valid.push({ title: page.title, info, license, score, index: page.index ?? 99 });
  }

  return valid;
}

async function pick(car) {
  const withWhite = await search(`${car.query} white background`);
  const white = withWhite.find((item) => /white background/i.test(item.title));
  if (white) return { ...white, match: "white-background" };

  const plain = await search(car.query);
  if (plain.length === 0) return null;
  plain.sort((a, b) => b.score - a.score || a.index - b.index);
  return { ...plain[0], match: "exterior" };
}

await mkdir(OUT, { recursive: true });
const credits = [];

for (const car of CARS) {
  const file = path.join(OUT, `${car.slug}.jpg`);
  if (!force && (await exists(file))) {
    console.log("skip  ", car.slug);
    continue;
  }

  try {
    const found = await pick(car);
    if (!found) {
      console.warn("miss  ", car.slug);
      continue;
    }

    const binary = await fetch(found.info.thumburl ?? found.info.url, { headers: { "User-Agent": UA } });
    if (!binary.ok) throw new Error(`download ${binary.status}`);
    const buffer = Buffer.from(await binary.arrayBuffer());
    if (buffer.length < 20_000) throw new Error(`too small ${buffer.length}`);

    await writeFile(file, buffer);
    credits.push({
      slug: car.slug,
      title: found.title,
      license: found.license,
      match: found.match,
      artist: strip(found.info.extmetadata?.Artist?.value) || "Wikimedia Commons",
      source: found.info.descriptionurl ?? "",
    });
    console.log("ok    ", car.slug, `(${Math.round(buffer.length / 1024)} KB · ${found.license} · ${found.match})`);
  } catch (error) {
    console.error("fail  ", car.slug, error.message);
  }
}

if (credits.length) await writeFile(path.join(OUT, "credits.json"), `${JSON.stringify(credits, null, 2)}\n`);
console.log(`\n${credits.length} descargas nuevas`);
