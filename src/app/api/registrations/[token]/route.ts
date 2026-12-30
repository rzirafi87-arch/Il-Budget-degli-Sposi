export const runtime = "nodejs";

import { eventInfo, eventRegistrationsEnabled, isRegistrationToken, parseRegistrationPayload } from "@/lib/eventRegistrations";
import { logger } from "@/lib/logger";
import { checkPublicRateLimit, rateLimitResponse } from "@/lib/publicApiGuard";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

/** Public details of the event and its days, for people holding the sign-up link. */
export async function GET(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  if (!eventRegistrationsEnabled()) return json({ error: "NOT_FOUND" }, 404);
  const limit = checkPublicRateLimit(req, "registration-read");
  if (!limit.allowed) return rateLimitResponse(limit.resetAt);
  const { token } = await context.params;
  if (!isRegistrationToken(token)) return json({ error: "LINK_CLOSED" }, 404);
  const link = await getServiceClient().from("event_registration_links").select("event_id,enabled").eq("token", token).maybeSingle();
  if (link.error) return json({ error: "REGISTRATION_READ_FAILED" }, 503);
  if (!link.data || !link.data.enabled) return json({ error: "LINK_CLOSED" }, 404);
  const result = await eventInfo(link.data.event_id as string);
  if ("error" in result) return json({ error: "REGISTRATION_READ_FAILED" }, 503);
  if ("closed" in result) return json({ error: "LINK_CLOSED" }, 404);
  return json({ event: result.info });
}

/** A new sign-up. The answer carries the code to show at the entrance. */
export async function POST(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  if (!eventRegistrationsEnabled()) return json({ error: "NOT_FOUND" }, 404);
  const limit = checkPublicRateLimit(req, "registration-submit");
  if (!limit.allowed) return rateLimitResponse(limit.resetAt);
  const { token } = await context.params;
  if (!isRegistrationToken(token)) return json({ error: "LINK_CLOSED" }, 404);
  let body: unknown;
  try { body = await req.json(); } catch { return json({ error: "INVALID_REQUEST" }, 400); }
  const payload = parseRegistrationPayload((body as { registration?: unknown } | null)?.registration);
  if (!payload) return json({ error: "INVALID_REGISTRATION" }, 400);
  const { data, error } = await getServiceClient().rpc("submit_event_registration", { p_token: token, p_payload: payload });
  if (error) {
    if (error.message === "REGISTRATION_CLOSED") return json({ error: "LINK_CLOSED" }, 404);
    if (error.message === "REGISTRATION_LIMIT_REACHED") return json({ error: "REGISTRATION_LIMIT_REACHED" }, 409);
    if (error.message === "INVALID_REGISTRATION") return json({ error: "INVALID_REGISTRATION" }, 400);
    logger.error("EVENT_REGISTRATION_SAVE_FAILED", { code: error.code });
    return json({ error: "REGISTRATION_SAVE_FAILED" }, 503);
  }
  return json({ registration: data });
}
