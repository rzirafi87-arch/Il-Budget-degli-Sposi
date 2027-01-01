export const runtime = "nodejs";

import { randomUUID } from "node:crypto";
import { GALLERY_BUCKET, GALLERY_LIMITS, GALLERY_TABLE, cleanCaption, parseVideoUrl } from "@/lib/catalogGallery";
import { activeTier, type ShowcaseEntityType } from "@/lib/catalogShowcase";
import { MAX_PHOTO_BYTES, PHOTO_EXTENSION, sniffPhoto } from "@/lib/guestPhotos";
import { logger } from "@/lib/logger";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
type Listing = { id: string; name: string; subscription_tier: string | null; subscription_expires_at: string | null };
type MediaRow = {
  id: string; entity_id: string; kind: "photo" | "video"; object_path: string | null;
  video_provider: "youtube" | "vimeo" | null; video_id: string | null; caption: string | null;
};

async function currentUser(req: NextRequest) {
  const jwt = req.headers.get("authorization")?.split(" ")[1];
  if (!jwt) return null;
  const { data, error } = await getServiceClient().auth.getUser(jwt);
  return error || !data?.user ? null : data.user.id;
}

function isEntityType(value: unknown): value is ShowcaseEntityType {
  return value === "supplier" || value === "location" || value === "church";
}

/** La scheda deve essere della persona e avere un abbonamento attivo. */
async function ownedPaidListing(userId: string, entityType: ShowcaseEntityType, entityId: string) {
  const db = getServiceClient();
  const listing = await db.from(GALLERY_TABLE[entityType]).select("id, user_id, subscription_tier, subscription_expires_at").eq("id", entityId).maybeSingle();
  if (listing.error) return { error: json({ error: "GALLERY_UNAVAILABLE" }, 503) };
  if (!listing.data || listing.data.user_id !== userId) return { error: json({ error: "NOT_OWNER" }, 403) };
  const tier = activeTier(listing.data);
  if (!tier) return { error: json({ error: "PAID_PLAN_REQUIRED" }, 403) };
  return { tier };
}

async function countKind(entityType: ShowcaseEntityType, entityId: string, kind: "photo" | "video") {
  const { count, error } = await getServiceClient().from("catalog_gallery_media").select("id", { count: "exact", head: true })
    .eq("entity_type", entityType).eq("entity_id", entityId).eq("kind", kind);
  return error ? null : count ?? 0;
}

/** GET: le schede della persona, con piano, limiti e galleria. */
export async function GET(req: NextRequest) {
  const userId = await currentUser(req);
  if (!userId) return json({ error: "AUTH_REQUIRED" }, 401);
  try {
    const db = getServiceClient();
    const listings: Array<Listing & { entity_type: ShowcaseEntityType }> = [];
    for (const [entityType, table] of Object.entries(GALLERY_TABLE) as Array<[ShowcaseEntityType, string]>) {
      const { data, error } = await db.from(table).select("id, name, subscription_tier, subscription_expires_at").eq("user_id", userId).limit(20);
      if (error) throw new Error(error.message);
      (data ?? []).forEach((row: Listing) => listings.push({ ...row, entity_type: entityType }));
    }
    const media = await db.from("catalog_gallery_media").select("id, entity_id, kind, object_path, video_provider, video_id, caption")
      .eq("owner_id", userId).order("sort_order").order("created_at");
    if (media.error) throw new Error(media.error.message);
    const storage = db.storage.from(GALLERY_BUCKET);
    return json({
      listings: listings.map((listing) => {
        const tier = activeTier(listing);
        const mine = ((media.data ?? []) as MediaRow[]).filter((row) => row.entity_id === listing.id);
        return {
          entity_type: listing.entity_type, id: listing.id, name: listing.name, tier,
          limits: tier ? GALLERY_LIMITS[tier] : { photos: 0, videos: 0 },
          photos: mine.filter((row) => row.kind === "photo" && row.object_path)
            .map((row) => ({ id: row.id, caption: row.caption, url: storage.getPublicUrl(row.object_path as string).data.publicUrl })),
          videos: mine.filter((row) => row.kind === "video")
            .map((row) => ({ id: row.id, caption: row.caption, provider: row.video_provider, video_id: row.video_id })),
        };
      }),
    });
  } catch (error) {
    logger.error("GALLERY_LIST_FAILED", { message: error instanceof Error ? error.message : "unknown" });
    return json({ error: "GALLERY_UNAVAILABLE" }, 503);
  }
}

