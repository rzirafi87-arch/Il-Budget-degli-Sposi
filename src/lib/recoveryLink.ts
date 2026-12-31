import type { getServiceClient } from "@/lib/supabaseServer";

type ServiceClient = ReturnType<typeof getServiceClient>;

// Admin-generated action links finish with an implicit-flow URL fragment that
// our pages never read. The email instead carries the hashed token to the
// reset page, which verifies it in the browser only when the new password is
// submitted, so a mail scanner opening the link cannot use it up.
export async function createRecoveryUrl(db: ServiceClient, email: string, baseUrl: string, locale: string) {
  const page = new URL(`${baseUrl}/${locale}/reset-password`);
  const result = await db.auth.admin.generateLink({ type: "recovery", email, options: { redirectTo: page.href } });
  const tokenHash = result.data?.properties?.hashed_token;
  if (result.error || !tokenHash) return null;
  page.searchParams.set("token_hash", tokenHash);
  page.searchParams.set("type", "recovery");
  return page.href;
}
