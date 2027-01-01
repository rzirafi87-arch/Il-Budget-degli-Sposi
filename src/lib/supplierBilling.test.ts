import type Stripe from "stripe";
import {
  activationFromInvoice,
  buildCheckoutSessionParams,
  hasActivePaidPlan,
  nextExpiry,
  parseCheckoutTarget,
  parseSubscriptionMetadata,
  priceInCents,
  RENEWAL_GRACE_MS,
} from "./supplierBilling";

const USER = "11111111-1111-4111-8111-111111111111";
const ENTITY = "22222222-2222-4222-8222-222222222222";

const meta = {
  user_id: USER,
  tier: "premium",
  billing_period: "yearly",
  entity_type: "supplier",
  entity_id: ENTITY,
} as const;

describe("supplier billing (pagamenti spenti, logica pronta)", () => {
  it("accepts exactly one owned-listing id", () => {
    expect(parseCheckoutTarget({ supplier_id: ENTITY })).toEqual({ entityType: "supplier", entityId: ENTITY });
    expect(parseCheckoutTarget({ location_id: ENTITY })).toEqual({ entityType: "location", entityId: ENTITY });
    expect(parseCheckoutTarget({})).toBeNull();
    expect(parseCheckoutTarget({ supplier_id: ENTITY, church_id: ENTITY })).toBeNull();
    expect(parseCheckoutTarget({ supplier_id: "not-a-uuid" })).toBeNull();
    expect(parseCheckoutTarget({ supplier_id: "x", location_id: ENTITY })).toBeNull();
  });

  it("reads package prices in cents and refuses free or broken prices", () => {
    expect(priceInCents({ price_monthly: "29.90", price_yearly: "299.00" }, "monthly")).toBe(2990);
    expect(priceInCents({ price_monthly: 29.9, price_yearly: 299 }, "yearly")).toBe(29900);
    expect(priceInCents({ price_monthly: 0, price_yearly: 0 }, "monthly")).toBeNull();
    expect(priceInCents({ price_monthly: "abc", price_yearly: null }, "monthly")).toBeNull();
    expect(priceInCents({ price_monthly: 1, price_yearly: null }, "yearly")).toBeNull();
  });

  it("detects an active paid plan", () => {
    const now = new Date("2027-01-01T00:00:00Z");
    expect(hasActivePaidPlan({ subscription_tier: "premium", subscription_expires_at: "2027-02-01T00:00:00Z" }, now)).toBe(true);
    expect(hasActivePaidPlan({ subscription_tier: "premium", subscription_expires_at: "2026-12-01T00:00:00Z" }, now)).toBe(false);
    expect(hasActivePaidPlan({ subscription_tier: "free", subscription_expires_at: "2030-01-01T00:00:00Z" }, now)).toBe(false);
    expect(hasActivePaidPlan({ subscription_tier: "base", subscription_expires_at: null }, now)).toBe(false);
  });

  it("validates metadata written by our server", () => {
    expect(parseSubscriptionMetadata({ ...meta })).toEqual(meta);
    expect(parseSubscriptionMetadata({ ...meta, tier: "free" })).toBeNull();
    expect(parseSubscriptionMetadata({ ...meta, entity_type: "event" })).toBeNull();
    expect(parseSubscriptionMetadata({ ...meta, entity_id: "1 OR 1=1" })).toBeNull();
    expect(parseSubscriptionMetadata(null)).toBeNull();
  });

  it("builds a recurring subscription checkout with metadata on the subscription", () => {
    const params = buildCheckoutSessionParams({
      metadata: meta,
      packageName: "Premium",
      amountInCents: 69900,
      brandName: "ILMIOBUDGET",
      siteUrl: "https://example.test/",
      locale: "it",
      customerEmail: "fornitore@example.test",
    });
    expect(params.mode).toBe("subscription");
    const item = params.line_items?.[0];
    expect(item?.price_data?.recurring).toEqual({ interval: "year" });
    expect(item?.price_data?.unit_amount).toBe(69900);
    expect(item?.price_data?.currency).toBe("eur");
    expect(params.subscription_data?.metadata).toEqual(meta);
    expect(params.customer_email).toBe("fornitore@example.test");
    expect(params.customer).toBeUndefined();
    expect(params.success_url).toBe("https://example.test/it/fornitori-dashboard?payment=success");
    expect(params.cancel_url).toBe("https://example.test/it/pacchetti-fornitori?payment=cancelled");

    const monthly = buildCheckoutSessionParams({
      metadata: { ...meta, billing_period: "monthly" },
      packageName: "Premium",
      amountInCents: 6990,
      brandName: "ILMIOBUDGET",
      siteUrl: "https://example.test",
      locale: "en",
      customerId: "cus_123",
      customerEmail: "ignored@example.test",
    });
    expect(monthly.line_items?.[0]?.price_data?.recurring).toEqual({ interval: "month" });
    expect(monthly.customer).toBe("cus_123");
    expect(monthly.customer_email).toBeUndefined();
  });

  function invoice(overrides: Partial<Stripe.Invoice> = {}): Stripe.Invoice {
    return {
      id: "in_1",
      customer: "cus_1",
      amount_paid: 69900,
      amount_due: 69900,
      currency: "eur",
      billing_reason: "subscription_create",
      parent: {
        type: "subscription_details",
        quote_details: null,
        subscription_details: { metadata: { ...meta }, subscription: "sub_1" },
      },
      lines: {
        data: [{ period: { start: 1_798_761_600, end: 1_830_297_600 } }],
      },
      ...overrides,
    } as unknown as Stripe.Invoice;
  }

  it("turns a paid subscription invoice into an activation", () => {
    const a = activationFromInvoice(invoice());
    expect(a).toMatchObject({
      ...meta,
      invoiceId: "in_1",
      subscriptionId: "sub_1",
      customerId: "cus_1",
      amount: 699,
      currency: "EUR",
    });
    expect(a?.periodStart.toISOString()).toBe(new Date(1_798_761_600_000).toISOString());
    expect(a?.periodEnd.toISOString()).toBe(new Date(1_830_297_600_000).toISOString());
  });

  it("ignores invoices that are not ours", () => {
    expect(activationFromInvoice(invoice({ parent: null }))).toBeNull();
    expect(
      activationFromInvoice(
        invoice({
          parent: {
            type: "subscription_details",
            quote_details: null,
            subscription_details: { metadata: { tier: "premium" }, subscription: "sub_1" },
          } as unknown as Stripe.Invoice.Parent,
        }),
      ),
    ).toBeNull();
    expect(activationFromInvoice(invoice({ lines: { data: [] } } as unknown as Partial<Stripe.Invoice>))).toBeNull();
  });

  it("extends expiry with a grace period and never shortens it", () => {
    const end = new Date("2027-02-01T00:00:00Z");
    expect(nextExpiry(end, null).getTime()).toBe(end.getTime() + RENEWAL_GRACE_MS);
    expect(nextExpiry(end, "2026-12-01T00:00:00Z").getTime()).toBe(end.getTime() + RENEWAL_GRACE_MS);
    expect(nextExpiry(end, "2028-01-01T00:00:00Z").toISOString()).toBe("2028-01-01T00:00:00.000Z");
  });
});
