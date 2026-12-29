export const runtime = "nodejs";

import { editHash, eventRsvpEnabled, isEditKey, isRsvpToken, openRsvpLink, parseRsvpPayload } from "@/lib/eventRsvp";
import { logger } from "@/lib/logger";
import { checkPublicRateLimit, rateLimitResponse } from "@/lib/publicApiGuard";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Public details of the event, for guests holding the link. */
export async function GET(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  if (!eventRsvpEnabled()) return json({ error: "NOT_FOUND" }, 404);
  const limit = checkPublicRateLimit(req, "rsvp-read");
  if (!limit.allowed) return rateLimitResponse(limit.resetAt);
  const { token } = await context.params;
  if (!isRsvpToken(token)) return json({ error: "LINK_CLOSED" }, 404);
  const link = await openRsvpLink(token);
  if ("error" in link) return json({ error: link.error }, 503);
  if ("closed" in link) return json({ error: "LINK_CLOSED" }, 404);
  return json({ event: link.info });
}

/** A guest's reply, new or changed from the same device. */
export async function POST(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  if (!eventRsvpEnabled()) return json({ error: "NOT_FOUND" }, 404);
  const limit = checkPublicRateLimit(req, "rsvp-reply");
  if (!limit.allowed) return rateLimitResponse(limit.resetAt);
  const { token } = await context.params;
  if (!isRsvpToken(token)) return json({ error: "LINK_CLOSED" }, 404);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "INVALID_REQUEST" }, 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "INVALID_REQUEST" }, 400);
  const { responseId, editKey, reply } = body;
  if (!isEditKey(editKey) || (responseId !== null && (typeof responseId !== "string" || !UUID.test(responseId)))) return json({ error: "INVALID_REQUEST" }, 400);
  const payload = parseRsvpPayload(reply);
  if (!payload) return json({ error: "INVALID_RSVP" }, 400);
  const { data, error } = await getServiceClient().rpc("submit_event_rsvp", {
    p_token: token, p_response: responseId, p_edit_hash: editHash(editKey), p_payload: payload,
  });
  if (error) {
    if (error.message === "RSVP_LINK_CLOSED") return json({ error: "LINK_CLOSED" }, 404);
    if (error.message === "RSVP_LIMIT_REACHED") return json({ error: "RSVP_LIMIT_REACHED" }, 409);
    if (error.message === "RSVP_RESPONSE_UNAVAILABLE") return json({ error: "RSVP_RESPONSE_UNAVAILABLE" }, 409);
    if (error.message === "INVALID_RSVP") return json({ error: "INVALID_RSVP" }, 400);
    logger.error("EVENT_RSVP_SAVE_FAILED", { code: error.code });
    return json({ error: "RSVP_SAVE_FAILED" }, 503);
  }
  return json({ reply: data });
}
