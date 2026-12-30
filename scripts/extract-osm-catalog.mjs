// Extracts free OpenStreetMap data (ODbL) for the Italian catalog, one region at a time.
// Output: pipeline datasets for scripts/import-catalog.mjs (church, location, supplier).
// Usage: node scripts/extract-osm-catalog.mjs --out=tmp/osm [--regions=IT-67,IT-77]
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";

export const REGIONS = [
  ["IT-65", "Abruzzo"], ["IT-77", "Basilicata"], ["IT-78", "Calabria"], ["IT-72", "Campania"],
  ["IT-45", "Emilia-Romagna"], ["IT-36", "Friuli-Venezia Giulia"], ["IT-62", "Lazio"], ["IT-42", "Liguria"],
  ["IT-25", "Lombardia"], ["IT-57", "Marche"], ["IT-67", "Molise"], ["IT-21", "Piemonte"],
  ["IT-75", "Puglia"], ["IT-88", "Sardegna"], ["IT-82", "Sicilia"], ["IT-52", "Toscana"],
  ["IT-32", "Trentino-Alto Adige"], ["IT-55", "Umbria"], ["IT-23", "Valle d'Aosta"], ["IT-34", "Veneto"],
];

const ENDPOINT = process.env.OVERPASS_URL || "https://overpass-api.de/api/interpreter";

// Selectors kept narrow on purpose: only places that matter for organising an event.
const SELECTORS = [
  '["amenity"="place_of_worship"]["name"]',
  '["amenity"="townhall"]["name"]',
  '["amenity"="events_venue"]["name"]',
  '["amenity"="conference_centre"]["name"]',
  '["amenity"="community_centre"]["name"]',
  '["shop"="wedding"]["name"]',
  '["craft"="caterer"]["name"]',
  '["shop"="florist"]["name"]',
  '["craft"="photographer"]["name"]',
  '["shop"="photo"]["name"]',
  '["shop"="pastry"]["name"]',
  '["shop"="confectionery"]["name"]',
  '["craft"="confectionery"]["name"]',
  '["shop"="party"]["name"]',
];

export function regionQuery(iso) {
  const body = SELECTORS.map((selector) => `nwr(area.a)${selector};`).join("");
  return `[out:json][timeout:1500][maxsize:2000000000];
area["ISO3166-2"="${iso}"]["boundary"="administrative"]->.r;
rel(area.r)["boundary"="administrative"]["admin_level"="6"];
out tags;
rel(area.r)["boundary"="administrative"]["admin_level"="8"]->.comuni;
foreach.comuni->.c(
  .c out tags;
  .c map_to_area->.a;
  (${body});
  out center tags;
);`;
}

const RELIGIONS = { christian: "christian", jewish: "jewish", muslim: "muslim", buddhist: "buddhist", hindu: "hindu", sikh: "sikh", bahai: "bahai", taoist: "taoist", shinto: "shinto" };

function churchPlaceType(tags) {
  if (tags.amenity === "townhall") return "town_hall";
  const building = String(tags.building || "").toLowerCase();
  const religion = String(tags.religion || "").toLowerCase();
  if (religion === "jewish") return "synagogue";
  if (religion === "muslim") return "mosque";
  if (["buddhist", "hindu", "sikh", "taoist", "shinto"].includes(religion)) return "temple";
  if (["cathedral", "basilica", "chapel"].includes(building)) return building;
  if (/^cattedrale|^duomo|^concattedrale/iu.test(tags.name || "")) return "cathedral";
  if (/^basilica/iu.test(tags.name || "")) return "basilica";
  if (/^santuario/iu.test(tags.name || "")) return "sanctuary";
  if (/^cappella|^oratorio/iu.test(tags.name || "") || building === "chapel") return "chapel";
  if (religion === "christian" || building === "church") return "church";
  return "place_of_worship";
}

function supplierCategory(tags) {
  if (tags.shop === "wedding") return ["atelier", "wedding_shop"];
  if (tags.craft === "caterer") return ["catering", null];
  if (tags.shop === "florist") return ["florist", null];
  if (tags.craft === "photographer" || tags.shop === "photo") return ["photographer", tags.shop === "photo" ? "photo_shop" : null];
  if (["pastry", "confectionery"].includes(tags.shop) || tags.craft === "confectionery") return ["pastry", tags.shop || tags.craft];
  if (tags.shop === "party") return ["decor", "party_shop"];
  return null;
}

function locationType(tags) {
  if (tags.amenity === "events_venue") return ["reception_hall", "events_venue"];
  if (tags.amenity === "conference_centre") return ["other", "conference_centre"];
  if (tags.amenity === "community_centre") return ["other", "community_centre"];
  return null;
}

const pick = (tags, ...keys) => { for (const key of keys) if (tags[key]) return String(tags[key]).split(";")[0].trim(); return null; };

function address(tags) {
  const street = pick(tags, "addr:street", "addr:place");
  if (!street) return null;
  const number = pick(tags, "addr:housenumber");
  return number ? `${street}, ${number}` : street;
}

