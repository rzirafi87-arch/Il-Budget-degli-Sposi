export const runtime = "nodejs";

import { GALLERY_BUCKET, GALLERY_LIMITS, GALLERY_TABLE, parseVideoUrl } from "@/lib/catalogGallery";
import { activeTier, type ShowcaseEntityType } from "@/lib/catalogShowcase";
import { logger } from "@/lib/logger";
import { checkPublicRateLimit, PUBLIC_CATALOG_CACHE, rateLimitResponse } from "@/lib/publicApiGuard";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMPTY = { photos: [], videos: [] };

/**
 * GET /api/catalog/gallery?entity_type=supplier&id=<uuid>
 * Galleria pubblica di una scheda: solo con abbonamento attivo e solo entro i limiti del piano.
 * Senza abbonamento (o se scade) la galleria non si vede, ma resta salvata.
 */
export async function GET(request: NextRequest) {
  const limit = checkPublicRateLimit(request, "catalog-gallery");
  if (!limit.allowed) return rateLimitResponse(limit.resetAt);
  const params = new URL(request.url).searchParams;
  const entityType = params.get("entity_type");
  const id = params.get("id");
  if ((entityType !== "supplier" && entityType !== "location" && entityType !== "church") || !id || !UUID.test(id)) {
    return NextResponse.json({ error: "INVALID_REQUEST" }, { status: 400 });
  }
  const db = getServiceClient();
  const listing = await db.from(GALLERY_TABLE[entityType as ShowcaseEntityType]).select("subscription_tier, subscription_expires_at").eq("id", id).maybeSingle();
  const tier = listing.data ? activeTier(listing.data) : null;
  if (listing.error || !tier) return NextResponse.json(EMPTY, { headers: { "Cache-Control": PUBLIC_CATALOG_CACHE } });

  const media = await db.from("catalog_gallery_media").select("id, kind, object_path, video_provider, video_id, caption")
    .eq("entity_type", entityType).eq("entity_id", id).order("sort_order").order("created_at");
  if (media.error) {
    logger.warn("CATALOG_GALLERY_FAILED", { code: media.error.code });
    return NextResponse.json(EMPTY, { headers: { "Cache-Control": "no-store" } });
  }
  const limits = GALLERY_LIMITS[tier];
  const storage = db.storage.from(GALLERY_BUCKET);
  const rows = media.data ?? [];
  const photos = rows.filter((row) => row.kind === "photo" && row.object_path).slice(0, limits.photos)
    .map((row) => ({ id: row.id, caption: row.caption, url: storage.getPublicUrl(row.object_path as string).data.publicUrl }));
  const videos = rows.filter((row) => row.kind === "video").slice(0, limits.videos)
    .map((row) => {
      const video = parseVideoUrl(row.video_provider === "vimeo" ? `https://vimeo.com/${row.video_id}` : `https://youtu.be/${row.video_id}`);
      return video ? { id: row.id, caption: row.caption, embedUrl: video.embedUrl } : null;
    })
    .filter(Boolean);
  return NextResponse.json({ photos, videos }, { headers: { "Cache-Control": PUBLIC_CATALOG_CACHE } });
}
