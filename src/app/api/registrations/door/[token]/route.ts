export const runtime = "nodejs";

import { eventInfo, eventRegistrationsEnabled, isRegistrationToken, toRegistration, type RegistrationRow } from "@/lib/eventRegistrations";
import { logger } from "@/lib/logger";
import { checkPublicRateLimit, rateLimitResponse } from "@/lib/publicApiGuard";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

async function openDoor(token: string) {
  const link = await getServiceClient().from("event_registration_links").select("event_id,enabled").eq("door_token", token).maybeSingle();
  if (link.error) return { error: true as const };
  if (!link.data || !link.data.enabled) return { closed: true as const };
  return { eventId: link.data.event_id as string };
}

/** Entrance list for the volunteers holding the door link: names, codes, people and days, never contacts or notes. */
export async function GET(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  if (!eventRegistrationsEnabled()) return json({ error: "NOT_FOUND" }, 404);
  const limit = checkPublicRateLimit(req, "registration-door-read");
  if (!limit.allowed) return rateLimitResponse(limit.resetAt);
  const { token } = await context.params;
  if (!isRegistrationToken(token)) return json({ error: "LINK_CLOSED" }, 404);
  const door = await openDoor(token);
  if ("error" in door) return json({ error: "REGISTRATION_READ_FAILED" }, 503);
  if ("closed" in door) return json({ error: "LINK_CLOSED" }, 404);
  const [info, rows] = await Promise.all([
    eventInfo(door.eventId),
    getServiceClient().from("event_registrations").select("id,code,name,kind,people,day_ids,contact,note,checked_in,created_at")
      .eq("event_id", door.eventId).order("name", { ascending: true }).limit(3000),
  ]);
  if ("error" in info || rows.error) return json({ error: "REGISTRATION_READ_FAILED" }, 503);
  if ("closed" in info) return json({ error: "LINK_CLOSED" }, 404);
  return json({ event: info.info, registrations: ((rows.data || []) as RegistrationRow[]).map((row) => toRegistration(row, false)) });
}

/** Marks a registration as entered (or not) on one day. */
export async function POST(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  if (!eventRegistrationsEnabled()) return json({ error: "NOT_FOUND" }, 404);
  const limit = checkPublicRateLimit(req, "registration-door-checkin");
  if (!limit.allowed) return rateLimitResponse(limit.resetAt);
  const { token } = await context.params;
  if (!isRegistrationToken(token)) return json({ error: "LINK_CLOSED" }, 404);
  let body: { registrationId?: unknown; day?: unknown; present?: unknown };
  try { body = await req.json(); } catch { return json({ error: "INVALID_REQUEST" }, 400); }
  if (typeof body?.registrationId !== "string" || !UUID.test(body.registrationId) || typeof body.day !== "string" || body.day.length > 64 || typeof body.present !== "boolean") return json({ error: "INVALID_REQUEST" }, 400);
  const { data, error } = await getServiceClient().rpc("set_event_registration_checkin", { p_door_token: token, p_registration: body.registrationId, p_day: body.day, p_present: body.present });
  if (error) {
    if (error.message === "REGISTRATION_CLOSED") return json({ error: "LINK_CLOSED" }, 404);
    if (error.message === "REGISTRATION_NOT_FOUND") return json({ error: "REGISTRATION_NOT_FOUND" }, 404);
    if (error.message === "INVALID_CHECKIN") return json({ error: "INVALID_CHECKIN" }, 400);
    logger.error("EVENT_REGISTRATION_CHECKIN_FAILED", { code: error.code });
    return json({ error: "CHECKIN_FAILED" }, 503);
  }
  return json({ checkin: data });
}
