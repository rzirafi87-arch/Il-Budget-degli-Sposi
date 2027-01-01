import { cleanupEventDocuments } from "@/lib/eventDocumentCleanup";
import { cleanupEventPhotos } from "@/lib/eventPhotoCleanup";
import { cleanupShowcasePhotos } from "@/lib/catalogShowcase";
import { cleanupGalleryMedia } from "@/lib/catalogGallery";
import { getServiceClient } from "@/lib/supabaseServer";

export type AccountDeletionResult = "deleted" | "shared_event" | "pending";

// Catalog submissions keep the record but lose the link to the person.
const DETACH_SUBMITTER = ["musica_cerimonia", "musica_ricevimento", "wedding_planners"] as const;
const missingTable = (code?: string) => code === "PGRST205" || code === "42P01";

/**
 * Deletes a person's account and everything that belongs only to them:
 * their celebrations (expenses, guests, documents and guest photos with their files),
 * then the login itself; profile, favourites, memberships and likes go with it.
 * A celebration shared with an active partner is never deleted here: the request
 * stays pending for a person to decide. Every step can be retried.
 */
export async function deleteAccountData(userId: string): Promise<AccountDeletionResult> {
  const db = getServiceClient();
  const owned = await db.from("events").select("id").eq("owner_id", userId);
  if (owned.error || !owned.data) return "pending";
  const eventIds = owned.data.map((row: { id: string }) => row.id);

  if (eventIds.length) {
    const partners = await db.from("event_members").select("event_id").in("event_id", eventIds)
      .neq("user_id", userId).eq("status", "active").limit(1);
    if (partners.error) return "pending";
    if (partners.data?.length) return "shared_event";
  }

  for (const eventId of eventIds) {
    if (!await cleanupEventDocuments(eventId, userId)) return "pending";
    if (!await cleanupEventPhotos(eventId)) return "pending";
    const removed = await db.from("events").delete().eq("id", eventId).eq("owner_id", userId);
    if (removed.error) return "pending";
  }

  for (const table of DETACH_SUBMITTER) {
    const detached = await db.from(table).update({ submitted_by: null }).eq("submitted_by", userId);
    if (detached.error && !missingTable(detached.error.code)) return "pending";
  }

  // Carousel photos of a supplier's listings: rows and files.
  if (!await cleanupShowcasePhotos(userId)) return "pending";
  // Gallery photos and video links of those listings.
  if (!await cleanupGalleryMedia(userId)) return "pending";

  const { error } = await db.auth.admin.deleteUser(userId);
  if (error && error.status !== 404) return "pending";
  return "deleted";
}
