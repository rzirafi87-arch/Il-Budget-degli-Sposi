import { BRAND_NAME } from "@/config/brand";
import { requirePaymentsCapability } from "@/lib/monetizationCapability";
import { getServiceClient } from "@/lib/supabaseServer";
import {
  ENTITY_COLUMN,
  ENTITY_TABLE,
  buildCheckoutSessionParams,
  hasActivePaidPlan,
  isBillingPeriod,
  isPaidTier,
  parseCheckoutTarget,
  priceInCents,
} from "@/lib/supplierBilling";
import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: NO_STORE });
}

export async function POST(req: NextRequest) {
  const unavailable = requirePaymentsCapability();
  if (unavailable) return unavailable;

  try {
    const stripeSecret = process.env.STRIPE_SECRET_KEY;
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    if (!stripeSecret || !siteUrl) {
      return fail("PAYMENTS_NOT_CONFIGURED", 503);
    }

    const jwt = req.headers.get("authorization")?.split(" ")[1];
    if (!jwt) return fail("AUTH_REQUIRED", 401);

    const db = getServiceClient();
    const { data: userData, error: authError } = await db.auth.getUser(jwt);
    if (authError || !userData?.user) return fail("AUTH_REQUIRED", 401);
    const user = userData.user;

    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return fail("INVALID_BODY", 400);

    const { tier, billing_period } = body;
    if (!isPaidTier(tier) || !isBillingPeriod(billing_period)) {
      return fail("INVALID_PLAN", 400);
    }
    const target = parseCheckoutTarget(body);
    if (!target) return fail("INVALID_TARGET", 400);
    const locale = typeof body.locale === "string" && /^[a-z]{2}$/.test(body.locale) ? body.locale : "it";

    // La scheda deve appartenere a chi paga.
    const { data: entity, error: entityError } = await db
      .from(ENTITY_TABLE[target.entityType])
      .select("id, user_id, subscription_tier, subscription_expires_at")
      .eq("id", target.entityId)
      .maybeSingle();
    if (entityError || !entity || entity.user_id !== user.id) {
      return fail("ENTITY_NOT_OWNED", 403);
    }
    if (hasActivePaidPlan(entity)) {
      // Con un abbonamento in corso si passa dal portale (disdetta, carta, fatture).
      return fail("ALREADY_SUBSCRIBED", 409);
    }

    const { data: pkg, error: pkgError } = await db
      .from("subscription_packages")
      .select("name_it, price_monthly, price_yearly, is_active")
      .eq("tier", tier)
      .maybeSingle();
    if (pkgError || !pkg || pkg.is_active === false) return fail("PACKAGE_NOT_FOUND", 404);

    const amountInCents = priceInCents(pkg, billing_period);
    if (amountInCents === null) return fail("PACKAGE_NOT_FOUND", 404);

    // Riusa il cliente Stripe già noto per questa scheda, se c'è.
    const { data: previous } = await db
      .from("subscription_transactions")
      .select("stripe_customer_id")
      .eq(ENTITY_COLUMN[target.entityType], target.entityId)
      .not("stripe_customer_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const stripe = new Stripe(stripeSecret);
    const session = await stripe.checkout.sessions.create(
      buildCheckoutSessionParams({
        metadata: {
          user_id: user.id,
          tier,
          billing_period,
          entity_type: target.entityType,
          entity_id: target.entityId,
        },
        packageName: pkg.name_it,
        amountInCents,
        brandName: BRAND_NAME,
        siteUrl,
        locale,
        customerId: previous?.stripe_customer_id ?? null,
        customerEmail: user.email ?? null,
      }),
    );

    return NextResponse.json({ sessionId: session.id, url: session.url }, { headers: NO_STORE });
  } catch (e: unknown) {
    console.error("STRIPE CHECKOUT error:", e);
    return fail("CHECKOUT_SESSION_CREATE_FAILED", 500);
  }
}
