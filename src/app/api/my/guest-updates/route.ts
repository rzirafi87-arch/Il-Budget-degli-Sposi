export const runtime = "nodejs";

import { apiSecurityErrorResponse, requireEventAccess } from "@/lib/apiSecurity";
import { bestOption, cleanAnnouncement, guestUpdatesEnabled, isOptionId, MAX_ANNOUNCEMENTS, parsePollOptions, tallyVotes, type PollOption } from "@/lib/eventGuestUpdates";
import { logger } from "@/lib/logger";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const ACTIONS = new Set(["announce", "deleteAnnouncement", "savePoll", "closePoll", "reopenPoll", "deletePoll"]);

async function state(eventId: string) {
  const db = getServiceClient();
  const [link, messages, poll, votes] = await Promise.all([
    db.from("event_rsvp_links").select("token,enabled").eq("event_id", eventId).maybeSingle(),
    db.from("event_announcements").select("id,body,created_at").eq("event_id", eventId).order("created_at", { ascending: false }).limit(MAX_ANNOUNCEMENTS),
    db.from("event_date_polls").select("options,open,chosen_option").eq("event_id", eventId).maybeSingle(),
    db.from("event_date_poll_votes").select("id,name,answers,updated_at").eq("event_id", eventId).order("updated_at", { ascending: false }).limit(500),
  ]);
  if (link.error || messages.error || poll.error || votes.error) return null;
  const options = (poll.data?.options || []) as PollOption[];
  const rows = (votes.data || []) as { id: string; name: string; answers: Record<string, string>; updated_at: string }[];
  const tally = tallyVotes(options, rows);
  return {
    eventId,
    link: link.data ? { token: link.data.token as string, enabled: link.data.enabled as boolean } : null,
    announcements: ((messages.data || []) as { id: string; body: string; created_at: string }[]).map((m) => ({ id: m.id, body: m.body, createdAt: m.created_at })),
    poll: poll.data ? {
      options, open: poll.data.open as boolean, chosenOption: poll.data.chosen_option as string | null, tally, best: bestOption(options, tally),
      votes: rows.map((v) => ({ id: v.id, name: v.name, answers: v.answers, updatedAt: v.updated_at })),
    } : null,
  };
}

export async function GET(req: NextRequest) {
  if (!guestUpdatesEnabled()) return json({ error: "NOT_FOUND" }, 404);
  try {
    const { currentEvent } = await requireEventAccess(req, "owner-or-partner");
    if (req.nextUrl.searchParams.get("eventId") !== currentEvent.eventId) return json({ error: "EVENT_CHANGED" }, 409);
    if (String(currentEvent.eventType || "").toLowerCase() === "proposal") return json({ error: "NOT_FOUND" }, 404);
    const result = await state(currentEvent.eventId);
    return result ? json(result) : json({ error: "UPDATES_READ_FAILED" }, 503);
  } catch (error) {
    return apiSecurityErrorResponse(error, "UPDATES_READ_FAILED");
  }
}

export async function POST(req: NextRequest) {
  if (!guestUpdatesEnabled()) return json({ error: "NOT_FOUND" }, 404);
  try {
    const { userId, currentEvent } = await requireEventAccess(req, "owner-or-partner");
    let body: Record<string, unknown>;
    try { body = await req.json(); } catch { return json({ error: "INVALID_REQUEST" }, 400); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "INVALID_REQUEST" }, 400);
    if (body.eventId !== currentEvent.eventId) return json({ error: "EVENT_CHANGED" }, 409);
    if (typeof body.action !== "string" || !ACTIONS.has(body.action)) return json({ error: "INVALID_REQUEST" }, 400);
    if (String(currentEvent.eventType || "").toLowerCase() === "proposal") return json({ error: "NOT_FOUND" }, 404);
    const eventId = currentEvent.eventId;
    const db = getServiceClient();
    const now = new Date().toISOString();
    let result: { error: { code?: string } | null };

    if (body.action === "announce") {
      const text = cleanAnnouncement(body.body);
      if (!text) return json({ error: "INVALID_MESSAGE" }, 400);
      const count = await db.from("event_announcements").select("id", { count: "exact", head: true }).eq("event_id", eventId);
      if (count.error) return json({ error: "UPDATES_SAVE_FAILED" }, 503);
      if ((count.count || 0) >= MAX_ANNOUNCEMENTS) return json({ error: "TOO_MANY_MESSAGES" }, 409);
      result = await db.from("event_announcements").insert({ event_id: eventId, body: text, created_by: userId });
    } else if (body.action === "deleteAnnouncement") {
      if (typeof body.id !== "string" || !UUID.test(body.id)) return json({ error: "INVALID_REQUEST" }, 400);
      result = await db.from("event_announcements").delete().eq("event_id", eventId).eq("id", body.id);
    } else if (body.action === "savePoll") {
      const options = parsePollOptions(body.options);
      if (!options) return json({ error: "INVALID_POLL" }, 400);
      // Saving the dates again reopens the poll; answers to removed dates are simply not counted.
      result = await db.from("event_date_polls").upsert(
        { event_id: eventId, options, open: true, chosen_option: null, created_by: userId, updated_at: now },
        { onConflict: "event_id" },
      );
    } else if (body.action === "closePoll") {
      const chosen = body.chosenOption ?? null;
      if (chosen !== null && !isOptionId(chosen)) return json({ error: "INVALID_REQUEST" }, 400);
      if (chosen !== null) {
        const poll = await db.from("event_date_polls").select("options").eq("event_id", eventId).maybeSingle();
        if (poll.error) return json({ error: "UPDATES_SAVE_FAILED" }, 503);
        if (!poll.data || !((poll.data.options || []) as PollOption[]).some((o) => o.id === chosen)) return json({ error: "INVALID_REQUEST" }, 400);
      }
      result = await db.from("event_date_polls").update({ open: false, chosen_option: chosen, updated_at: now }).eq("event_id", eventId);
    } else if (body.action === "reopenPoll") {
      result = await db.from("event_date_polls").update({ open: true, chosen_option: null, updated_at: now }).eq("event_id", eventId);
    } else {
      result = await db.from("event_date_polls").delete().eq("event_id", eventId);
    }
    if (result.error) {
      logger.error("EVENT_GUEST_UPDATES_SAVE_FAILED", { code: result.error.code });
      return json({ error: "UPDATES_SAVE_FAILED" }, 503);
    }
    const next = await state(eventId);
    return next ? json(next) : json({ error: "UPDATES_SAVE_FAILED" }, 503);
  } catch (error) {
    return apiSecurityErrorResponse(error, "UPDATES_SAVE_FAILED");
  }
}
