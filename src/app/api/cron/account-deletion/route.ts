import { NextRequest, NextResponse } from "next/server";
import { deleteAccountData } from "@/lib/accountDeletion";
import { isAuthorizedCronRequest } from "@/lib/cronAuth";
import { getServiceClient } from "@/lib/supabaseServer";

export const runtime = "nodejs";
export const maxDuration = 60;

// Daily (vercel.json): deletes accounts whose 7-day cancellation window has passed.
export async function GET(req: NextRequest) {
  if (!isAuthorizedCronRequest(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = getServiceClient();
  const due = await db.from("account_deletion_requests").select("user_id")
    .eq("status", "pending").lte("scheduled_for", new Date().toISOString())
    .order("scheduled_for", { ascending: true }).limit(10);
  if (due.error) return NextResponse.json({ error: "REQUESTS_READ_FAILED" }, { status: 503 });

  const counts = { deleted: 0, shared_event: 0, pending: 0 };
  for (const request of (due.data || []) as Array<{ user_id: string }>) {
    counts[await deleteAccountData(request.user_id)] += 1;
  }
  return NextResponse.json(counts, { headers: { "Cache-Control": "no-store" } });
}
