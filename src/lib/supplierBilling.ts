import type Stripe from "stripe";

/**
 * Abbonamenti dei fornitori con Stripe (modalità "subscription": rinnovo
 * automatico mensile o annuale). Tutto resta spento finché
 * `flags.payments_stripe` è false: le route chiamano prima
 * `requirePaymentsCapability()`.
 *
 * Questo modulo contiene solo logica pura (nessuna chiamata di rete), così
 * è testabile senza Stripe e senza database.
 */

export const PAID_TIERS = ["base", "premium", "premium_plus"] as const;
export type PaidTier = (typeof PAID_TIERS)[number];

export const BILLING_PERIODS = ["monthly", "yearly"] as const;
export type BillingPeriod = (typeof BILLING_PERIODS)[number];

export const ENTITY_TYPES = ["supplier", "location", "church"] as const;
export type EntityType = (typeof ENTITY_TYPES)[number];

export const ENTITY_TABLE: Record<EntityType, "suppliers" | "locations" | "churches"> = {
  supplier: "suppliers",
  location: "locations",
  church: "churches",
};

export const ENTITY_COLUMN: Record<EntityType, "supplier_id" | "location_id" | "church_id"> = {
  supplier: "supplier_id",
  location: "location_id",
  church: "church_id",
};

/** Margine dopo la fine del periodo pagato, per i rinnovi che arrivano in ritardo. */
export const RENEWAL_GRACE_MS = 2 * 24 * 60 * 60 * 1000;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isPaidTier(value: unknown): value is PaidTier {
  return typeof value === "string" && (PAID_TIERS as readonly string[]).includes(value);
}

export function isBillingPeriod(value: unknown): value is BillingPeriod {
  return typeof value === "string" && (BILLING_PERIODS as readonly string[]).includes(value);
}

export function isEntityType(value: unknown): value is EntityType {
  return typeof value === "string" && (ENTITY_TYPES as readonly string[]).includes(value);
}

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

export type CheckoutTarget = { entityType: EntityType; entityId: string };

/**
 * Accetta esattamente una scheda (supplier_id, location_id o church_id).
 * Restituisce null se manca, se sono più di una o se l'id non è un uuid.
 */
export function parseCheckoutTarget(body: {
  supplier_id?: unknown;
  location_id?: unknown;
  church_id?: unknown;
}): CheckoutTarget | null {
  const candidates: CheckoutTarget[] = [];
  for (const entityType of ENTITY_TYPES) {
    const raw = body[ENTITY_COLUMN[entityType]];
    if (raw === undefined || raw === null || raw === "") continue;
    if (!isUuid(raw)) return null;
    candidates.push({ entityType, entityId: raw });
  }
  return candidates.length === 1 ? candidates[0] : null;
}

/** Prezzo del pacchetto in centesimi, o null se non valido. */
export function priceInCents(
  pkg: { price_monthly: number | string | null; price_yearly: number | string | null },
  period: BillingPeriod,
): number | null {
  const raw = period === "monthly" ? pkg.price_monthly : pkg.price_yearly;
  const amount = typeof raw === "string" ? Number(raw) : raw;
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) return null;
  return Math.round(amount * 100);
}

/** La scheda ha già un abbonamento pagato ancora valido? */
export function hasActivePaidPlan(
  entity: { subscription_tier: string | null; subscription_expires_at: string | null },
  now: Date = new Date(),
): boolean {
  if (!isPaidTier(entity.subscription_tier)) return false;
  if (!entity.subscription_expires_at) return false;
  return new Date(entity.subscription_expires_at).getTime() > now.getTime();
}

export type SubscriptionMetadata = {
  user_id: string;
  tier: PaidTier;
  billing_period: BillingPeriod;
  entity_type: EntityType;
  entity_id: string;
};

export function buildSubscriptionMetadata(input: SubscriptionMetadata): Record<string, string> {
  return { ...input };
}

