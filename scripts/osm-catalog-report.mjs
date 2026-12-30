// Quality report for OSM datasets: counts, missing fields and a memory-only dry run of the import pipeline.
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { MemoryCatalogRepository, runCatalogIngestion, formatImportReport } from "./lib/common-catalog-pipeline.mjs";

const dir = process.argv[2] || "tmp/osm";
const count = (rows, key) => Object.entries(rows.reduce((acc, row) => { const value = typeof key === "function" ? key(row) : row[key]; acc[value ?? "∅"] = (acc[value ?? "∅"] || 0) + 1; return acc; }, {})).sort((a, b) => b[1] - a[1]);
for (const entity of ["church", "location", "supplier"]) {
  const payload = JSON.parse(await fs.readFile(path.join(dir, `${entity}-italy-osm.json`), "utf8"));
  const rows = payload.records;
  console.log(`\n== ${entity}: ${rows.length}`);
  console.log("by region", JSON.stringify(count(rows, "region")));
  console.log("by type", JSON.stringify(count(rows, entity === "church" ? "place_type" : entity === "location" ? "subtype" : "category")));
  if (entity === "church") console.log("by religion", JSON.stringify(count(rows, "religion")));
  const missing = (key) => rows.filter((row) => !row[key]).length;
  console.log(`missing: province=${missing("province")} address=${missing("address_line")} phone=${missing("phone")} website=${missing("website")} coords=${missing("latitude")}`);
  console.log("sample", JSON.stringify(rows.slice(0, 3)));
  const byRegion = new Map(); for (const row of rows) { if (!byRegion.has(row.region)) byRegion.set(row.region, []); byRegion.get(row.region).push(row); }
  for (const [region, regionRows] of byRegion) {
    const report = await runCatalogIngestion({ entityType: entity, source: { type: "openstreetmap", name: payload.dataset, url: null, metadata: {} }, records: regionRows, repository: new MemoryCatalogRepository(), dryRun: true });
    console.log(`dry-run ${entity} ${region}: ${formatImportReport(report)}`);
  }
}