/** POST multipart: foto (campo "photo") oppure link video (campo "video_url"). */
export async function POST(req: NextRequest) {
  const userId = await currentUser(req);
  if (!userId) return json({ error: "AUTH_REQUIRED" }, 401);
  if (Number(req.headers.get("content-length") || 0) > MAX_PHOTO_BYTES + 64 * 1024) return json({ error: "PHOTO_TOO_LARGE" }, 413);

  let form: FormData;
  try { form = await req.formData(); } catch { return json({ error: "INVALID_REQUEST" }, 400); }
  const entityType = form.get("entity_type");
  const entityId = form.get("entity_id");
  if (!isEntityType(entityType) || typeof entityId !== "string" || !UUID.test(entityId)) return json({ error: "INVALID_REQUEST" }, 400);
  const caption = cleanCaption(form.get("caption"));
  const file = form.get("photo");
  const videoField = form.get("video_url");
  const isPhoto = file instanceof Blob && file.size > 0;
  if (!isPhoto && (typeof videoField !== "string" || !videoField.trim())) return json({ error: "INVALID_REQUEST" }, 400);

  const owned = await ownedPaidListing(userId, entityType, entityId);
  if ("error" in owned) return owned.error;
  const limits = GALLERY_LIMITS[owned.tier];
  const kind = isPhoto ? "photo" : "video";
  const existing = await countKind(entityType, entityId, kind);
  if (existing === null) return json({ error: "GALLERY_UNAVAILABLE" }, 503);
  const limit = isPhoto ? limits.photos : limits.videos;
  if (existing >= limit) return json({ error: "GALLERY_LIMIT_REACHED", limit }, 409);

  const db = getServiceClient();
  const id = randomUUID();

  if (!isPhoto) {
    const video = parseVideoUrl(videoField);
    if (!video) return json({ error: "VIDEO_LINK_NOT_ALLOWED" }, 415);
    const inserted = await db.from("catalog_gallery_media").insert({
      id, entity_type: entityType, entity_id: entityId, owner_id: userId, kind: "video",
      video_provider: video.provider, video_id: video.id, caption, sort_order: Math.min(existing, 99),
    });
    if (inserted.error) {
      if ((inserted.error.message || "").includes("GALLERY_LIMIT_REACHED")) return json({ error: "GALLERY_LIMIT_REACHED" }, 409);
      logger.error("GALLERY_VIDEO_FAILED", { code: inserted.error.code });
      return json({ error: "GALLERY_UNAVAILABLE" }, 503);
    }
    return json({ added: true, id }, 201);
  }

  const photo = file as Blob;
  if (photo.size > MAX_PHOTO_BYTES) return json({ error: "PHOTO_TOO_LARGE" }, 413);
  const bytes = new Uint8Array(await photo.arrayBuffer());
  const mime = sniffPhoto(bytes);
  if (!mime) return json({ error: "PHOTO_TYPE_NOT_ALLOWED" }, 415);
  const objectPath = `gallery/${entityType}/${entityId}/${id}.${PHOTO_EXTENSION[mime]}`;
  const uploaded = await db.storage.from(GALLERY_BUCKET).upload(objectPath, bytes, { contentType: mime, upsert: false });
  if (uploaded.error) {
    logger.error("GALLERY_UPLOAD_FAILED", { message: uploaded.error.message });
    return json({ error: "PHOTO_UPLOAD_FAILED" }, 503);
  }
  const inserted = await db.from("catalog_gallery_media").insert({
    id, entity_type: entityType, entity_id: entityId, owner_id: userId, kind: "photo", object_path: objectPath,
    mime_type: mime, file_size: bytes.length, caption, sort_order: Math.min(existing, 99),
  });
  if (inserted.error) {
    await db.storage.from(GALLERY_BUCKET).remove([objectPath]);
    if ((inserted.error.message || "").includes("GALLERY_LIMIT_REACHED")) return json({ error: "GALLERY_LIMIT_REACHED" }, 409);
    logger.error("GALLERY_ROW_FAILED", { code: inserted.error.code });
    return json({ error: "PHOTO_UPLOAD_FAILED" }, 503);
  }
  return json({ added: true, id }, 201);
}

export async function DELETE(req: NextRequest) {
  const userId = await currentUser(req);
  if (!userId) return json({ error: "AUTH_REQUIRED" }, 401);
  const id = new URL(req.url).searchParams.get("id");
  if (!id || !UUID.test(id)) return json({ error: "INVALID_REQUEST" }, 400);
  const db = getServiceClient();
  const row = await db.from("catalog_gallery_media").select("id, owner_id, object_path").eq("id", id).maybeSingle();
  if (row.error) return json({ error: "GALLERY_UNAVAILABLE" }, 503);
  if (!row.data || row.data.owner_id !== userId) return json({ error: "NOT_FOUND" }, 404);
  if (row.data.object_path) {
    const removed = await db.storage.from(GALLERY_BUCKET).remove([row.data.object_path]);
    if (removed.error) return json({ error: "GALLERY_UNAVAILABLE" }, 503);
  }
  const deleted = await db.from("catalog_gallery_media").delete().eq("id", id).eq("owner_id", userId);
  if (deleted.error) return json({ error: "GALLERY_UNAVAILABLE" }, 503);
  return json({ deleted: true });
}
