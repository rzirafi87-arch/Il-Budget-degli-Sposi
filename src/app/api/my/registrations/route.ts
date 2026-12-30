export const runtime = "nodejs";

import { apiSecurityErrorResponse, requireEventAccess } from "@/lib/apiSecurity";
import { acceptsRegistrations, eventInfo, eventRegistrationsEnabled, newRegistrationToken, toRegistration, type RegistrationRow } from "@/lib/eventRegistrations";
import { logger } from "@/lib/logger";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const LINK_ACTIONS = new Set(["create", "rotate", "rotate-door", "disable", "enable"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

async function state(eventId: string) {
  const db = getServiceClient();
  const [info, link, rows] = await Promise.all([
    eventInfo(eventId),
    db.from("event_registration_links").select("token,door_token,enabled,max_registrations").eq("event_id", eventId).maybeSingle(),
    db.from("event_registrations").select("id,code,name,kind,people,day_ids,contact,note,checked_in,created_at")
      .eq("event_id", eventId).order("created_at", { ascending: false }).limit(3000),
  ]);
  if (link.error || rows.error || !("info" in info)) return null;
  return {
    eventId,
    days: info.info.days,
    link: link.data ? { token: link.data.token, doorToken: link.data.door_token, enabled: link.data.enabled, maxRegistrations: link.data.max_registrations } : null,
    registrations: ((rows.data || []) as RegistrationRow[]).map((row) => toRegistration(row, true)),
  };
}

export async function GET(req: NextRequest) {
  if (!eventRegistrationsEnabled()) return json({ error: "NOT_FOUND" }, 404);
  try {
    const { currentEvent } = await requireEventAccess(req, "owner-or-partner");
    if (req.nextUrl.searchParams.get("eventId") !== currentEvent.eventId) return json({ error: "EVENT_CHANGED" }, 409);
    if (!acceptsRegistrations(currentEvent.eventType)) return json({ error: "NOT_FOUND" }, 404);
    const result = await state(currentEvent.eventId);
    return result ? json(result) : json({ error: "REGISTRATION_READ_FAILED" }, 503);
  } catch (error) {
    return apiSecurityErrorResponse(error, "REGISTRATION_READ_FAILED");
  }
}

/** Link actions, removing a registration, and check-in from the organiser's own device. */
export async function POST(req: NextRequest) {
  if (!eventRegistrationsEnabled()) return json({ error: "NOT_FOUND" }, 404);
  try {
    const { userId, currentEvent } = await requireEventAccess(req, "owner-or-partner");
    let body: { eventId?: unknown; action?: unknown; registrationId?: unknown; day?: unknown; present?: unknown };
    try { body = await req.json(); } catch { return json({ error: "INVALID_REQUEST" }, 400); }
    if (body?.eventId !== currentEvent.eventId) return json({ error: "EVENT_CHANGED" }, 409);
    if (!acceptsRegistrations(currentEvent.eventType)) return json({ error: "NOT_FOUND" }, 404);
    const db = getServiceClient();
    const now = new Date().toISOString();
    const eventId = currentEvent.eventId;
    if (typeof body.action === "string" && LINK_ACTIONS.has(body.action)) {
      let result;
      if (body.action === "create") {
        result = await db.from("event_registration_links").upsert(
          { event_id: eventId, token: newRegistrationToken(), door_token: newRegistrationToken(), enabled: true, created_by: userId, updated_at: now },
          { onConflict: "event_id", ignoreDuplicates: true },
        );
      } else if (body.action === "rotate") {
        result = await db.from("event_registration_links").update({ token: newRegistrationToken(), updated_at: now }).eq("event_id", eventId);
      } else if (body.action === "rotate-door") {
        result = await db.from("event_registration_links").update({ door_token: newRegistrationToken(), updated_at: now }).eq("event_id", eventId);
      } else {
        result = await db.from("event_registration_links").update({ enabled: body.action === "enable", updated_at: now }).eq("event_id", eventId);
      }
      if (result.error) {
        logger.error("EVENT_REGISTRATION_LINK_SAVE_FAILED", { code: result.error.code });
        return json({ error: "REGISTRATION_LINK_SAVE_FAILED" }, 503);
      }
    } else if ((body.action === "delete" || body.action === "checkin") && typeof body.registrationId === "string" && UUID.test(body.registrationId)) {
      if (body.action === "delete") {
        const result = await db.from("event_registrations").delete().eq("event_id", eventId).eq("id", body.registrationId);
        if (result.error) {
          logger.error("EVENT_REGISTRATION_DELETE_FAILED", { code: result.error.code });
          return json({ error: "REGISTRATION_SAVE_FAILED" }, 503);
        }
      } else {
        if (typeof body.day !== "string" || body.day.length > 64 || typeof body.present !== "boolean") return json({ error: "INVALID_REQUEST" }, 400);
        const link = await db.from("event_registration_links").select("door_token").eq("event_id", eventId).maybeSingle();
        if (link.error || !link.data) return json({ error: "REGISTRATION_SAVE_FAILED" }, 503);
        const result = await db.rpc("set_event_registration_checkin", { p_door_token: link.data.door_token, p_registration: body.registrationId, p_day: body.day, p_present: body.present });
        if (result.error) {
          if (result.error.message === "REGISTRATION_CLOSED") return json({ error: "LINK_CLOSED" }, 409);
          if (result.error.message === "INVALID_CHECKIN" || result.error.message === "REGISTRATION_NOT_FOUND") return json({ error: result.error.message }, 400);
          logger.error("EVENT_REGISTRATION_CHECKIN_FAILED", { code: result.error.code });
          return json({ error: "REGISTRATION_SAVE_FAILED" }, 503);
        }
      }
    } else {
      return json({ error: "INVALID_REQUEST" }, 400);
    }
    const next = await state(eventId);
    return next ? json(next) : json({ error: "REGISTRATION_READ_FAILED" }, 503);
  } catch (error) {
    return apiSecurityErrorResponse(error, "REGISTRATION_SAVE_FAILED");
  }
}
