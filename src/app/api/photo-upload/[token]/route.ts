export const runtime = "nodejs";

import { randomUUID } from "node:crypto";
import { cleanUploaderName, guestPhotosEnabled, isPhotoToken, MAX_PHOTO_BYTES, PHOTO_BUCKET, PHOTO_EXTENSION, sniffPhoto } from "@/lib/guestPhotos";
import { logger } from "@/lib/logger";
import { checkPublicRateLimit, rateLimitResponse } from "@/lib/publicApiGuard";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

async function openLink(token: string) {
  const db = getServiceClient();
  const link = await db.from("event_photo_links").select("event_id,enabled").eq("token", token).maybeSingle();
  if (link.error) return { error: "PHOTO_LINK_READ_FAILED" as const };
  if (!link.data || !link.data.enabled) return { closed: true as const };
  const event = await db.from("events").select("id,name,event_type").eq("id", link.data.event_id).maybeSingle();
  if (event.error || !event.data) return { closed: true as const };
  return { eventId: event.data.id as string, eventName: (event.data.name as string | null) || null, eventType: (event.data.event_type as string | null) || null };
}

export async function GET(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  if (!guestPhotosEnabled()) return json({ error: "NOT_FOUND" }, 404);
  const limit = checkPublicRateLimit(req, "photo-upload-read");
  if (!limit.allowed) return rateLimitResponse(limit.resetAt);
  const { token } = await context.params;
  if (!isPhotoToken(token)) return json({ error: "LINK_CLOSED" }, 404);
  const link = await openLink(token);
  if ("error" in link) return json({ error: link.error }, 503);
  if ("closed" in link) return json({ error: "LINK_CLOSED" }, 404);
  return json({ eventName: link.eventName, eventType: link.eventType, maxBytes: MAX_PHOTO_BYTES });
}

export async function POST(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  if (!guestPhotosEnabled()) return json({ error: "NOT_FOUND" }, 404);
  const limit = checkPublicRateLimit(req, "photo-upload");
  if (!limit.allowed) return rateLimitResponse(limit.resetAt);
  const { token } = await context.params;
  if (!isPhotoToken(token)) return json({ error: "LINK_CLOSED" }, 404);
  const declared = Number(req.headers.get("content-length") || 0);
  if (declared > MAX_PHOTO_BYTES + 64 * 1024) return json({ error: "PHOTO_TOO_LARGE" }, 413);

  let form: FormData;
  try { form = await req.formData(); } catch { return json({ error: "INVALID_REQUEST" }, 400); }
  if (form.get("consent") !== "yes") return json({ error: "CONSENT_REQUIRED" }, 400);
  const file = form.get("photo");
  if (!(file instanceof Blob) || file.size === 0) return json({ error: "INVALID_REQUEST" }, 400);
  if (file.size > MAX_PHOTO_BYTES) return json({ error: "PHOTO_TOO_LARGE" }, 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffPhoto(bytes);
  if (!mime) return json({ error: "PHOTO_TYPE_NOT_ALLOWED" }, 415);

  const link = await openLink(token);
  if ("error" in link) return json({ error: link.error }, 503);
  if ("closed" in link) return json({ error: "LINK_CLOSED" }, 404);

  const db = getServiceClient();
  const id = randomUUID();
  const objectPath = `${link.eventId}/${id}.${PHOTO_EXTENSION[mime]}`;
  const uploaded = await db.storage.from(PHOTO_BUCKET).upload(objectPath, bytes, { contentType: mime, upsert: false });
  if (uploaded.error) {
    logger.error("EVENT_PHOTO_UPLOAD_FAILED", { message: uploaded.error.message });
    return json({ error: "PHOTO_UPLOAD_FAILED" }, 503);
  }
  const inserted = await db.from("event_photos").insert({
    id, event_id: link.eventId, object_path: objectPath, uploader_name: cleanUploaderName(form.get("name")),
    mime_type: mime, file_size: bytes.length, visibility: "private",
  });
  if (inserted.error) {
    await db.storage.from(PHOTO_BUCKET).remove([objectPath]);
    if ((inserted.error.message || "").includes("EVENT_PHOTO_LIMIT_REACHED")) return json({ error: "PHOTO_LIMIT_REACHED" }, 409);
    logger.error("EVENT_PHOTO_ROW_FAILED", { code: inserted.error.code });
    return json({ error: "PHOTO_UPLOAD_FAILED" }, 503);
  }
  return json({ uploaded: true }, 201);
}
