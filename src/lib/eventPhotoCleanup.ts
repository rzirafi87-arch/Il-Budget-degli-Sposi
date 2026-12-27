import { PHOTO_BUCKET } from "@/lib/guestPhotos";
import { getServiceClient } from "@/lib/supabaseServer";

const MISSING_TABLE = new Set(["PGRST205", "42P01"]);

/**
 * Removes every guest photo of an event before the event itself is deleted.
 * The link is paused first so no new upload starts; files go before rows, so a failure
 * leaves at worst a row without a file, and the database guard blocks the event delete
 * until a retry finishes the job. Returns false when work remains (the caller retries).
 */
export async function cleanupEventPhotos(eventId: string): Promise<boolean> {
  const db = getServiceClient();
  const paused = await db.from("event_photo_links").update({ enabled: false, updated_at: new Date().toISOString() }).eq("event_id", eventId);
  if (paused.error) {
    // A database without the guest-photo tables (an environment where the feature was never
    // installed) has nothing to clean; any other error means work may remain.
    return MISSING_TABLE.has(String(paused.error.code));
  }
  const bucket = db.storage.from(PHOTO_BUCKET);

  for (let round = 0; round < 10; round++) {
    const listed = await bucket.list(eventId, { limit: 1000, sortBy: { column: "name", order: "asc" } });
    if (listed.error || !listed.data) return false;
    const paths = listed.data
      .filter((object) => object.id && object.name && !object.name.includes("/"))
      .map((object) => `${eventId}/${object.name}`);
    if (paths.length === 0) break;
    if ((await bucket.remove(paths)).error) return false;
    if (listed.data.length < 1000) break;
  }

  const rows = await db.from("event_photos").delete().eq("event_id", eventId);
  if (rows.error) return false;
  const left = await bucket.list(eventId, { limit: 1 });
  return !left.error && (left.data || []).filter((object) => object.id).length === 0;
}
