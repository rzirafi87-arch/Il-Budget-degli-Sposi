export const runtime = "nodejs";

import { apiSecurityErrorResponse, requireEventAccess } from "@/lib/apiSecurity";
import { logger } from "@/lib/logger";
import { getServiceClient } from "@/lib/supabaseServer";
import { HoneymoonPlanError, parseHoneymoonPlan, storedHoneymoonPlan } from "@/features/honeymoon/model";
import { NextRequest, NextResponse } from "next/server";

/** Honeymoon plan of the current event (one row per event in public.honeymoon_plans). */
export async function GET(req: NextRequest) {
  try {
    const { currentEvent } = await requireEventAccess(req, "owner-or-partner");
    const { data, error } = await getServiceClient()
      .from("honeymoon_plans")
      .select("plan,updated_at")
      .eq("event_id", currentEvent.eventId)
      .maybeSingle();
    if (error) {
      logger.error("HONEYMOON_READ_FAILED", { code: error.code });
      return NextResponse.json({ error: "HONEYMOON_READ_FAILED" }, { status: 500 });
    }
    return NextResponse.json({
      plan: data ? storedHoneymoonPlan(data.plan) : null,
      updatedAt: data?.updated_at ?? null,
      event: { id: currentEvent.eventId, type: currentEvent.eventType, date: currentEvent.date, name: currentEvent.name },
    });
  } catch (error) {
    return apiSecurityErrorResponse(error, "HONEYMOON_READ_FAILED");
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
    const plan = parseHoneymoonPlan((body as { plan?: unknown } | null)?.plan);
    const { data, error } = await getServiceClient()
      .from("honeymoon_plans")
      .upsert({ event_id: currentEvent.eventId, plan, updated_by: userId }, { onConflict: "event_id" })
      .select("updated_at")
      .single();
    if (error) {
      logger.error("HONEYMOON_SAVE_FAILED", { code: error.code });
      return NextResponse.json({ error: "HONEYMOON_SAVE_FAILED" }, { status: 500 });
    }
    return NextResponse.json({ plan, updatedAt: data?.updated_at ?? null });
  } catch (error) {
    if (error instanceof HoneymoonPlanError) return NextResponse.json({ error: error.code }, { status: 400 });
    return apiSecurityErrorResponse(error, "HONEYMOON_SAVE_FAILED");
  }
}
