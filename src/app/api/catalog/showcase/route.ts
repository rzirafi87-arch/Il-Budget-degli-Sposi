export const runtime = "nodejs";

import { buildShowcaseSlides, SHOWCASE_BUCKET, SHOWCASE_PAGES, type ShowcaseRow } from "@/lib/catalogShowcase";
import { logger } from "@/lib/logger";
import { checkPublicRateLimit, PUBLIC_CATALOG_CACHE, rateLimitResponse } from "@/lib/publicApiGuard";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

const zone = (value: string | null) => value?.trim().slice(0, 80) || null;

/**
 * GET /api/catalog/showcase?page=location&region=Sicilia&province=AG
 * Photos of listings with an active paid plan for the carousel of one catalog page, limited to the
 * zone when one is given. An empty list means the page keeps its usual photos.
 */
export async function GET(request: NextRequest) {
  const limit = checkPublicRateLimit(request, "catalog-showcase");
  if (!limit.allowed) return rateLimitResponse(limit.resetAt);
  const params = new URL(request.url).searchParams;
  const page = SHOWCASE_PAGES[params.get("page") ?? ""];
  if (!page) return NextResponse.json({ error: "UNKNOWN_PAGE" }, { status: 400 });

  const db = getServiceClient();
  const { data, error } = await db.rpc("catalog_showcase", {
    p_entity_type: page.entityType,
    p_categories: page.categories,
    p_region: zone(params.get("region")),
    p_province: zone(params.get("province")),
    p_limit: 40,
  });
  if (error) {
    // Missing function (database not migrated yet) or any failure: the page simply keeps its photos.
    logger.warn("CATALOG_SHOWCASE_FAILED", { code: error.code });
    return NextResponse.json({ slides: [] }, { headers: { "Cache-Control": "no-store" } });
  }
  const storage = db.storage.from(SHOWCASE_BUCKET);
  const slides = buildShowcaseSlides((data ?? []) as ShowcaseRow[], (path) => storage.getPublicUrl(path).data.publicUrl);
  return NextResponse.json({ slides }, { headers: { "Cache-Control": PUBLIC_CATALOG_CACHE } });
}
