export const runtime = "nodejs";

import { requireSession } from "@/lib/apiSecurity";
import { openPhotoLink } from "@/lib/guestPhotoLink";
import { guestPhotosEnabled, isPhotoToken, PHOTO_BUCKET, SIGNED_URL_SECONDS } from "@/lib/guestPhotos";
import { checkPublicRateLimit, rateLimitResponse } from "@/lib/publicApiGuard";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

/** Public photos of the event behind a guest link, with like counts. Private photos never appear. */
export async function GET(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  if (!guestPhotosEnabled()) return json({ error: "NOT_FOUND" }, 404);
  const limit = checkPublicRateLimit(req, "photo-gallery");
  if (!limit.allowed) return rateLimitResponse(limit.resetAt);
  const { token } = await context.params;
  if (!isPhotoToken(token)) return json({ error: "LINK_CLOSED" }, 404);
  const link = await openPhotoLink(token);
  if ("error" in link) return json({ error: link.error }, 503);
  if ("closed" in link) return json({ error: "LINK_CLOSED" }, 404);

  const db = getServiceClient();
  const photos = await db.from("event_photos").select("id,object_path,uploader_name,created_at")
    .eq("event_id", link.eventId).eq("visibility", "public").order("created_at", { ascending: false }).limit(100);
  if (photos.error) return json({ error: "GALLERY_READ_FAILED" }, 503);
  const rows = (photos.data || []) as Array<{ id: string; object_path: string; uploader_name: string | null; created_at: string }>;
  if (!rows.length) return json({ photos: [], signedIn: false });

  const ids = rows.map((row) => row.id);
  const [signed, likes] = await Promise.all([
    db.storage.from(PHOTO_BUCKET).createSignedUrls(rows.map((row) => row.object_path), SIGNED_URL_SECONDS),
    db.from("event_photo_likes").select("photo_id,user_id").in("photo_id", ids),
  ]);
  if (signed.error || likes.error) return json({ error: "GALLERY_READ_FAILED" }, 503);
  let userId: string | null = null;
  if (req.headers.get("authorization")) {
    try { ({ userId } = await requireSession(req)); } catch { userId = null; }
  }
  const urls = new Map((signed.data || []).map((item) => [item.path, item.signedUrl]));
  const counts = new Map<string, number>(), mine = new Set<string>();
  for (const like of (likes.data || []) as Array<{ photo_id: string; user_id: string }>) {
    counts.set(like.photo_id, (counts.get(like.photo_id) || 0) + 1);
    if (userId && like.user_id === userId) mine.add(like.photo_id);
  }
  return json({
    signedIn: Boolean(userId),
    photos: rows.map((row) => ({ id: row.id, uploaderName: row.uploader_name, url: urls.get(row.object_path) || null, likes: counts.get(row.id) || 0, liked: mine.has(row.id) })),
  });
}
