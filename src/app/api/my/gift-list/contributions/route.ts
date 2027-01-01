export const runtime = "nodejs";

import { apiSecurityErrorResponse, parseUuid, requireEventAccess } from "@/lib/apiSecurity";
import { logger } from "@/lib/logger";
import { getServiceClient } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

/**
 * Collection (colletta) on a gift of the gift list: who takes part, with what share, and whether
 * the share was handed over. Informational only: the app never collects or sends money.
 */
type Row = { id: string; gift_id: string; name: string; amount: number | string; paid: boolean; created_at: string };
const projection = "id,gift_id,name,amount,paid,created_at";
const CONTRIBUTIONS_PER_GIFT = 100;

class InvalidInput extends Error {}

function name(value: unknown) {
  if (typeof value !== "string" || /[\u0000-\u001F\u007F]/.test(value)) throw new InvalidInput("CONTRIBUTION_NAME_INVALID");
  const text = value.trim();
  if (!text || text.length > 120) throw new InvalidInput("CONTRIBUTION_NAME_INVALID");
  return text;
}
function amount(value: unknown) {
  const n = typeof value === "number" ? value : Number.NaN;
  if (!Number.isFinite(n) || n <= 0 || n > 99_999_999.99 || Math.abs(n * 100 - Math.round(n * 100)) > 1e-6) throw new InvalidInput("CONTRIBUTION_AMOUNT_INVALID");
  return Math.round(n * 100) / 100;
}
function paid(value: unknown) {
  if (typeof value !== "boolean") throw new InvalidInput("CONTRIBUTION_PAID_INVALID");
  return value;
}
const serialize = (row: Row) => ({ id: row.id, giftId: row.gift_id, name: row.name, amount: Number(row.amount), paid: row.paid });

async function body(req: NextRequest): Promise<Record<string, unknown>> {
  const value: unknown = await req.json().catch(() => null);
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new InvalidInput("INVALID_JSON");
  return value as Record<string, unknown>;
}
function failure(error: unknown, fallback: string) {
  if (error instanceof InvalidInput) return NextResponse.json({ error: error.message }, { status: 400 });
  return apiSecurityErrorResponse(error, fallback);
}

export async function GET(req: NextRequest) {
  try {
    const { currentEvent } = await requireEventAccess(req, "owner-or-partner");
    const { data, error } = await getServiceClient().from("gift_list_contributions").select(projection)
      .eq("event_id", currentEvent.eventId).order("created_at", { ascending: true }).order("id", { ascending: true });
    if (error) {
      logger.error("GIFT_CONTRIBUTIONS_READ_FAILED", { code: error.code });
      return NextResponse.json({ error: "GIFT_CONTRIBUTIONS_READ_FAILED" }, { status: 500 });
    }
    return NextResponse.json({ contributions: ((data || []) as Row[]).map(serialize) });
  } catch (error) {
    return failure(error, "GIFT_CONTRIBUTIONS_READ_FAILED");
  }
}

export async function POST(req: NextRequest) {
  try {
    const { userId, currentEvent } = await requireEventAccess(req, "owner-or-partner");
    const input = await body(req);
    const giftId = parseUuid(input.giftId, "INVALID_GIFT_ITEM_ID");
    const values = { name: name(input.name), amount: amount(input.amount), paid: input.paid === undefined ? false : paid(input.paid) };
    const db = getServiceClient();
    const gift = await db.from("gift_list_items").select("id").eq("id", giftId).eq("event_id", currentEvent.eventId).maybeSingle();
    if (gift.error) return NextResponse.json({ error: "GIFT_CONTRIBUTION_CREATE_FAILED" }, { status: 500 });
    if (!gift.data) return NextResponse.json({ error: "GIFT_ITEM_NOT_FOUND" }, { status: 404 });
    const count = await db.from("gift_list_contributions").select("id", { count: "exact", head: true }).eq("gift_id", giftId);
    if ((count.count ?? 0) >= CONTRIBUTIONS_PER_GIFT) return NextResponse.json({ error: "GIFT_CONTRIBUTIONS_LIMIT" }, { status: 409 });
    const { data, error } = await db.from("gift_list_contributions")
      .insert({ ...values, gift_id: giftId, event_id: currentEvent.eventId, created_by: userId }).select(projection).single();
    if (error || !data) {
      logger.error("GIFT_CONTRIBUTION_CREATE_FAILED", { code: error?.code });
      return NextResponse.json({ error: "GIFT_CONTRIBUTION_CREATE_FAILED" }, { status: 500 });
    }
    return NextResponse.json({ contribution: serialize(data as Row) }, { status: 201 });
  } catch (error) {
    return failure(error, "GIFT_CONTRIBUTION_CREATE_FAILED");
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { currentEvent } = await requireEventAccess(req, "owner-or-partner");
    const input = await body(req);
    const id = parseUuid(input.id, "INVALID_CONTRIBUTION_ID");
    const values: { name?: string; amount?: number; paid?: boolean } = {};
    if (input.name !== undefined) values.name = name(input.name);
    if (input.amount !== undefined) values.amount = amount(input.amount);
    if (input.paid !== undefined) values.paid = paid(input.paid);
    if (!Object.keys(values).length) throw new InvalidInput("CONTRIBUTION_PATCH_EMPTY");
    const { data, error } = await getServiceClient().from("gift_list_contributions").update(values)
      .eq("id", id).eq("event_id", currentEvent.eventId).select(projection).maybeSingle();
    if (error) {
      logger.error("GIFT_CONTRIBUTION_UPDATE_FAILED", { code: error.code });
      return NextResponse.json({ error: "GIFT_CONTRIBUTION_UPDATE_FAILED" }, { status: 500 });
    }
    if (!data) return NextResponse.json({ error: "CONTRIBUTION_NOT_FOUND" }, { status: 404 });
    return NextResponse.json({ contribution: serialize(data as Row) });
  } catch (error) {
    return failure(error, "GIFT_CONTRIBUTION_UPDATE_FAILED");
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { currentEvent } = await requireEventAccess(req, "owner-or-partner");
    const id = parseUuid(new URL(req.url).searchParams.get("id"), "INVALID_CONTRIBUTION_ID");
    const { data, error } = await getServiceClient().from("gift_list_contributions").delete()
      .eq("id", id).eq("event_id", currentEvent.eventId).select("id").maybeSingle();
    if (error) {
      logger.error("GIFT_CONTRIBUTION_DELETE_FAILED", { code: error.code });
      return NextResponse.json({ error: "GIFT_CONTRIBUTION_DELETE_FAILED" }, { status: 500 });
    }
    if (!data) return NextResponse.json({ error: "CONTRIBUTION_NOT_FOUND" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    return failure(error, "GIFT_CONTRIBUTION_DELETE_FAILED");
  }
}
