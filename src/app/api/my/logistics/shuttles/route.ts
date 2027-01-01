export const runtime = "nodejs";

import { apiSecurityErrorResponse, requireEventAccess } from "@/lib/apiSecurity";
import { logger } from "@/lib/logger";
import { getServiceClient } from "@/lib/supabaseServer";
import { ShuttlePlanError, parseShuttlePlan, storedShuttlePlan, withoutMissingGuests } from "@/features/logistics/shuttles";
import { NextRequest, NextResponse } from "next/server";

/** Guest shuttles of the current event (public.event_logistics.shuttles). */
export async function GET(req: NextRequest) {
  try {
    const { currentEvent } = await requireEventAccess(req, "owner-or-partner");
    const { data, error } = await getServiceClient()
      .from("event_logistics")
      .select("shuttles,updated_at")
      .eq("event_id", currentEvent.eventId)
      .maybeSingle();
    if (error) {
      logger.error("SHUTTLES_READ_FAILED", { code: error.code });
      return NextResponse.json({ error: "SHUTTLES_READ_FAILED" }, { status: 500 });
    }
    return NextResponse.json({
      plan: data ? storedShuttlePlan(data.shuttles) : null,
      updatedAt: data?.updated_at ?? null,
      event: { id: currentEvent.eventId, type: currentEvent.eventType, date: currentEvent.date, name: currentEvent.name },
    });
  } catch (error) {
    return apiSecurityErrorResponse(error, "SHUTTLES_READ_FAILED");
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { userId, currentEvent } = await requireEventAccess(req, "owner-or-partner");
    const expected = req.headers.get("X-Expected-Event-Id");
    if (expected && expected !== currentEvent.eventId) {
      return NextResponse.json({ error: "EVENT_CHANGED" }, { status: 409 });
    }
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
    }
    const parsed = parseShuttlePlan((body as { plan?: unknown } | null)?.plan);
    const db = getServiceClient();
    // Riders may only be guests of this event: anything else is dropped before saving.
    const { data: guests, error: guestError } = await db.from("guests").select("id").eq("event_id", currentEvent.eventId);
    if (guestError) {
      logger.error("SHUTTLES_GUESTS_READ_FAILED", { code: guestError.code });
      return NextResponse.json({ error: "SHUTTLES_SAVE_FAILED" }, { status: 500 });
    }
    const plan = withoutMissingGuests(parsed, (guests ?? []).map((g: { id: string }) => g.id));
    const { data, error } = await db
      .from("event_logistics")
      .upsert({ event_id: currentEvent.eventId, shuttles: plan, updated_by: userId }, { onConflict: "event_id" })
      .select("updated_at")
      .single();
    if (error) {
      logger.error("SHUTTLES_SAVE_FAILED", { code: error.code });
      return NextResponse.json({ error: "SHUTTLES_SAVE_FAILED" }, { status: 500 });
    }
    return NextResponse.json({ plan, updatedAt: data?.updated_at ?? null });
  } catch (error) {
    if (error instanceof ShuttlePlanError) return NextResponse.json({ error: error.code }, { status: 400 });
    return apiSecurityErrorResponse(error, "SHUTTLES_SAVE_FAILED");
  }
}