/** Legge e valida i metadati messi dal nostro server sull'abbonamento Stripe. */
export function parseSubscriptionMetadata(
  metadata: Record<string, string> | null | undefined,
): SubscriptionMetadata | null {
  if (!metadata) return null;
  const { user_id, tier, billing_period, entity_type, entity_id } = metadata;
  if (!isUuid(user_id) || !isPaidTier(tier) || !isBillingPeriod(billing_period)) return null;
  if (!isEntityType(entity_type) || !isUuid(entity_id)) return null;
  return { user_id, tier, billing_period, entity_type, entity_id };
}

export type CheckoutParamsInput = {
  metadata: SubscriptionMetadata;
  packageName: string;
  amountInCents: number;
  brandName: string;
  siteUrl: string;
  locale: string;
  customerId?: string | null;
  customerEmail?: string | null;
};

/** Parametri della sessione Stripe Checkout in modalità abbonamento. */
export function buildCheckoutSessionParams(
  input: CheckoutParamsInput,
): Stripe.Checkout.SessionCreateParams {
  const { metadata, packageName, amountInCents, brandName, locale } = input;
  const siteUrl = input.siteUrl.replace(/\/+$/, "");
  const periodLabel = metadata.billing_period === "monthly" ? "Mensile" : "Annuale";
  const meta = buildSubscriptionMetadata(metadata);

  const params: Stripe.Checkout.SessionCreateParams = {
    mode: "subscription",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "eur",
          unit_amount: amountInCents,
          recurring: { interval: metadata.billing_period === "monthly" ? "month" : "year" },
          product_data: {
            name: `${brandName} · ${packageName} (${periodLabel})`,
          },
        },
      },
    ],
    client_reference_id: metadata.user_id,
    metadata: meta,
    subscription_data: { metadata: meta },
    allow_promotion_codes: false,
    billing_address_collection: "required",
    tax_id_collection: { enabled: true },
    locale: "auto",
    success_url: `${siteUrl}/${locale}/fornitori-dashboard?payment=success`,
    cancel_url: `${siteUrl}/${locale}/pacchetti-fornitori?payment=cancelled`,
  };

  if (input.customerId) {
    params.customer = input.customerId;
    params.customer_update = { address: "auto", name: "auto" };
  } else if (input.customerEmail) {
    params.customer_email = input.customerEmail;
  }

  return params;
}

function idOf(value: string | { id: string } | null | undefined): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

export type InvoiceActivation = SubscriptionMetadata & {
  invoiceId: string;
  subscriptionId: string;
  customerId: string | null;
  amount: number;
  currency: string;
  periodStart: Date;
  periodEnd: Date;
};

/**
 * Da una fattura pagata (prima o rinnovo) ricava cosa attivare.
 * Restituisce null se la fattura non viene da un nostro abbonamento.
 */
export function activationFromInvoice(invoice: Stripe.Invoice): InvoiceActivation | null {
  const details = invoice.parent?.subscription_details;
  if (!details || !invoice.id) return null;
  const meta = parseSubscriptionMetadata(details.metadata as Record<string, string> | null);
  const subscriptionId = idOf(details.subscription as string | { id: string } | null);
  if (!meta || !subscriptionId) return null;

  const lines = invoice.lines?.data ?? [];
  const starts = lines.map((line) => line.period?.start).filter((v): v is number => typeof v === "number");
  const ends = lines.map((line) => line.period?.end).filter((v): v is number => typeof v === "number");
  if (ends.length === 0) return null;

  return {
    ...meta,
    invoiceId: invoice.id,
    subscriptionId,
    customerId: idOf(invoice.customer as string | { id: string } | null),
    amount: (invoice.amount_paid ?? 0) / 100,
    currency: (invoice.currency || "eur").toUpperCase(),
    periodStart: new Date(Math.min(...starts, ...ends) * 1000),
    periodEnd: new Date(Math.max(...ends) * 1000),
  };
}

/** Nuova scadenza: fine del periodo pagato più il margine, mai prima di quella attuale. */
export function nextExpiry(periodEnd: Date, currentExpiry: string | null): Date {
  const candidate = new Date(periodEnd.getTime() + RENEWAL_GRACE_MS);
  if (!currentExpiry) return candidate;
  const current = new Date(currentExpiry);
  return Number.isFinite(current.getTime()) && current > candidate ? current : candidate;
}
