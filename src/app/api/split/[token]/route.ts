export const runtime = "nodejs";

import { isCelebrationType, parseCelebrationPlan, emptyCelebrationPlan, type CelebrationType } from "@/features/events/celebrations/model";
import { validSplit } from "@/features/events/celebrations/split";
import { logger } from "@/lib/logger";
import { privateEventPreviewEnabled } from "@/lib/privateEventPreview";
import { checkPublicRateLimit, rateLimitResponse } from "@/lib/publicApiGuard";
import { isSplitToken, openSplitLink } from "@/lib/splitLink";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
const kind = (value: string) => (value === "BIRTHDAY" ? "birthday" : value === "FIFTY" ? "fifty" : value);

/** Opens the link and the celebration plan behind it; friends only ever receive the shared expenses. */
async function load(token: string) {
  const link = await openSplitLink(token);
  if ("error" in link) return { ok: false as const, response: json({ error: link.error }, 503) };
  if ("closed" in link) return { ok: false as const, response: json({ error: "LINK_CLOSED" }, 404) };
  const eventType = kind(link.eventType);
  if (!isCelebrationType(eventType)) return { ok: false as const, response: json({ error: "LINK_CLOSED" }, 404) };
  const { data, error } = await getServiceClient().from("celebration_party_plans").select("revision,plan").eq("event_id", link.eventId).maybeSingle();
  if (error) return { ok: false as const, response: json({ error: "SPLIT_READ_FAILED" }, 503) };
  const parsed = parseCelebrationPlan(data?.plan ?? emptyCelebrationPlan(eventType as CelebrationType));
  if (!parsed.ok || parsed.plan.eventType !== eventType) return { ok: false as const, response: json({ error: "SPLIT_READ_FAILED" }, 503) };
  return { ok: true as const, link, plan: parsed.plan, revision: (data?.revision as number | undefined) ?? 0 };
}

export async function GET(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  if (!privateEventPreviewEnabled()) return json({ error: "NOT_FOUND" }, 404);
  const limit = checkPublicRateLimit(req, "split-read");
  if (!limit.allowed) return rateLimitResponse(limit.resetAt);
  const { token } = await context.params;
  if (!isSplitToken(token)) return json({ error: "LINK_CLOSED" }, 404);
  const opened = await load(token);
  if (!opened.ok) return opened.response;
  const { link, plan, revision } = opened;
  return json({
    eventName: plan.celebrantName.trim() || link.eventName, eventType: plan.eventType, currency: link.currency,
    revision, split: plan.details?.split ?? { people: [], expenses: [], transfers: [] },
  });
}

export async function PUT(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  if (!privateEventPreviewEnabled()) return json({ error: "NOT_FOUND" }, 404);
  const limit = checkPublicRateLimit(req, "split-save");
  if (!limit.allowed) return rateLimitResponse(limit.resetAt);
  const { token } = await context.params;
  if (!isSplitToken(token)) return json({ error: "LINK_CLOSED" }, 404);
  const raw = await req.text();
  if (new TextEncoder().encode(raw).length > 45000) return json({ error: "PAYLOAD_TOO_LARGE" }, 413);
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return json({ error: "INVALID_JSON" }, 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "INVALID_REQUEST" }, 400);
  const input = body as Record<string, unknown>;
  if (Object.keys(input).sort().join(",") !== "revision,split" || !Number.isSafeInteger(input.revision) || (input.revision as number) < 0 || (input.revision as number) >= 2147483647) return json({ error: "INVALID_REQUEST" }, 400);
  if (!validSplit(input.split)) return json({ error: "SPLIT_INVALID" }, 400);
  const opened = await load(token);
  if (!opened.ok) return opened.response;
  const { link, plan, revision } = opened;
  if (input.revision !== revision) return json({ error: "SPLIT_CONFLICT" }, 409);
  // Only the shared expenses change; the rest of the plan is the one already saved.
  const next = parseCelebrationPlan({ ...plan, details: { ...(plan.details ?? {}), split: input.split } });
  if (!next.ok) return json({ error: "SPLIT_INVALID" }, 400);
  const { data, error } = await getServiceClient().rpc("save_celebration_party_plan", {
    p_event_id: link.eventId, p_actor_id: link.ownerId, p_revision: revision, p_plan: next.plan,
  });
  if (error) {
    if (error.message === "CELEBRATION_PLAN_CONFLICT") return json({ error: "SPLIT_CONFLICT" }, 409);
    logger.error("SPLIT_SAVE_FAILED", { code: error.code });
    return json({ error: "SPLIT_SAVE_FAILED" }, 503);
  }
  if (!Number.isSafeInteger(data) || (data as number) < 1) return json({ error: "SPLIT_SAVE_FAILED" }, 503);
  return json({ revision: data, split: next.plan.details?.split });
}
