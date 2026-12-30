export const runtime = "nodejs";

import { randomUUID } from "node:crypto";
import { activeTier, SHOWCASE_BUCKET, SHOWCASE_PHOTO_LIMIT, type ShowcaseEntityType } from "@/lib/catalogShowcase";
import { MAX_PHOTO_BYTES, PHOTO_EXTENSION, sniffPhoto } from "@/lib/guestPhotos";
import { logger } from "@/lib/logger";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

const TABLE: Record<ShowcaseEntityType, "suppliers" | "locations" | "churches"> = { supplier: "suppliers", location: "locations", church: "churches" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
type Listing = { id: string; name: string; subscription_tier: string | null; subscription_expires_at: string | null };

async function currentUser(req: NextRequest) {
  const jwt = req.headers.get("authorization")?.split(" ")[1];
  if (!jwt) return null;
  const { data, error } = await getServiceClient().auth.getUser(jwt);
  return error || !data?.user ? null : data.user.id;
}

/** The listings this person owns, with their plan and showcase photos. */
async function ownedListings(userId: string) {
  const db = getServiceClient();
  const listings: Array<Listing & { entity_type: ShowcaseEntityType }> = [];
  for (const [entityType, table] of Object.entries(TABLE) as Array<[ShowcaseEntityType, string]>) {
    const { data, error } = await db.from(table).select("id, name, subscription_tier, subscription_expires_at").eq("user_id", userId).limit(20);
    if (error) throw new Error(error.message);
    (data ?? []).forEach((row: Listing) => listings.push({ ...row, entity_type: entityType }));
  }
  return listings;
}

export async function GET(req: NextRequest) {
  const userId = await currentUser(req);
  if (!userId) return json({ error: "AUTH_REQUIRED" }, 401);
  try {
    const db = getServiceClient();
    const listings = await ownedListings(userId);
    const photos = await db.from("catalog_showcase_photos").select("id, entity_type, entity_id, object_path, caption, sort_order, created_at")
      .eq("owner_id", userId).order("sort_order").order("created_at");
    if (photos.error) throw new Error(photos.error.message);
    const storage = db.storage.from(SHOWCASE_BUCKET);
    return json({
      listings: listings.map((listing) => {
        const tier = activeTier(listing);
        return {
          entity_type: listing.entity_type, id: listing.id, name: listing.name, tier,
          limit: tier ? SHOWCASE_PHOTO_LIMIT[tier] : 0,
          photos: (photos.data ?? []).filter((photo) => photo.entity_id === listing.id)
            .map((photo) => ({ id: photo.id, caption: photo.caption, url: storage.getPublicUrl(photo.object_path).data.publicUrl })),
        };
      }),
    });
  } catch (error) {
    logger.error("SHOWCASE_LIST_FAILED", { message: error instanceof Error ? error.message : "unknown" });
    return json({ error: "SHOWCASE_UNAVAILABLE" }, 503);
  }
}

export async function POST(req: NextRequest) {
  const userId = await currentUser(req);
  if (!userId) return json({ error: "AUTH_REQUIRED" }, 401);
  if (Number(req.headers.get("content-length") || 0) > MAX_PHOTO_BYTES + 64 * 1024) return json({ error: "PHOTO_TOO_LARGE" }, 413);

  let form: FormData;
  try { form = await req.formData(); } catch { return json({ error: "INVALID_REQUEST" }, 400); }
  const entityType = form.get("entity_type");
  const entityId = form.get("entity_id");
  if ((entityType !== "supplier" && entityType !== "location" && entityType !== "church") || typeof entityId !== "string" || !UUID.test(entityId)) {
    return json({ error: "INVALID_REQUEST" }, 400);
  }
  const file = form.get("photo");
  if (!(file instanceof Blob) || file.size === 0) return json({ error: "INVALID_REQUEST" }, 400);
  if (file.size > MAX_PHOTO_BYTES) return json({ error: "PHOTO_TOO_LARGE" }, 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffPhoto(bytes);
  if (!mime) return json({ error: "PHOTO_TYPE_NOT_ALLOWED" }, 415);
  const rawCaption = form.get("caption");
  const caption = typeof rawCaption === "string" ? rawCaption.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 80) || null : null;

  const db = getServiceClient();
  const listing = await db.from(TABLE[entityType]).select("id, user_id, subscription_tier, subscription_expires_at").eq("id", entityId).maybeSingle();
  if (listing.error) return json({ error: "SHOWCASE_UNAVAILABLE" }, 503);
  if (!listing.data || listing.data.user_id !== userId) return json({ error: "NOT_OWNER" }, 403);
  const tier = activeTier(listing.data);
  if (!tier) return json({ error: "PAID_PLAN_REQUIRED" }, 403);
  const existing = await db.from("catalog_showcase_photos").select("id", { count: "exact", head: true }).eq("entity_type", entityType).eq("entity_id", entityId);
  if (existing.error) return json({ error: "SHOWCASE_UNAVAILABLE" }, 503);
  if ((existing.count ?? 0) >= SHOWCASE_PHOTO_LIMIT[tier]) return json({ error: "PHOTO_LIMIT_REACHED", limit: SHOWCASE_PHOTO_LIMIT[tier] }, 409);

  const id = randomUUID();
  const objectPath = `${entityType}/${entityId}/${id}.${PHOTO_EXTENSION[mime]}`;
  const uploaded = await db.storage.from(SHOWCASE_BUCKET).upload(objectPath, bytes, { contentType: mime, upsert: false });
  if (uploaded.error) {
    logger.error("SHOWCASE_UPLOAD_FAILED", { message: uploaded.error.message });
    return json({ error: "PHOTO_UPLOAD_FAILED" }, 503);
  }
  const inserted = await db.from("catalog_showcase_photos").insert({
    id, entity_type: entityType, entity_id: entityId, owner_id: userId, object_path: objectPath,
    mime_type: mime, file_size: bytes.length, caption, sort_order: existing.count ?? 0,
  });
  if (inserted.error) {
    await db.storage.from(SHOWCASE_BUCKET).remove([objectPath]);
    if ((inserted.error.message || "").includes("SHOWCASE_PHOTO_LIMIT_REACHED")) return json({ error: "PHOTO_LIMIT_REACHED" }, 409);
    logger.error("SHOWCASE_ROW_FAILED", { code: inserted.error.code });
    return json({ error: "PHOTO_UPLOAD_FAILED" }, 503);
  }
  return json({ uploaded: true, id }, 201);
}

export async function DELETE(req: NextRequest) {
  const userId = await currentUser(req);
  if (!userId) return json({ error: "AUTH_REQUIRED" }, 401);
  const id = new URL(req.url).searchParams.get("id");
  if (!id || !UUID.test(id)) return json({ error: "INVALID_REQUEST" }, 400);
  const db = getServiceClient();
  const photo = await db.from("catalog_showcase_photos").select("id, owner_id, object_path").eq("id", id).maybeSingle();
  if (photo.error) return json({ error: "SHOWCASE_UNAVAILABLE" }, 503);
  if (!photo.data || photo.data.owner_id !== userId) return json({ error: "NOT_FOUND" }, 404);
  const removed = await db.storage.from(SHOWCASE_BUCKET).remove([photo.data.object_path]);
  if (removed.error) return json({ error: "SHOWCASE_UNAVAILABLE" }, 503);
  const deleted = await db.from("catalog_showcase_photos").delete().eq("id", id).eq("owner_id", userId);
  if (deleted.error) return json({ error: "SHOWCASE_UNAVAILABLE" }, 503);
  return json({ deleted: true });
}
