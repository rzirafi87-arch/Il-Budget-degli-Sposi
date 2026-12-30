export const runtime = "nodejs";

import { bestOption, guestUpdatesEnabled, MAX_ANNOUNCEMENTS, parsePollAnswers, tallyVotes, type PollOption } from "@/lib/eventGuestUpdates";
import { editHash, isEditKey, isRsvpToken } from "@/lib/eventRsvp";
import { logger } from "@/lib/logger";
import { checkPublicRateLimit, rateLimitResponse } from "@/lib/publicApiGuard";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** The event behind an open guest link, or null when the link is closed or the event is a secret. */
async function openEvent(token: string): Promise<{ eventId: string } | null | "error"> {
  const db = getServiceClient();
  const link = await db.from("event_rsvp_links").select("event_id,enabled").eq("token", token).maybeSingle();
  if (link.error) return "error";
  if (!link.data || !link.data.enabled) return null;
  const event = await db.from("events").select("id,event_type").eq("id", link.data.event_id).maybeSingle();
  if (event.error) return "error";
  if (!event.data || String(event.data.event_type || "").toLowerCase() === "proposal") return null;
  return { eventId: event.data.id as string };
}

/** Messages from the organisers and the date poll with counts. Guests never see who voted what. */
export async function GET(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  if (!guestUpdatesEnabled()) return json({ error: "NOT_FOUND" }, 404);
  const limit = checkPublicRateLimit(req, "rsvp-updates-read");
  if (!limit.allowed) return rateLimitResponse(limit.resetAt);
  const { token } = await context.params;
  if (!isRsvpToken(token)) return json({ error: "LINK_CLOSED" }, 404);
  const open = await openEvent(token);
  if (open === "error") return json({ error: "UPDATES_READ_FAILED" }, 503);
  if (!open) return json({ error: "LINK_CLOSED" }, 404);
  const db = getServiceClient();
  const [messages, poll, votes] = await Promise.all([
    db.from("event_announcements").select("id,body,created_at").eq("event_id", open.eventId).order("created_at", { ascending: false }).limit(MAX_ANNOUNCEMENTS),
    db.from("event_date_polls").select("options,open,chosen_option").eq("event_id", open.eventId).maybeSingle(),
    db.from("event_date_poll_votes").select("answers").eq("event_id", open.eventId).limit(500),
  ]);
  if (messages.error || poll.error || votes.error) return json({ error: "UPDATES_READ_FAILED" }, 503);
  const options = (poll.data?.options || []) as PollOption[];
  const tally = tallyVotes(options, (votes.data || []) as { answers: unknown }[]);
  return json({
    announcements: ((messages.data || []) as { id: string; body: string; created_at: string }[]).map((m) => ({ id: m.id, body: m.body, createdAt: m.created_at })),
    poll: poll.data ? { options, open: poll.data.open, chosenOption: poll.data.chosen_option, tally, voters: (votes.data || []).length, best: bestOption(options, tally) } : null,
  });
}

/** A guest's vote on the dates, new or changed from the same device. */
export async function POST(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  if (!guestUpdatesEnabled()) return json({ error: "NOT_FOUND" }, 404);
  const limit = checkPublicRateLimit(req, "rsvp-vote");
  if (!limit.allowed) return rateLimitResponse(limit.resetAt);
  const { token } = await context.params;
  if (!isRsvpToken(token)) return json({ error: "LINK_CLOSED" }, 404);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "INVALID_REQUEST" }, 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "INVALID_REQUEST" }, 400);
  const { voteId, editKey, name, answers } = body;
  if (!isEditKey(editKey) || (voteId !== null && (typeof voteId !== "string" || !UUID.test(voteId)))) return json({ error: "INVALID_REQUEST" }, 400);
  if (typeof name !== "string" || !name.trim() || name.length > 120) return json({ error: "INVALID_VOTE" }, 400);
  // Shape check only; the database checks the options of the open poll again.
  const shaped = answers && typeof answers === "object" && !Array.isArray(answers)
    ? parsePollAnswers(answers, Object.keys(answers as object).map((id) => ({ id, date: "", time: "" })))
    : null;
  if (!shaped) return json({ error: "INVALID_VOTE" }, 400);
  const { data, error } = await getServiceClient().rpc("submit_event_date_vote", {
    p_token: token, p_vote: voteId, p_edit_hash: editHash(editKey), p_name: name.trim(), p_answers: shaped,
  });
  if (error) {
    if (error.message === "RSVP_LINK_CLOSED") return json({ error: "LINK_CLOSED" }, 404);
    if (error.message === "DATE_POLL_CLOSED") return json({ error: "POLL_CLOSED" }, 409);
    if (error.message === "DATE_POLL_LIMIT_REACHED") return json({ error: "POLL_LIMIT_REACHED" }, 409);
    if (error.message === "DATE_VOTE_UNAVAILABLE") return json({ error: "VOTE_UNAVAILABLE" }, 409);
    if (error.message === "INVALID_VOTE") return json({ error: "INVALID_VOTE" }, 400);
    logger.error("EVENT_DATE_VOTE_SAVE_FAILED", { code: error.code });
    return json({ error: "VOTE_SAVE_FAILED" }, 503);
  }
  return json({ vote: data });
}
