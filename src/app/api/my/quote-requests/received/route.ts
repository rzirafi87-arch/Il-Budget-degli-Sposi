export const runtime = "nodejs";

import { apiSecurityErrorResponse, requireSession } from "@/lib/apiSecurity";
import { parseQuoteReply, quoteRequestsEnabled } from "@/lib/quoteRequests";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

// Requests addressed to the supplier or venue profiles linked to the signed-in account
// (suppliers.user_id / locations.user_id). Only what the organiser wrote in the request is shown:
// never their budget table, guests or other suppliers.
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const RECEIVED_COLUMNS = "id,target_kind,supplier_id,location_id,target_name,occasion,event_date,city,guests,budget,message,contact_name,contact_email,contact_phone,status,quoted_amount,supplier_reply,replied_at,created_at";

async function ownedProfiles(userId: string) {
  const db = getServiceClient();
  const [suppliers, locations] = await Promise.all([
    db.from("suppliers").select("id").eq("user_id", userId).limit(50),
    db.from("locations").select("id").eq("user_id", userId).limit(50),
  ]);
  if (suppliers.error || locations.error) return null;
  return {
    supplierIds: (suppliers.data ?? []).map((r: { id: string }) => r.id),
    locationIds: (locations.data ?? []).map((r: { id: string }) => r.id),
  };
}

const ownerFilter = (p: { supplierIds: string[]; locationIds: string[] }) => [
  ...(p.supplierIds.length ? [`supplier_id.in.(${p.supplierIds.join(",")})`] : []),
  ...(p.locationIds.length ? [`location_id.in.(${p.locationIds.join(",")})`] : []),
].join(",");

export async function GET(req: NextRequest) {
  if (!quoteRequestsEnabled()) return json({ error: "NOT_FOUND" }, 404);
  try {
    const { userId } = await requireSession(req);
    const profiles = await ownedProfiles(userId);
    if (!profiles) return json({ error: "QUOTE_READ_FAILED" }, 503);
    const filter = ownerFilter(profiles);
    if (!filter) return json({ hasProfile: false, requests: [] });
    const { data, error } = await getServiceClient().from("quote_requests").select(RECEIVED_COLUMNS)
      .or(filter).order("created_at", { ascending: false }).limit(300);
    if (error) return json({ error: "QUOTE_READ_FAILED" }, 503);
    return json({ hasProfile: true, requests: data ?? [] });
  } catch (error) {
    return apiSecurityErrorResponse(error, "QUOTE_READ_FAILED");
  }
}

export async function PATCH(req: NextRequest) {
  if (!quoteRequestsEnabled()) return json({ error: "NOT_FOUND" }, 404);
  try {
    const { userId } = await requireSession(req);
    let body: unknown = null;
    try { body = await req.json(); } catch { /* invalid body */ }
    const parsed = parseQuoteReply(body);
    if (!parsed.ok) return json({ error: parsed.error }, 400);
    const profiles = await ownedProfiles(userId);
    if (!profiles) return json({ error: "QUOTE_SAVE_FAILED" }, 503);
    const filter = ownerFilter(profiles);
    if (!filter) return json({ error: "QUOTE_NOT_FOUND" }, 404);
    const { id, reply, quotedAmount, declined } = parsed.value;
    const now = new Date().toISOString();
    const { data, error } = await getServiceClient().from("quote_requests")
      .update({ supplier_reply: reply, quoted_amount: quotedAmount, status: declined ? "declined" : "answered", replied_at: now, updated_at: now })
      .eq("id", id).or(filter).select(RECEIVED_COLUMNS).maybeSingle();
    if (error) return json({ error: "QUOTE_SAVE_FAILED" }, 503);
    if (!data) return json({ error: "QUOTE_NOT_FOUND" }, 404);
    return json({ request: data });
  } catch (error) {
    return apiSecurityErrorResponse(error, "QUOTE_SAVE_FAILED");
  }
}
