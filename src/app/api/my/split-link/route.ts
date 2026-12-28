export const runtime = "nodejs";

import { isCelebrationType } from "@/features/events/celebrations/model";
import { financialErrorResponse, requireFinancialAccess } from "@/lib/financialAuthorization";
import { logger } from "@/lib/logger";
import { privateEventPreviewEnabled } from "@/lib/privateEventPreview";
import { newSplitToken } from "@/lib/splitLink";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const ACTIONS = new Set(["create", "rotate", "disable", "enable"]);
type Link = { token: string; enabled: boolean };

async function readLink(eventId: string) {
  return getServiceClient().from("celebration_split_links").select("token,enabled").eq("event_id", eventId).maybeSingle();
}

/** The organiser's group link for shared expenses of the current celebration. */
export async function GET(req: NextRequest) {
  if (!privateEventPreviewEnabled()) return json({ error: "NOT_FOUND" }, 404);
  try {
    const { currentEvent } = await requireFinancialAccess(req, "read");
    if (!isCelebrationType(currentEvent.eventType)) return json({ error: "EVENT_TYPE_MISMATCH" }, 409);
    if (req.nextUrl.searchParams.get("eventId") !== currentEvent.eventId) return json({ error: "EVENT_CHANGED" }, 409);
    const link = await readLink(currentEvent.eventId);
    if (link.error) return json({ error: "SPLIT_LINK_READ_FAILED" }, 503);
    return json({ eventId: currentEvent.eventId, link: (link.data as Link | null) ?? null });
  } catch (error) { return financialErrorResponse(error); }
}

export async function POST(req: NextRequest) {
  if (!privateEventPreviewEnabled()) return json({ error: "NOT_FOUND" }, 404);
  try {
    const { userId, currentEvent } = await requireFinancialAccess(req, "mutate");
    if (!isCelebrationType(currentEvent.eventType)) return json({ error: "EVENT_TYPE_MISMATCH" }, 409);
    let body: { eventId?: unknown; action?: unknown };
    try { body = await req.json(); } catch { return json({ error: "INVALID_REQUEST" }, 400); }
    if (body.eventId !== currentEvent.eventId) return json({ error: "EVENT_CHANGED" }, 409);
    if (typeof body.action !== "string" || !ACTIONS.has(body.action)) return json({ error: "INVALID_REQUEST" }, 400);
    const db = getServiceClient(), now = new Date().toISOString();
    const result = body.action === "create"
      ? await db.from("celebration_split_links").upsert({ event_id: currentEvent.eventId, token: newSplitToken(), enabled: true, created_by: userId, updated_at: now }, { onConflict: "event_id", ignoreDuplicates: true })
      : body.action === "rotate"
        ? await db.from("celebration_split_links").update({ token: newSplitToken(), enabled: true, updated_at: now }).eq("event_id", currentEvent.eventId)
        : await db.from("celebration_split_links").update({ enabled: body.action === "enable", updated_at: now }).eq("event_id", currentEvent.eventId);
    if (result.error) {
      logger.error("SPLIT_LINK_SAVE_FAILED", { code: result.error.code });
      return json({ error: "SPLIT_LINK_SAVE_FAILED" }, 503);
    }
    const link = await readLink(currentEvent.eventId);
    if (link.error || !link.data) return json({ error: "SPLIT_LINK_SAVE_FAILED" }, 503);
    return json({ eventId: currentEvent.eventId, link: link.data as Link });
  } catch (error) { return financialErrorResponse(error); }
}
