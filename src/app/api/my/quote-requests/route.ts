export const runtime = "nodejs";

import { apiSecurityErrorResponse, requireEventAccess } from "@/lib/apiSecurity";
import {
  QUOTE_COLUMNS,
  isQuoteUuid,
  parseQuoteRequest,
  parseQuoteUpdate,
  quoteRequestsEnabled,
  type QuoteRequestRow,
} from "@/lib/quoteRequests";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

// Quote requests of the current event. The app only saves them: the organiser sends them from
// their own e-mail, WhatsApp or phone. Contacts of the supplier come from the public catalogue.
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
type Contact = { id: string; email: string | null; phone: string | null; website: string | null; city: string | null; user_id: string | null };

async function readJson(req: NextRequest): Promise<unknown> {
  try { return await req.json(); } catch { return null; }
}

async function withContacts(rows: QuoteRequestRow[]) {
  const db = getServiceClient();
  const supplierIds = [...new Set(rows.map((r) => r.supplier_id).filter((id): id is string => Boolean(id)))];
  const locationIds = [...new Set(rows.map((r) => r.location_id).filter((id): id is string => Boolean(id)))];
  const columns = "id,email,phone,website,city,user_id";
  const [suppliers, locations] = await Promise.all([
    supplierIds.length ? db.from("suppliers").select(columns).in("id", supplierIds) : Promise.resolve({ data: [], error: null }),
    locationIds.length ? db.from("locations").select(columns).in("id", locationIds) : Promise.resolve({ data: [], error: null }),
  ]);
  if (suppliers.error || locations.error) return null;
  const byId = new Map<string, Contact>();
  for (const c of [...(suppliers.data ?? []), ...(locations.data ?? [])] as Contact[]) byId.set(c.id, c);
  return rows.map((row) => {
    const c = byId.get(row.supplier_id ?? row.location_id ?? "");
    return {
      ...row,
      target: c ? { email: c.email || null, phone: c.phone || null, website: c.website || null, onApp: Boolean(c.user_id) } : null,
    };
  });
}

export async function GET(req: NextRequest) {
  if (!quoteRequestsEnabled()) return json({ error: "NOT_FOUND" }, 404);
  try {
    const { currentEvent } = await requireEventAccess(req, "owner-or-partner");
    const targetId = req.nextUrl.searchParams.get("targetId");
    if (targetId !== null && !isQuoteUuid(targetId)) return json({ error: "INVALID_TARGET" }, 400);
    const db = getServiceClient();
    let query = db.from("quote_requests").select(QUOTE_COLUMNS).eq("event_id", currentEvent.eventId);
    if (targetId) query = query.or(`supplier_id.eq.${targetId},location_id.eq.${targetId}`);
    const { data, error } = await query.order("created_at", { ascending: false }).limit(300);
    if (error) return json({ error: "QUOTE_READ_FAILED" }, 503);
    const requests = await withContacts((data ?? []) as unknown as QuoteRequestRow[]);
    if (!requests) return json({ error: "QUOTE_READ_FAILED" }, 503);
    return json({
      eventId: currentEvent.eventId,
      event: { name: currentEvent.name, date: currentEvent.date, eventType: currentEvent.eventType },
      requests,
    });
  } catch (error) {
    return apiSecurityErrorResponse(error, "QUOTE_READ_FAILED");
  }
}

export async function POST(req: NextRequest) {
  if (!quoteRequestsEnabled()) return json({ error: "NOT_FOUND" }, 404);
  try {
    const { userId, currentEvent } = await requireEventAccess(req, "owner-or-partner");
    const parsed = parseQuoteRequest(await readJson(req));
    if (!parsed.ok) return json({ error: parsed.error }, 400);
    const input = parsed.value;
    const db = getServiceClient();
    const table = input.targetKind === "supplier" ? "suppliers" : "locations";
    const target = await db.from(table).select("id,name").eq("id", input.targetId).maybeSingle();
    if (target.error) return json({ error: "QUOTE_SAVE_FAILED" }, 503);
    if (!target.data) return json({ error: "TARGET_NOT_FOUND" }, 404);
    const { data, error } = await db.from("quote_requests").insert({
      event_id: currentEvent.eventId,
      created_by: userId,
      target_kind: input.targetKind,
      supplier_id: input.targetKind === "supplier" ? input.targetId : null,
      location_id: input.targetKind === "location" ? input.targetId : null,
      target_name: String((target.data as { name: string }).name || "").slice(0, 200) || "—",
      occasion: input.occasion,
      event_date: input.eventDate,
      city: input.city,
      guests: input.guests,
      budget: input.budget,
      message: input.message,
      contact_name: input.contactName,
      contact_email: input.contactEmail,
      contact_phone: input.contactPhone,
    }).select(QUOTE_COLUMNS).single();
    if (error?.code === "54000" || error?.message?.includes("QUOTE_REQUEST_LIMIT")) return json({ error: "QUOTE_REQUEST_LIMIT" }, 409);
    if (error || !data) return json({ error: "QUOTE_SAVE_FAILED" }, 503);
    const [request] = (await withContacts([data as unknown as QuoteRequestRow])) ?? [{ ...(data as unknown as QuoteRequestRow), target: null }];
    return json({ request }, 201);
  } catch (error) {
    return apiSecurityErrorResponse(error, "QUOTE_SAVE_FAILED");
  }
}

export async function PATCH(req: NextRequest) {
  if (!quoteRequestsEnabled()) return json({ error: "NOT_FOUND" }, 404);
  try {
    const { currentEvent } = await requireEventAccess(req, "owner-or-partner");
    const parsed = parseQuoteUpdate(await readJson(req));
    if (!parsed.ok) return json({ error: parsed.error }, 400);
    const { id, status, quotedAmount, notes } = parsed.value;
    const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (status !== undefined) update.status = status;
    if (quotedAmount !== undefined) update.quoted_amount = quotedAmount;
    if (notes !== undefined) update.notes = notes;
    const { data, error } = await getServiceClient().from("quote_requests").update(update)
      .eq("id", id).eq("event_id", currentEvent.eventId).select(QUOTE_COLUMNS).maybeSingle();
    if (error) return json({ error: "QUOTE_SAVE_FAILED" }, 503);
    if (!data) return json({ error: "QUOTE_NOT_FOUND" }, 404);
    return json({ request: data });
  } catch (error) {
    return apiSecurityErrorResponse(error, "QUOTE_SAVE_FAILED");
  }
}

export async function DELETE(req: NextRequest) {
  if (!quoteRequestsEnabled()) return json({ error: "NOT_FOUND" }, 404);
  try {
    const { currentEvent } = await requireEventAccess(req, "owner-or-partner");
    const id = req.nextUrl.searchParams.get("id");
    if (!isQuoteUuid(id)) return json({ error: "INVALID_REQUEST" }, 400);
    const { data, error } = await getServiceClient().from("quote_requests").delete()
      .eq("id", id).eq("event_id", currentEvent.eventId).select("id").maybeSingle();
    if (error) return json({ error: "QUOTE_SAVE_FAILED" }, 503);
    if (!data) return json({ error: "QUOTE_NOT_FOUND" }, 404);
    return json({ ok: true });
  } catch (error) {
    return apiSecurityErrorResponse(error, "QUOTE_SAVE_FAILED");
  }
}
