import { authErrorResponse, requireUser } from "@/lib/apiAuth";
import { requireServerCurrentEvent } from "@/lib/currentEvent";
import { isEventOwnerForUser } from "@/lib/eventOwnership";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  let userId: string;
  try {
    ({ userId } = await requireUser(req));
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    throw error;
  }
  const { eventId } = await requireServerCurrentEvent(userId);
  if (!(await isEventOwnerForUser(eventId, userId))) {
    return NextResponse.json({ error: "OWNER_REQUIRED" }, { status: 403 });
  }
  const { id } = await context.params;
  const { data, error } = await getServiceClient().from("event_members")
    .update({ status: "revoked", updated_at: new Date().toISOString() })
    .eq("id", id).eq("event_id", eventId).in("role", ["partner", "organizer"])
    .select("id").maybeSingle();
  if (error) return NextResponse.json({ error: "PARTNER_REVOKE_FAILED" }, { status: 500 });
  if (!data) return NextResponse.json({ error: "PARTNER_NOT_FOUND" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