export function toRecords(elements, regionName, extractedAt) {
  const provinces = new Map();
  for (const element of elements) {
    const tags = element.tags || {};
    if (element.type === "relation" && tags.admin_level === "6" && tags["ref:ISTAT"]) provinces.set(String(tags["ref:ISTAT"]).padStart(3, "0").slice(-3), tags.name);
  }
  const seen = new Set();
  const out = { church: [], location: [], supplier: [] };
  let comune = null;
  for (const element of elements) {
    const tags = element.tags || {};
    if (element.type === "relation" && tags.admin_level === "6") continue;
    if (element.type === "relation" && tags.admin_level === "8" && tags.boundary === "administrative") {
      const istat = String(tags["ref:ISTAT"] || "");
      comune = { name: tags.name, province: istat.length >= 3 ? provinces.get(istat.padStart(6, "0").slice(0, 3)) || null : null };
      continue;
    }
    const id = `${element.type}/${element.id}`;
    if (seen.has(id) || !comune) continue;
    seen.add(id);
    const lat = element.lat ?? element.center?.lat ?? null;
    const lon = element.lon ?? element.center?.lon ?? null;
    const base = {
      name: tags.name,
      address_line: address(tags),
      postal_code: pick(tags, "addr:postcode"),
      city: comune.name,
      province: comune.province,
      region: regionName,
      country_code: "IT",
      latitude: lat,
      longitude: lon,
      phone: pick(tags, "phone", "contact:phone", "contact:mobile"),
      email: pick(tags, "email", "contact:email"),
      website: pick(tags, "website", "contact:website", "url"),
      source: "openstreetmap",
      source_url: `https://www.openstreetmap.org/${id}`,
      external_id: id,
      last_verified_at: extractedAt,
    };
    if (tags.amenity === "place_of_worship" || tags.amenity === "townhall") {
      const religion = RELIGIONS[String(tags.religion || "").toLowerCase()] || null;
      out.church.push({ ...base, place_type: churchPlaceType(tags), religion: tags.amenity === "townhall" ? null : religion, denomination: tags.denomination || null, subtype: tags.amenity === "townhall" ? (tags["townhall:type"] || "townhall") : (tags.building || null) });
      continue;
    }
    const venue = locationType(tags);
    if (venue) { out.location.push({ ...base, venue_type: venue[0], subtype: venue[1], capacity_max: Number.isInteger(Number(tags.capacity)) && Number(tags.capacity) > 0 ? Number(tags.capacity) : null }); continue; }
    const supplier = supplierCategory(tags);
    if (supplier) out.supplier.push({ ...base, category: supplier[0], subcategory: supplier[1] });
  }
  return out;
}

const ENDPOINTS = [ENDPOINT, "https://overpass.private.coffee/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];

async function fetchRegion(iso) {
  for (let attempt = 1; attempt <= 6; attempt += 1) {
    const endpoint = ENDPOINTS[(attempt - 1) % ENDPOINTS.length];
    try {
      const response = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "catalog-extract/1.0 (github actions)" }, body: new URLSearchParams({ data: regionQuery(iso) }) });
      if (response.ok) { const json = await response.json(); if (json.remark && /runtime error|timed out|out of memory/i.test(json.remark)) throw new Error(json.remark); return json.elements; }
      console.error(`${iso}: HTTP ${response.status} from ${endpoint}, attempt ${attempt}`);
    } catch (error) { console.error(`${iso}: ${error.message} from ${endpoint}, attempt ${attempt}`); }
    await new Promise((resolve) => setTimeout(resolve, 30_000 * attempt));
  }
  throw new Error(`${iso}: Overpass failed`);
}

async function main() {
  const options = Object.fromEntries(process.argv.slice(2).map((value) => { const [key, ...rest] = value.replace(/^--/, "").split("="); return [key, rest.join("=") || true]; }));
  const outDir = String(options.out || "tmp/osm");
  const wanted = options.regions ? new Set(String(options.regions).split(",")) : null;
  const extractedAt = new Date().toISOString();
  await fs.mkdir(outDir, { recursive: true });
  const all = { church: [], location: [], supplier: [] };
  for (const [iso, name] of REGIONS) {
    if (wanted && !wanted.has(iso)) continue;
    const started = Date.now();
    const elements = await fetchRegion(iso);
    const records = toRecords(elements, name, extractedAt);
    for (const key of Object.keys(all)) all[key].push(...records[key]);
    await new Promise((resolve) => setTimeout(resolve, 10_000));
    console.log(`REGION ${iso} ${name}: church=${records.church.length} location=${records.location.length} supplier=${records.supplier.length} seconds=${Math.round((Date.now() - started) / 1000)}`);
  }
  const license = { source_type: "openstreetmap", license_note: "OpenStreetMap data © OpenStreetMap contributors, available under ODbL 1.0. Source element URLs and IDs are retained per record.", license_url: "https://www.openstreetmap.org/copyright" };
  for (const [entity, records] of Object.entries(all)) {
    await fs.writeFile(path.join(outDir, `${entity}-italy-osm.json`), JSON.stringify({ dataset: `openstreetmap-italy-${entity}-${extractedAt.slice(0, 10)}`, ...license, records }));
    console.log(`TOTAL ${entity}=${records.length}`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
