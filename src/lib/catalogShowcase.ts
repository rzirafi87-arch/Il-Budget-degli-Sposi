import { getServiceClient } from "@/lib/supabaseServer";

export const SHOWCASE_BUCKET = "catalog-showcase";
export type ShowcaseEntityType = "supplier" | "location" | "church";
export type ShowcaseTier = "base" | "premium" | "premium_plus";

/** Photos a listing may show in the carousel, by plan. A higher plan passes more often. */
export const SHOWCASE_PHOTO_LIMIT: Record<ShowcaseTier, number> = { base: 1, premium: 3, premium_plus: 5 };
export const MAX_SHOWCASE_SLIDES = 12;

/**
 * Catalog page -> which listings fill its carousel. Categories are matched case-insensitively and
 * include both the catalog codes and the older Italian labels still found in the data.
 */
export const SHOWCASE_PAGES: Record<string, { entityType: ShowcaseEntityType; categories: string[] | null }> = {
  location: { entityType: "location", categories: null },
  chiese: { entityType: "church", categories: null },
  fotografi: { entityType: "supplier", categories: ["photographer", "videomaker", "fotografi", "fotografo"] },
  fiorai: { entityType: "supplier", categories: ["florist", "fiorai", "fiorista", "decor"] },
  catering: { entityType: "supplier", categories: ["catering", "catering / banqueting", "bakery", "pastry"] },
  beauty: { entityType: "supplier", categories: ["makeup_artist", "hair_stylist", "make-up & beauty", "beauty"] },
  gioiellerie: { entityType: "supplier", categories: ["jewelry", "jeweller", "gioiellerie", "gioielleria"] },
  atelier: { entityType: "supplier", categories: ["atelier"] },
  "musica-cerimonia": { entityType: "supplier", categories: ["music", "musica", "musica cerimonia"] },
  "musica-ricevimento": { entityType: "supplier", categories: ["music", "dj", "entertainment", "musica", "musica ricevimento", "musica & intrattenimento"] },
  "wedding-planner": { entityType: "supplier", categories: ["wedding_planner", "wedding planner"] },
};

export type ShowcaseRow = {
  photo_id: string; object_path: string; caption: string | null; entity_type: ShowcaseEntityType; entity_id: string;
  name: string; city: string | null; province: string | null; region: string | null; website: string | null;
  tier_rank: number; zone_rank: number; photo_rank: number;
};

export type ShowcaseSlide = {
  id: string; src: string; name: string; city: string | null; caption: string | null; href: string | null; tier: number;
};

export function activeTier(row: { subscription_tier?: string | null; subscription_expires_at?: string | null }, now = Date.now()): ShowcaseTier | null {
  const tier = row.subscription_tier;
  if (tier !== "base" && tier !== "premium" && tier !== "premium_plus") return null;
  if (!row.subscription_expires_at || Date.parse(row.subscription_expires_at) <= now) return null;
  return tier;
}

/** Only http(s) links leave the page; anything else is dropped. */
export function safeExternalUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(value.trim()) ? value.trim() : `https://${value.trim()}`;
  try {
    const url = new URL(candidate);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch { return null; }
}

/**
 * Builds the carousel order. Listings closer to the event zone come first; inside the same zone the
 * order is a weighted shuffle (Premium Plus weighs 3, Premium 2, Base 1), so nobody is always first.
 * Then one photo per listing per round: a plan with more photos takes part in more rounds.
 */
export function buildShowcaseSlides(rows: ShowcaseRow[], publicUrl: (path: string) => string, random: () => number = Math.random, max = MAX_SHOWCASE_SLIDES): ShowcaseSlide[] {
  const listings = new Map<string, { zone: number; tier: number; key: number; photos: ShowcaseRow[] }>();
  for (const row of rows) {
    const current = listings.get(row.entity_id);
    if (current) { current.photos.push(row); continue; }
    const weight = Math.max(1, row.tier_rank);
    listings.set(row.entity_id, { zone: row.zone_rank, tier: row.tier_rank, key: Math.pow(Math.max(random(), 1e-9), 1 / weight), photos: [row] });
  }
  const ordered = [...listings.values()].sort((a, b) => b.zone - a.zone || b.key - a.key);
  ordered.forEach((listing) => listing.photos.sort((a, b) => a.photo_rank - b.photo_rank));
  const slides: ShowcaseSlide[] = [];
  for (let round = 0; slides.length < max; round += 1) {
    let added = false;
    for (const listing of ordered) {
      const photo = listing.photos[round];
      if (!photo) continue;
      added = true;
      slides.push({ id: photo.photo_id, src: publicUrl(photo.object_path), name: photo.name, city: photo.city, caption: photo.caption, href: safeExternalUrl(photo.website), tier: listing.tier });
      if (slides.length >= max) break;
    }
    if (!added) break;
  }
  return slides;
}

/** Removes every showcase photo of a person (rows and files). Used when an account is deleted. */
export async function cleanupShowcasePhotos(ownerId: string): Promise<boolean> {
  const db = getServiceClient();
  const rows = await db.from("catalog_showcase_photos").select("id, object_path").eq("owner_id", ownerId);
  if (rows.error) return rows.error.code === "PGRST205" || rows.error.code === "42P01";
  const paths = (rows.data ?? []).map((row: { object_path: string }) => row.object_path);
  if (paths.length) {
    const removed = await db.storage.from(SHOWCASE_BUCKET).remove(paths);
    if (removed.error) return false;
  }
  const deleted = await db.from("catalog_showcase_photos").delete().eq("owner_id", ownerId);
  return !deleted.error;
}
