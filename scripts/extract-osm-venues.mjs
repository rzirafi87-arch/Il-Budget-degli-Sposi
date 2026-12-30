// Extracts from OpenStreetMap (ODbL) the places in a region that can host a reception:
// event venues, agriturismi, bagli, masserie, tenute, ville, castelli, resorts and upscale hotels.
// Name, type and comune only are used by the import; the rest stays in the raw file.
// Usage: node scripts/extract-osm-venues.mjs --out=tmp/venues --region=IT-82
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const NAMES = { "IT-82": "Sicilia", "IT-78": "Calabria", "IT-75": "Puglia", "IT-72": "Campania", "IT-77": "Basilicata", "IT-67": "Molise", "IT-88": "Sardegna", "IT-65": "Abruzzo", "IT-45": "Emilia-Romagna", "IT-36": "Friuli-Venezia Giulia", "IT-62": "Lazio", "IT-42": "Liguria", "IT-25": "Lombardia", "IT-57": "Marche", "IT-21": "Piemonte", "IT-52": "Toscana", "IT-32": "Trentino-Alto Adige", "IT-55": "Umbria", "IT-23": "Valle d'Aosta", "IT-34": "Veneto" };
const ENDPOINTS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];

const KEYWORDS = "ricevimenti|ricevimento|banchetti|baglio|masseria|tenuta|villa|castello|borgo|casale|resort|feudo|palazzo|dimora";

export function regionQuery(iso) {
  const selectors = [
    '["amenity"="events_venue"]["name"]',
    '["tourism"="hotel"]["name"]',
    '["tourism"="resort"]["name"]',
    '["leisure"="resort"]["name"]',
    '["agritourism"="yes"]["name"]',
    '["tourism"~"guest_house|chalet|apartment"]["name"~"agriturismo|baglio|masseria|tenuta|villa|feudo|casale|borgo",i]',
    `["amenity"~"restaurant|events_venue"]["name"~"${KEYWORDS}",i]`,
    '["historic"="castle"]["name"]["tourism"]',
  ];
  const body = selectors.map((selector) => `nwr(area.a)${selector};`).join("");
  return `[out:json][timeout:900];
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

// The app's location types (src/app/[locale]/(routes)/location/page.tsx VENUE_TYPES).
export function venueType(tags) {
  const name = String(tags.name || "").toLowerCase();
  if (/ricevimenti|ricevimento|banchetti/.test(name) || tags.amenity === "events_venue") return "reception_hall";
  if (/\bbaglio\b/.test(name)) return "baglio";
  if (/\bmasseria\b/.test(name)) return "masseria";
  if (/\bcastello\b/.test(name) || tags.historic === "castle") return "castle";
  if (tags.agritourism === "yes" || /agriturismo/.test(name)) return "agriturismo";
  if (/\btenuta\b|\bfeudo\b/.test(name)) return "estate";
  if (/\bvilla\b/.test(name)) return "villa";
  if (tags.tourism === "resort" || tags.leisure === "resort" || /\bresort\b/.test(name)) return "resort";
  if (tags.tourism === "hotel") {
    const stars = Number(String(tags.stars || "").replace(/[^0-9]/g, ""));
    return stars >= 4 ? "hotel" : null; // small hotels are rarely reception venues
  }
  if (/\bborgo\b|\bcasale\b|\bpalazzo\b|\bdimora\b/.test(name) && tags.amenity === "restaurant") return "restaurant";
  return null;
}

export function toRecords(elements, regionName) {
  const provinces = new Map();
  for (const element of elements) {
    const tags = element.tags || {};
    if (element.type === "relation" && tags.admin_level === "6" && tags["ref:ISTAT"]) provinces.set(String(tags["ref:ISTAT"]).padStart(3, "0").slice(-3), tags.name);
  }
  const seen = new Set();
  const records = [];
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
    if (seen.has(id) || !comune || !tags.name) continue;
    const type = venueType(tags);
    if (!type) continue;
    seen.add(id);
    records.push({ name: String(tags.name).trim(), venue_type: type, subtype: tags.tourism || tags.amenity || tags.leisure || tags.historic || null,
      city: comune.name, province: comune.province, region: regionName, country_code: "IT",
      source: "openstreetmap", source_url: `https://www.openstreetmap.org/${id}`, external_id: id });
  }
  return records;
}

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
  const outDir = String(options.out || "tmp/venues");
  await fs.mkdir(outDir, { recursive: true });
  for (const iso of String(options.region || "IT-82").split(",")) {
    const records = toRecords(await fetchRegion(iso), NAMES[iso] || iso);
    const counts = {};
    for (const record of records) counts[record.venue_type] = (counts[record.venue_type] || 0) + 1;
    console.log(`VENUES ${iso} total=${records.length} ${JSON.stringify(counts)}`);
    await fs.writeFile(path.join(outDir, `venues-${iso}.json`), JSON.stringify({ license_note: "OpenStreetMap data © OpenStreetMap contributors, ODbL 1.0", records }));
    await new Promise((resolve) => setTimeout(resolve, 10_000));
  }
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
