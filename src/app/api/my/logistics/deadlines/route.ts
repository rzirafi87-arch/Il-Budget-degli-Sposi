export const runtime = "nodejs";

import { apiSecurityErrorResponse, requireEventAccess } from "@/lib/apiSecurity";
import { logger } from "@/lib/logger";
import { getServiceClient } from "@/lib/supabaseServer";
import { DeadlinePlanError, parseDeadlinePlan, storedDeadlinePlan } from "@/features/logistics/deadlines";
import { storedShuttlePlan } from "@/features/logistics/shuttles";
import { NextRequest, NextResponse } from "next/server";

/**
 * Wedding schedule of the current event (public.event_logistics.deadlines), with what the
 * page needs to count the dates: wedding date, rite of the wedding card, shuttle runs.
 */
export async function GET(req: NextRequest) {
  try {
    const { currentEvent } = await requireEventAccess(req, "owner-or-partner");
    const db = getServiceClient();
    const [logistics, cards] = await Promise.all([
      db.from("event_logistics").select("deadlines,shuttles,updated_at").eq("event_id", currentEvent.eventId).maybeSingle(),
      db.from("wedding_cards").select("ceremony_type,wedding_date").eq("event_id", currentEvent.eventId).limit(1),
    ]);
    if (logistics.error) {
      logger.error("DEADLINES_READ_FAILED", { code: logistics.error.code });
      return NextResponse.json({ error: "DEADLINES_READ_FAILED" }, { status: 500 });
    }
    // A missing or unreadable wedding card simply means the rite is not chosen yet.
    const card = cards.error ? undefined : (cards.data?.[0] as { ceremony_type?: string | null; wedding_date?: string | null } | undefined);
    const cardRite = card?.ceremony_type ?? null;
    // The dashboard saves the date on the event; older weddings only have it on the wedding card.
    const date = currentEvent.date || card?.wedding_date || null;
    const shuttles = logistics.data ? storedShuttlePlan(logistics.data.shuttles) : null;
    return NextResponse.json({
      plan: logistics.data ? storedDeadlinePlan(logistics.data.deadlines) : null,
      updatedAt: logistics.data?.updated_at ?? null,
      cardRite,
      shuttleRuns: shuttles?.runs.length ?? 0,
      event: { id: currentEvent.eventId, type: currentEvent.eventType, date, name: currentEvent.name },
    });
  } catch (error) {
    return apiSecurityErrorResponse(error, "DEADLINES_READ_FAILED");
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
    const plan = parseDeadlinePlan((body as { plan?: unknown } | null)?.plan);
    const { data, error } = await getServiceClient()
      .from("event_logistics")
      .upsert({ event_id: currentEvent.eventId, deadlines: plan, updated_by: userId }, { onConflict: "event_id" })
      .select("updated_at")
      .single();
    if (error) {
      logger.error("DEADLINES_SAVE_FAILED", { code: error.code });
      return NextResponse.json({ error: "DEADLINES_SAVE_FAILED" }, { status: 500 });
    }
    return NextResponse.json({ plan, updatedAt: data?.updated_at ?? null });
  } catch (error) {
    if (error instanceof DeadlinePlanError) return NextResponse.json({ error: error.code }, { status: 400 });
    return apiSecurityErrorResponse(error, "DEADLINES_SAVE_FAILED");
  }
}
