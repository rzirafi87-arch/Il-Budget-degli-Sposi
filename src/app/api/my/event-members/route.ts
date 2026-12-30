import { requireUser } from "@/lib/apiAuth";
import { requireServerCurrentEvent } from "@/lib/currentEvent";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    const { userId } = await requireUser(req); const current = await requireServerCurrentEvent(userId);
    const { data, error } = await getServiceClient().from("event_members").select("id,user_id,role,status,accepted_at,updated_at").eq("event_id", current.eventId).eq("status", "active");
    if (error) throw error;
    // Only the owner sees the addresses of the people who share the event.
    const members = current.accessRole === "owner"
      ? await Promise.all((data || []).map(async (member) => ({ ...member, email: (await getServiceClient().auth.admin.getUserById(member.user_id)).data.user?.email || null })))
      : data || [];
    return NextResponse.json({ members, accessRole: current.accessRole });
  } catch { return NextResponse.json({ error: "NOT_AUTHENTICATED" }, { status: 401 }); }
}
