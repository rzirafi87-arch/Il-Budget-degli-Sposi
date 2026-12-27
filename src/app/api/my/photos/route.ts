export const runtime = "nodejs";

import { apiSecurityErrorResponse, requireEventAccess } from "@/lib/apiSecurity";
import { guestPhotosEnabled, newPhotoToken, PHOTO_BUCKET, SIGNED_URL_SECONDS } from "@/lib/guestPhotos";
import { logger } from "@/lib/logger";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const ACTIONS = new Set(["create", "rotate", "disable", "enable"]);

type PhotoRow = { id: string; object_path: string; uploader_name: string | null; visibility: string; created_at: string };

export async function GET(req: NextRequest) {
  if (!guestPhotosEnabled()) return json({ error: "NOT_FOUND" }, 404);
  try {
    const { currentEvent } = await requireEventAccess(req, "owner-or-partner");
    if (req.nextUrl.searchParams.get("eventId") !== currentEvent.eventId) return json({ error: "EVENT_CHANGED" }, 409);
    const db = getServiceClient();
    const [link, photos] = await Promise.all([
      db.from("event_photo_links").select("token,enabled,max_photos").eq("event_id", currentEvent.eventId).maybeSingle(),
      db.from("event_photos").select("id,object_path,uploader_name,visibility,created_at")
        .eq("event_id", currentEvent.eventId).order("created_at", { ascending: false }).limit(200),
    ]);
    if (link.error || photos.error) return json({ error: "PHOTOS_READ_FAILED" }, 503);
    const rows = (photos.data || []) as PhotoRow[];
    let urls: Record<string, string> = {};
    const likes = new Map<string, number>();
    if (rows.length) {
      const counted = await db.from("event_photo_likes").select("photo_id").in("photo_id", rows.map((row) => row.id));
      if (counted.error) return json({ error: "PHOTOS_READ_FAILED" }, 503);
      for (const like of (counted.data || []) as Array<{ photo_id: string }>) likes.set(like.photo_id, (likes.get(like.photo_id) || 0) + 1);
      const signed = await db.storage.from(PHOTO_BUCKET).createSignedUrls(rows.map((row) => row.object_path), SIGNED_URL_SECONDS);
      if (signed.error) return json({ error: "PHOTOS_READ_FAILED" }, 503);
      urls = Object.fromEntries((signed.data || []).filter((item) => item.path && item.signedUrl).map((item) => [item.path as string, item.signedUrl]));
    }
    return json({
      eventId: currentEvent.eventId,
      link: link.data ? { token: link.data.token, enabled: link.data.enabled, maxPhotos: link.data.max_photos } : null,
      photos: rows.map((row) => ({ id: row.id, uploaderName: row.uploader_name, visibility: row.visibility, createdAt: row.created_at, url: urls[row.object_path] || null, likes: likes.get(row.id) || 0 })),
    });
  } catch (error) {
    return apiSecurityErrorResponse(error, "PHOTOS_READ_FAILED");
  }
}

export async function POST(req: NextRequest) {
  if (!guestPhotosEnabled()) return json({ error: "NOT_FOUND" }, 404);
  try {
    const { userId, currentEvent } = await requireEventAccess(req, "owner-or-partner");
    let body: { eventId?: unknown; action?: unknown };
    try { body = await req.json(); } catch { return json({ error: "INVALID_REQUEST" }, 400); }
    if (body.eventId !== currentEvent.eventId) return json({ error: "EVENT_CHANGED" }, 409);
    if (typeof body.action !== "string" || !ACTIONS.has(body.action)) return json({ error: "INVALID_REQUEST" }, 400);
    const db = getServiceClient();
    const now = new Date().toISOString();
    let result;
    if (body.action === "create") {
      result = await db.from("event_photo_links").upsert(
        { event_id: currentEvent.eventId, token: newPhotoToken(), enabled: true, created_by: userId, updated_at: now },
        { onConflict: "event_id", ignoreDuplicates: true },
      );
    } else if (body.action === "rotate") {
      result = await db.from("event_photo_links").update({ token: newPhotoToken(), enabled: true, updated_at: now }).eq("event_id", currentEvent.eventId);
    } else {
      result = await db.from("event_photo_links").update({ enabled: body.action === "enable", updated_at: now }).eq("event_id", currentEvent.eventId);
    }
    if (result.error) {
      logger.error("EVENT_PHOTO_LINK_SAVE_FAILED", { code: result.error.code });
      return json({ error: "PHOTO_LINK_SAVE_FAILED" }, 503);
    }
    const link = await db.from("event_photo_links").select("token,enabled,max_photos").eq("event_id", currentEvent.eventId).maybeSingle();
    if (link.error || !link.data) return json({ error: "PHOTO_LINK_SAVE_FAILED" }, 503);
    return json({ eventId: currentEvent.eventId, link: { token: link.data.token, enabled: link.data.enabled, maxPhotos: link.data.max_photos } });
  } catch (error) {
    return apiSecurityErrorResponse(error, "PHOTO_LINK_SAVE_FAILED");
  }
}
