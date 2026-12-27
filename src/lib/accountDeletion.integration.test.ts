/**
 * Real-stack check of account deletion (CI: account-deletion-isolated.yml).
 * A disposable user owns a celebration with an expense, a guest, a photo link,
 * a guest photo with its file and a like; everything must disappear, files included.
 */
import { createClient } from "@supabase/supabase-js";
import { deleteAccountData } from "@/lib/accountDeletion";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const db = createClient(url, key, { auth: { persistSession: false } });
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1, 0xff, 0xd9]);

async function makeUser(email: string) {
  const { data, error } = await db.auth.admin.createUser({ email, password: `Pw-${Date.now()}-x9!`, email_confirm: true });
  if (error || !data.user) throw error ?? new Error("no user");
  return data.user.id;
}

describe("account deletion on a real stack", () => {
  it("removes celebrations, photos with their files, likes and the login", async () => {
    const userId = await makeUser(`delete-me-${Date.now()}@example.com`);
    const otherId = await makeUser(`stays-${Date.now()}@example.com`);

    const event = await db.from("events").insert({ owner_id: userId, name: "Festa da cancellare", event_type: "wedding" }).select("id").single();
    expect(event.error).toBeNull();
    const eventId = event.data!.id as string;
    expect((await db.from("expenses").insert({ event_id: eventId, description: "Torta", amount: 10 })).error).toBeNull();
    expect((await db.from("guests").insert({ event_id: eventId, name: "Ospite", guest_type: "common" })).error).toBeNull();
    expect((await db.from("event_photo_links").insert({ event_id: eventId, token: "t".repeat(43), created_by: userId })).error).toBeNull();
    const path = `${eventId}/${crypto.randomUUID()}.jpg`;
    expect((await db.storage.from("event-photos").upload(path, JPEG, { contentType: "image/jpeg" })).error).toBeNull();
    const photo = await db.from("event_photos").insert({ event_id: eventId, object_path: path, mime_type: "image/jpeg", file_size: JPEG.length, visibility: "public" }).select("id").single();
    expect(photo.error).toBeNull();
    expect((await db.from("event_photo_likes").insert({ photo_id: photo.data!.id, user_id: userId })).error).toBeNull();
    expect((await db.from("account_deletion_requests").insert({ user_id: userId, status: "pending", scheduled_for: new Date(Date.now() - 1000).toISOString() })).error).toBeNull();

    await expect(deleteAccountData(userId)).resolves.toBe("deleted");

    expect((await db.auth.admin.getUserById(userId)).data.user).toBeNull();
    expect((await db.auth.admin.getUserById(otherId)).data.user?.id).toBe(otherId);
    expect((await db.from("events").select("id").eq("id", eventId)).data).toEqual([]);
    expect((await db.from("expenses").select("id").eq("event_id", eventId)).data).toEqual([]);
    expect((await db.from("event_photos").select("id").eq("event_id", eventId)).data).toEqual([]);
    expect((await db.from("event_photo_likes").select("photo_id").eq("user_id", userId)).data).toEqual([]);
    expect((await db.from("account_deletion_requests").select("user_id").eq("user_id", userId)).data).toEqual([]);
    expect((await db.storage.from("event-photos").list(eventId)).data).toEqual([]);
  });

  it("keeps an account whose celebration is shared with an active partner", async () => {
    const ownerId = await makeUser(`owner-${Date.now()}@example.com`);
    const partnerId = await makeUser(`partner-${Date.now()}@example.com`);
    const event = await db.from("events").insert({ owner_id: ownerId, name: "Festa condivisa", event_type: "wedding" }).select("id").single();
    expect(event.error).toBeNull();
    expect((await db.from("event_members").insert({ event_id: event.data!.id, user_id: partnerId, role: "partner", status: "active" })).error).toBeNull();

    await expect(deleteAccountData(ownerId)).resolves.toBe("shared_event");
    expect((await db.auth.admin.getUserById(ownerId)).data.user?.id).toBe(ownerId);
    expect((await db.from("events").select("id").eq("id", event.data!.id)).data).toHaveLength(1);
  });
});
