export const runtime = "nodejs";

import { apiSecurityErrorResponse, requireEventAccess } from "@/lib/apiSecurity";
import { eventRsvpEnabled, newRsvpToken } from "@/lib/eventRsvp";
import { logger } from "@/lib/logger";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const ACTIONS = new Set(["create", "rotate", "disable", "enable", "capacity", "admit"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
type Row = { id: string; name: string; attending: boolean; ceremony_attending: boolean | null; adults: number; children: number; dietary: string; message: string; updated_at: string; created_at: string; waitlisted: boolean | null };

async function state(eventId: string) {
  const db = getServiceClient();
  const [link, replies] = await Promise.all([
    db.from("event_rsvp_links").select("token,enabled,max_responses,capacity").eq("event_id", eventId).maybeSingle(),
    db.from("event_rsvp_responses").select("id,name,attending,ceremony_attending,adults,children,dietary,message,updated_at,created_at,waitlisted")
      .eq("event_id", eventId).order("updated_at", { ascending: false }).limit(500),
  ]);
  if (link.error || replies.error) return null;
  const rows = (replies.data || []) as Row[];
  // Waiting list in arrival order: 1 = first to let in.
  const waiting = rows.filter((row) => row.attending && row.waitlisted)
    .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  return {
    eventId,
    link: link.data ? { token: link.data.token, enabled: link.data.enabled, maxResponses: link.data.max_responses, capacity: link.data.capacity ?? null } : null,
    replies: rows.map((row) => ({
      id: row.id, name: row.name, attending: row.attending, ceremonyAttending: row.ceremony_attending,
      adults: row.adults, children: row.children, dietary: row.dietary, message: row.message, updatedAt: row.updated_at,
      waitlisted: Boolean(row.attending && row.waitlisted), position: row.attending && row.waitlisted ? waiting.indexOf(row) + 1 : null,
    })),
  };
}

export async function GET(req: NextRequest) {
  if (!eventRsvpEnabled()) return json({ error: "NOT_FOUND" }, 404);
  try {
    const { currentEvent } = await requireEventAccess(req, "owner-or-partner");
    if (req.nextUrl.searchParams.get("eventId") !== currentEvent.eventId) return json({ error: "EVENT_CHANGED" }, 409);
    if (String(currentEvent.eventType || "").toLowerCase() === "proposal") return json({ error: "NOT_FOUND" }, 404);
    const result = await state(currentEvent.eventId);
    return result ? json(result) : json({ error: "RSVP_READ_FAILED" }, 503);
  } catch (error) {
    return apiSecurityErrorResponse(error, "RSVP_READ_FAILED");
  }
}

export async function POST(req: NextRequest) {
  if (!eventRsvpEnabled()) return json({ error: "NOT_FOUND" }, 404);
  try {
    const { userId, currentEvent } = await requireEventAccess(req, "owner-or-partner");
    let body: { eventId?: unknown; action?: unknown; capacity?: unknown; responseId?: unknown };
    try { body = await req.json(); } catch { return json({ error: "INVALID_REQUEST" }, 400); }
    if (body.eventId !== currentEvent.eventId) return json({ error: "EVENT_CHANGED" }, 409);
    if (typeof body.action !== "string" || !ACTIONS.has(body.action)) return json({ error: "INVALID_REQUEST" }, 400);
    if (String(currentEvent.eventType || "").toLowerCase() === "proposal") return json({ error: "NOT_FOUND" }, 404);
    const db = getServiceClient();
    const now = new Date().toISOString();
    let result;
    if (body.action === "create") {
      result = await db.from("event_rsvp_links").upsert(
        { event_id: currentEvent.eventId, token: newRsvpToken(), enabled: true, created_by: userId, updated_at: now },
        { onConflict: "event_id", ignoreDuplicates: true },
      );
    } else if (body.action === "rotate") {
      result = await db.from("event_rsvp_links").update({ token: newRsvpToken(), enabled: true, updated_at: now }).eq("event_id", currentEvent.eventId);
    } else if (body.action === "capacity") {
      const capacity = body.capacity;
      if (capacity !== null && (typeof capacity !== "number" || !Number.isInteger(capacity) || capacity < 1 || capacity > 5000)) {
        return json({ error: "INVALID_REQUEST" }, 400);
      }
      result = await db.from("event_rsvp_links").update({ capacity, updated_at: now }).eq("event_id", currentEvent.eventId);
    } else if (body.action === "admit") {
      if (typeof body.responseId !== "string" || !UUID.test(body.responseId)) return json({ error: "INVALID_REQUEST" }, 400);
      result = await db.rpc("admit_event_rsvp_waitlist", { p_event_id: currentEvent.eventId, p_response: body.responseId });
      if (result.error?.message === "RSVP_NOT_WAITING") {
        const current = await state(currentEvent.eventId);
        return current ? json(current) : json({ error: "RSVP_LINK_SAVE_FAILED" }, 503);
      }
    } else {
      result = await db.from("event_rsvp_links").update({ enabled: body.action === "enable", updated_at: now }).eq("event_id", currentEvent.eventId);
    }
    if (result.error) {
      logger.error("EVENT_RSVP_LINK_SAVE_FAILED", { code: result.error.code });
      return json({ error: "RSVP_LINK_SAVE_FAILED" }, 503);
    }
    const next = await state(currentEvent.eventId);
    return next ? json(next) : json({ error: "RSVP_LINK_SAVE_FAILED" }, 503);
  } catch (error) {
    return apiSecurityErrorResponse(error, "RSVP_LINK_SAVE_FAILED");
  }
}
