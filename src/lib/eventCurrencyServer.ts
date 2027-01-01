import { eventCurrency } from "@/lib/currency";
import type { getServiceClient } from "@/lib/supabaseServer";

/** Reads the currency of an event for the saved expenses and incomes; falls back to euro if it cannot be read. */
export async function readEventCurrency(db: ReturnType<typeof getServiceClient>, eventId: string): Promise<string> {
  try {
    const { data } = await db.from("events").select("currency,country").eq("id", eventId).maybeSingle();
    return eventCurrency(data?.currency, data?.country);
  } catch {
    return "EUR";
  }
}
