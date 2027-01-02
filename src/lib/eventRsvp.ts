import { createHash, randomBytes } from "node:crypto";
import { getServiceClient } from "@/lib/supabaseServer";
import { isCelebrationType, parseCelebrationPlan } from "@/features/events/celebrations/model";

/**
 * Server-side switch for the event page with online RSVP. On a Preview deployment it follows the
 * celebrations preview; on Production it stays off until EVENT_RSVP_PUBLIC=1 is set deliberately.
 */
export function eventRsvpEnabled() {
  if (process.env.EVENT_RSVP_PUBLIC === "1") return true;
  return process.env.CELEBRATION_PREVIEW === "1" && process.env.VERCEL_ENV !== "production";
}

export const newRsvpToken = () => randomBytes(32).toString("base64url");
export const isRsvpToken = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_-]{40,64}$/.test(value);
export const isEditKey = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
/** Only the hash of the guest's device key is stored. */
export const editHash = (key: string) => createHash("sha256").update(key).digest("hex");

/** The details a guest may see. Private notes, budget and event-specific details never leave the server. */
export type PublicEventInfo = {
  eventType: string;
  eventName: string | null;
  celebrantName: string;
  eventDate: string | null;
  startTime: string;
  venue: string;
  address: string;
  replyBy: string | null;
  replyContact: string;
  theme: string;
  programme: { title: string; at: string }[];
  ceremony: boolean;
  /** Seats are taken: a new "yes" goes on the waiting list. Counts are never shown to guests. */
  waitlistOpen: boolean;
};

export type OpenRsvpLink = { error: "RSVP_READ_FAILED" } | { closed: true } | { eventId: string; info: PublicEventInfo };

export async function openRsvpLink(token: string): Promise<OpenRsvpLink> {
  const db = getServiceClient();
  const link = await db.from("event_rsvp_links").select("event_id,enabled,capacity").eq("token", token).maybeSingle();
  if (link.error) return { error: "RSVP_READ_FAILED" };
  if (!link.data || !link.data.enabled) return { closed: true };
  const event = await db.from("events").select("id,name,event_type,event_date").eq("id", link.data.event_id).maybeSingle();
  if (event.error) return { error: "RSVP_READ_FAILED" };
  const type = String(event.data?.event_type || "").toLowerCase();
  if (!event.data || type === "proposal") return { closed: true };
  let plan = null;
  if (isCelebrationType(type)) {
    const saved = await db.from("celebration_party_plans").select("plan").eq("event_id", event.data.id).maybeSingle();
    if (saved.error) return { error: "RSVP_READ_FAILED" };
    const parsed = saved.data ? parseCelebrationPlan(saved.data.plan) : null;
    plan = parsed && parsed.ok ? parsed.plan : null;
  }
  let waitlistOpen = false;
  const capacity = link.data.capacity as number | null | undefined;
  if (typeof capacity === "number") {
    const replies = await db.from("event_rsvp_responses").select("adults,children,waitlisted")
      .eq("event_id", event.data.id).eq("attending", true).limit(2000);
    if (replies.error) return { error: "RSVP_READ_FAILED" };
    const rows = (replies.data || []) as { adults: number; children: number; waitlisted: boolean }[];
    const taken = rows.filter((r) => !r.waitlisted).reduce((n, r) => n + r.adults + r.children, 0);
    waitlistOpen = taken >= capacity || rows.some((r) => r.waitlisted);
  }
  return {
    eventId: event.data.id as string,
    info: {
      eventType: type,
      eventName: (event.data.name as string | null) || null,
      celebrantName: plan?.celebrantName || "",
      eventDate: plan?.eventDate || (event.data.event_date as string | null) || null,
      startTime: plan?.startTime || "",
      venue: plan?.venue || "",
      address: plan?.address || "",
      replyBy: plan?.replyBy || null,
      replyContact: plan?.replyContact || "",
      theme: plan?.theme || "",
      programme: (plan?.programme || []).map((item) => ({ title: item.title, at: item.at })),
      ceremony: ["graduation", "communion", "confirmation", "baptism"].includes(type),
      waitlistOpen,
    },
  };
}

export type RsvpPayload = { name: string; attending: boolean; ceremonyAttending?: boolean | null; adults: number; children: number; dietary: string; message: string };

/** Shape check before the database repeats every rule. */
export function parseRsvpPayload(value: unknown): RsvpPayload | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  const allowed = new Set(["name", "attending", "ceremonyAttending", "adults", "children", "dietary", "message"]);
  if (Object.keys(input).some((key) => !allowed.has(key))) return null;
  const { name, attending, ceremonyAttending, adults, children, dietary, message } = input;
  if (typeof name !== "string" || !name.trim() || name.length > 120) return null;
  if (typeof attending !== "boolean") return null;
  if (ceremonyAttending !== undefined && ceremonyAttending !== null && typeof ceremonyAttending !== "boolean") return null;
  if (!Number.isInteger(adults) || !Number.isInteger(children)) return null;
  if ((adults as number) < 0 || (adults as number) > 20 || (children as number) < 0 || (children as number) > 20) return null;
  if (attending ? (adults as number) < 1 : (adults as number) !== 0 || (children as number) !== 0) return null;
  if (typeof dietary !== "string" || dietary.length > 300 || typeof message !== "string" || message.length > 500) return null;
  const payload: RsvpPayload = { name: name.trim(), attending, adults: adults as number, children: children as number, dietary, message };
  if (ceremonyAttending !== undefined) payload.ceremonyAttending = ceremonyAttending as boolean | null;
  return payload;
}
