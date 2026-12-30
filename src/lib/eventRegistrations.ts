import { randomBytes } from "node:crypto";
import { getServiceClient } from "@/lib/supabaseServer";
import { parseCelebrationPlan } from "@/features/events/celebrations/model";

/**
 * Registrations and entrance check-in for organised events (concert, fair, re-enactment, municipal
 * event, food festival). On a Preview deployment it follows the celebrations preview; on Production
 * it stays off until EVENT_REGISTRATIONS_PUBLIC=1 is set deliberately.
 */
export function eventRegistrationsEnabled() {
  if (process.env.EVENT_REGISTRATIONS_PUBLIC === "1") return true;
  return process.env.CELEBRATION_PREVIEW === "1" && process.env.VERCEL_ENV !== "production";
}

export const registrationEventTypes = ["concert", "fair", "historical-reenactment", "municipal-event", "food-festival"] as const;
export const registrationKinds = ["visitor", "exhibitor", "performer", "group", "other"] as const;
export type RegistrationKind = typeof registrationKinds[number];
export const acceptsRegistrations = (type: unknown) => (registrationEventTypes as readonly string[]).includes(String(type || "").toLowerCase());
export const newRegistrationToken = () => randomBytes(32).toString("base64url");
export const isRegistrationToken = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_-]{40,64}$/.test(value);
export const SINGLE_DAY = "event";

export type PublicDay = { id: string; date: string; open: string; close: string };
/** What anyone holding the sign-up link may see. Budget, notes, volunteers and income stay private. */
export type PublicRegistrationInfo = {
  eventType: string; eventName: string | null; celebrantName: string; eventDate: string | null; startTime: string;
  venue: string; address: string; replyContact: string; days: PublicDay[];
};

export async function eventInfo(eventId: string): Promise<{ error: true } | { closed: true } | { info: PublicRegistrationInfo }> {
  const db = getServiceClient();
  const event = await db.from("events").select("id,name,event_type,event_date").eq("id", eventId).maybeSingle();
  if (event.error) return { error: true };
  const type = String(event.data?.event_type || "").toLowerCase();
  if (!event.data || !acceptsRegistrations(type)) return { closed: true };
  const saved = await db.from("celebration_party_plans").select("plan").eq("event_id", eventId).maybeSingle();
  if (saved.error) return { error: true };
  const parsed = saved.data ? parseCelebrationPlan(saved.data.plan) : null;
  const plan = parsed && parsed.ok ? parsed.plan : null;
  return {
    info: {
      eventType: type,
      eventName: (event.data.name as string | null) || null,
      celebrantName: plan?.celebrantName || "",
      eventDate: plan?.eventDate || (event.data.event_date as string | null) || null,
      startTime: plan?.startTime || "",
      venue: plan?.venue || "",
      address: plan?.address || "",
      replyContact: plan?.replyContact || "",
      days: (plan?.details?.days || []).map((d) => ({ id: d.id, date: d.date, open: d.open, close: d.close })),
    },
  };
}

export type RegistrationPayload = { name: string; kind: RegistrationKind; people: number; days: string[]; contact: string; note: string };

/** Shape check before the database repeats every rule. */
export function parseRegistrationPayload(value: unknown): RegistrationPayload | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  if (Object.keys(input).sort().join(",") !== "contact,days,kind,name,note,people") return null;
  const { name, kind, people, days, contact, note } = input;
  if (typeof name !== "string" || !name.trim() || name.length > 120) return null;
  if (typeof kind !== "string" || !(registrationKinds as readonly string[]).includes(kind)) return null;
  if (!Number.isInteger(people) || (people as number) < 1 || (people as number) > 50) return null;
  if (!Array.isArray(days) || days.length > 31 || days.some((d) => typeof d !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(d)) || new Set(days).size !== days.length) return null;
  if (typeof contact !== "string" || contact.length > 120 || typeof note !== "string" || note.length > 300) return null;
  return { name: name.trim(), kind: kind as RegistrationKind, people: people as number, days: days as string[], contact: contact.trim(), note: note.trim() };
}

export type RegistrationRow = { id: string; code: string; name: string; kind: string; people: number; day_ids: string[]; contact: string; note: string; checked_in: string[]; created_at: string };
export const toRegistration = (row: RegistrationRow, withPrivate: boolean) => ({
  id: row.id, code: row.code, name: row.name, kind: row.kind, people: row.people, days: row.day_ids, checkedIn: row.checked_in,
  ...(withPrivate ? { contact: row.contact, note: row.note, createdAt: row.created_at } : {}),
});
