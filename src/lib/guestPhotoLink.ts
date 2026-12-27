import { getServiceClient } from "@/lib/supabaseServer";

export type OpenPhotoLink =
  | { error: "PHOTO_LINK_READ_FAILED" }
  | { closed: true }
  | { eventId: string; eventName: string | null; eventType: string | null };

/** Resolves a guest-photo token to its event, or reports the link as closed. */
export async function openPhotoLink(token: string): Promise<OpenPhotoLink> {
  const db = getServiceClient();
  const link = await db.from("event_photo_links").select("event_id,enabled").eq("token", token).maybeSingle();
  if (link.error) return { error: "PHOTO_LINK_READ_FAILED" };
  if (!link.data || !link.data.enabled) return { closed: true };
  const event = await db.from("events").select("id,name,event_type").eq("id", link.data.event_id).maybeSingle();
  if (event.error || !event.data) return { closed: true };
  return { eventId: event.data.id as string, eventName: (event.data.name as string | null) || null, eventType: (event.data.event_type as string | null) || null };
}
