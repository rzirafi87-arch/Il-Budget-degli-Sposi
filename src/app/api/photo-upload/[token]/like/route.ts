export const runtime = "nodejs";

import { apiSecurityErrorResponse, parseUuid, requireSession } from "@/lib/apiSecurity";
import { openPhotoLink } from "@/lib/guestPhotoLink";
import { guestPhotosEnabled, isPhotoToken } from "@/lib/guestPhotos";
import { checkPublicRateLimit, rateLimitResponse } from "@/lib/publicApiGuard";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Adds or removes the signed-in user's like on a public photo of this link's event. */
export async function POST(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  if (!guestPhotosEnabled()) return json({ error: "NOT_FOUND" }, 404);
  const limit = checkPublicRateLimit(req, "photo-like");
  if (!limit.allowed) return rateLimitResponse(limit.resetAt);
  try {
    const { userId } = await requireSession(req);
    const { token } = await context.params;
    if (!isPhotoToken(token)) return json({ error: "LINK_CLOSED" }, 404);
    let body: { photoId?: unknown; like?: unknown };
    try { body = await req.json(); } catch { return json({ error: "INVALID_REQUEST" }, 400); }
    const photoId = parseUuid(body.photoId, "INVALID_PHOTO_ID");
    if (typeof body.like !== "boolean") return json({ error: "INVALID_REQUEST" }, 400);
    const link = await openPhotoLink(token);
    if ("error" in link) return json({ error: link.error }, 503);
    if ("closed" in link) return json({ error: "LINK_CLOSED" }, 404);

    const db = getServiceClient();
    const photo = await db.from("event_photos").select("id").eq("id", photoId).eq("event_id", link.eventId).eq("visibility", "public").maybeSingle();
    if (photo.error) return json({ error: "LIKE_FAILED" }, 503);
    if (!photo.data) return json({ error: "PHOTO_NOT_FOUND" }, 404);
    const write = body.like
      ? await db.from("event_photo_likes").upsert({ photo_id: photoId, user_id: userId }, { onConflict: "photo_id,user_id", ignoreDuplicates: true })
      : await db.from("event_photo_likes").delete().eq("photo_id", photoId).eq("user_id", userId);
    if (write.error) return json({ error: (write.error.message || "").includes("EVENT_PHOTO_NOT_PUBLIC") ? "PHOTO_NOT_FOUND" : "LIKE_FAILED" }, write.error.message?.includes("EVENT_PHOTO_NOT_PUBLIC") ? 404 : 503);
    const count = await db.from("event_photo_likes").select("photo_id", { count: "exact", head: true }).eq("photo_id", photoId);
    if (count.error) return json({ error: "LIKE_FAILED" }, 503);
    return json({ photoId, liked: body.like, likes: count.count || 0 });
  } catch (error) {
    return apiSecurityErrorResponse(error, "LIKE_FAILED");
  }
}
