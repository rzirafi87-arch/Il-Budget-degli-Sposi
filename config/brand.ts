export const BRAND_NAME = "ILMIOBUDGET";
/** Kept as the wedding sub-title (decided 26 Dec 2026). */
export const WEDDING_SUBTITLE = "Il Budget degli Sposi";
export const BRAND_SLUG = "ilbudgetdeglisposi";
export const BRAND_DOMAIN = "ilbudgetdeglisposi.it";
export const BRAND_SITE_URL = `https://${BRAND_DOMAIN}`;
export const BRAND_SITE_HOST = BRAND_DOMAIN;
export const BRAND_FROM_EMAIL = `${BRAND_NAME} <onboarding@resend.dev>`;
export const BRAND_NO_REPLY_EMAIL = `${BRAND_NAME} <noreply@${BRAND_DOMAIN}>`;
export const BRAND_DEFAULT_TITLE = `${BRAND_NAME} - Organizza il Tuo Evento`;
export const BRAND_DEFAULT_DESCRIPTION =
  "Organizza il tuo evento con ILMIOBUDGET: gestisci il budget, trova fornitori, location e chiese in tutta Italia. Strumenti gratuiti per pianificare ogni occasione.";
export const BRAND_DEFAULT_TITLE_EN = `${BRAND_NAME} - Plan Your Event`;
export const BRAND_DEFAULT_DESCRIPTION_EN =
  "Plan your event with ILMIOBUDGET: manage budget, find suppliers, venues and churches. Free tools to plan every occasion.";

export function getSiteUrl(): string {
  const configured =
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!configured) return BRAND_SITE_URL;
  const withProtocol = /^https?:\/\//i.test(configured) ? configured : `https://${configured}`;
  return withProtocol.replace(/\/$/, "");
}
