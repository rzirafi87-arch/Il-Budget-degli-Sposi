export const runtime = "nodejs";

import { editHash, eventRsvpEnabled, isEditKey, isRsvpToken } from "@/lib/eventRsvp";
import { checkPublicRateLimit, rateLimitResponse } from "@/lib/publicApiGuard";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Where a guest's own reply stands (confirmed or waiting, and their place in line).
 * Only the device that sent the reply can ask: it proves it with the key whose hash is stored.
 */
export async function POST(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  if (!eventRsvpEnabled()) return json({ error: "NOT_FOUND" }, 404);
  const limit = checkPublicRateLimit(req, "rsvp-status");
  if (!limit.allowed) return rateLimitResponse(limit.resetAt);
  const { token } = await context.params;
  if (!isRsvpToken(token)) return json({ error: "LINK_CLOSED" }, 404);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "INVALID_REQUEST" }, 400); }
  const responseId = body?.responseId, editKey = body?.editKey;
  if (typeof responseId !== "string" || !UUID.test(responseId) || !isEditKey(editKey)) return json({ error: "INVALID_REQUEST" }, 400);
  const db = getServiceClient();
  const link = await db.from("event_rsvp_links").select("event_id,enabled").eq("token", token).maybeSingle();
  if (link.error) return json({ error: "RSVP_READ_FAILED" }, 503);
  if (!link.data || !link.data.enabled) return json({ error: "LINK_CLOSED" }, 404);
  const reply = await db.from("event_rsvp_responses").select("id,edit_hash,attending,waitlisted")
    .eq("id", responseId).eq("event_id", link.data.event_id).maybeSingle();
  if (reply.error) return json({ error: "RSVP_READ_FAILED" }, 503);
  if (!reply.data || reply.data.edit_hash !== editHash(editKey)) return json({ error: "RSVP_RESPONSE_UNAVAILABLE" }, 404);
  let position: number | null = null;
  if (reply.data.waitlisted && reply.data.attending) {
    const result = await db.rpc("event_rsvp_waitlist_position", { p_event_id: link.data.event_id, p_response: responseId });
    if (result.error) return json({ error: "RSVP_READ_FAILED" }, 503);
    position = typeof result.data === "number" ? result.data : null;
  }
  return json({ attending: Boolean(reply.data.attending), waitlisted: Boolean(reply.data.waitlisted && reply.data.attending), position });
}
