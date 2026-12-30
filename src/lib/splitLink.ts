import { randomBytes } from "node:crypto";
import { getServiceClient } from "@/lib/supabaseServer";

/** Group link for shared expenses: same token format as the guest-photo link. */
export function newSplitToken() {
  return randomBytes(32).toString("base64url");
}
export function isSplitToken(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{40,64}$/.test(value);
}

export type OpenSplitLink =
  | { error: "SPLIT_LINK_READ_FAILED" }
  | { closed: true }
  | { eventId: string; ownerId: string; eventName: string | null; eventType: string; currency: string };

/** Resolves a shared-expenses token to its event, or reports the link as closed. */
export async function openSplitLink(token: string): Promise<OpenSplitLink> {
  const db = getServiceClient();
  const link = await db.from("celebration_split_links").select("event_id,enabled").eq("token", token).maybeSingle();
  if (link.error) return { error: "SPLIT_LINK_READ_FAILED" };
  if (!link.data || !link.data.enabled) return { closed: true };
  const event = await db.from("events").select("id,name,event_type,owner_id,currency").eq("id", link.data.event_id).maybeSingle();
  if (event.error) return { error: "SPLIT_LINK_READ_FAILED" };
  if (!event.data || !event.data.owner_id) return { closed: true };
  return {
    eventId: event.data.id as string, ownerId: event.data.owner_id as string,
    eventName: (event.data.name as string | null) || null, eventType: String(event.data.event_type ?? ""),
    currency: (event.data.currency as string | null) || "EUR",
  };
}
