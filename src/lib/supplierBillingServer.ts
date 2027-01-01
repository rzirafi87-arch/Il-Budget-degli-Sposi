import type { getServiceClient } from "@/lib/supabaseServer";

type Db = ReturnType<typeof getServiceClient>;

/**
 * Filtro PostgREST (`.or(...)`) sulle transazioni delle schede
 * (fornitore, location, luogo di culto) che appartengono all'utente.
 * Restituisce null se l'utente non ha schede.
 */
export async function ownedTransactionsFilter(db: Db, userId: string): Promise<string | null> {
  const [suppliers, locations, churches] = await Promise.all([
    db.from("suppliers").select("id").eq("user_id", userId),
    db.from("locations").select("id").eq("user_id", userId),
    db.from("churches").select("id").eq("user_id", userId),
  ]);
  for (const result of [suppliers, locations, churches]) {
    if (result.error) throw result.error;
  }
  const ids = (rows: { id: string }[] | null) => (rows ?? []).map((r) => r.id).join(",");
  const filters: string[] = [];
  if (suppliers.data?.length) filters.push(`supplier_id.in.(${ids(suppliers.data)})`);
  if (locations.data?.length) filters.push(`location_id.in.(${ids(locations.data)})`);
  if (churches.data?.length) filters.push(`church_id.in.(${ids(churches.data)})`);
  return filters.length ? filters.join(",") : null;
}
