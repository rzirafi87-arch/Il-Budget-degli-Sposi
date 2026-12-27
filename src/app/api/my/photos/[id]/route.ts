export const runtime = "nodejs";

import { apiSecurityErrorResponse, parseUuid, requireEventAccess } from "@/lib/apiSecurity";
import { guestPhotosEnabled, PHOTO_BUCKET } from "@/lib/guestPhotos";
import { logger } from "@/lib/logger";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!guestPhotosEnabled()) return json({ error: "NOT_FOUND" }, 404);
  try {
    const { currentEvent } = await requireEventAccess(req, "owner-or-partner");
    const photoId = parseUuid((await context.params).id, "INVALID_PHOTO_ID");
    let body: { eventId?: unknown; visibility?: unknown };
    try { body = await req.json(); } catch { return json({ error: "INVALID_REQUEST" }, 400); }
    if (body.eventId !== currentEvent.eventId) return json({ error: "EVENT_CHANGED" }, 409);
    if (body.visibility !== "private" && body.visibility !== "public") return json({ error: "INVALID_REQUEST" }, 400);
    const { data, error } = await getServiceClient().from("event_photos").update({ visibility: body.visibility })
      .eq("id", photoId).eq("event_id", currentEvent.eventId).select("id,visibility").maybeSingle();
    if (error) return json({ error: "PHOTO_SAVE_FAILED" }, 503);
    if (!data) return json({ error: "PHOTO_NOT_FOUND" }, 404);
    return json({ id: data.id, visibility: data.visibility });
  } catch (error) {
    return apiSecurityErrorResponse(error, "PHOTO_SAVE_FAILED");
  }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!guestPhotosEnabled()) return json({ error: "NOT_FOUND" }, 404);
  try {
    const { currentEvent } = await requireEventAccess(req, "owner-or-partner");
    const photoId = parseUuid((await context.params).id, "INVALID_PHOTO_ID");
    if (req.nextUrl.searchParams.get("eventId") !== currentEvent.eventId) return json({ error: "EVENT_CHANGED" }, 409);
    const db = getServiceClient();
    const found = await db.from("event_photos").select("id,object_path").eq("id", photoId).eq("event_id", currentEvent.eventId).maybeSingle();
    if (found.error) return json({ error: "PHOTO_DELETE_FAILED" }, 503);
    if (!found.data) return json({ error: "PHOTO_NOT_FOUND" }, 404);
    // The file goes first: a row without a file is harmless, a file without a row would be orphaned.
    const removed = await db.storage.from(PHOTO_BUCKET).remove([found.data.object_path]);
    if (removed.error) {
      logger.error("EVENT_PHOTO_OBJECT_DELETE_FAILED", { message: removed.error.message });
      return json({ error: "PHOTO_DELETE_FAILED" }, 503);
    }
    const deleted = await db.from("event_photos").delete().eq("id", photoId).eq("event_id", currentEvent.eventId);
    if (deleted.error) return json({ error: "PHOTO_DELETE_FAILED" }, 503);
    return json({ id: photoId, deleted: true });
  } catch (error) {
    return apiSecurityErrorResponse(error, "PHOTO_DELETE_FAILED");
  }
}
