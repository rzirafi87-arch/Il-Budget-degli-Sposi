import { requirePaymentsCapability } from "@/lib/monetizationCapability";
import { getServiceClient } from "@/lib/supabaseServer";
import { ownedTransactionsFilter } from "@/lib/supplierBillingServer";
import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * POST /api/stripe/portal
 * Apre il portale clienti Stripe (disdetta, carta, fatture) per le schede
 * dell'utente che hanno già pagato almeno una volta.
 */
export async function POST(req: NextRequest) {
  const unavailable = requirePaymentsCapability();
  if (unavailable) return unavailable;

  try {
    const stripeSecret = process.env.STRIPE_SECRET_KEY;
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    if (!stripeSecret || !siteUrl) {
      return NextResponse.json({ error: "PAYMENTS_NOT_CONFIGURED" }, { status: 503, headers: NO_STORE });
    }

    const jwt = req.headers.get("authorization")?.split(" ")[1];
    if (!jwt) return NextResponse.json({ error: "AUTH_REQUIRED" }, { status: 401, headers: NO_STORE });

    const db = getServiceClient();
    const { data: userData, error: authError } = await db.auth.getUser(jwt);
    if (authError || !userData?.user) {
      return NextResponse.json({ error: "AUTH_REQUIRED" }, { status: 401, headers: NO_STORE });
    }
    const userId = userData.user.id;

    const filter = await ownedTransactionsFilter(db, userId);
    if (!filter) {
      return NextResponse.json({ error: "NO_SUBSCRIPTION" }, { status: 404, headers: NO_STORE });
    }

    const { data: last } = await db
      .from("subscription_transactions")
      .select("stripe_customer_id")
      .or(filter)
      .not("stripe_customer_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!last?.stripe_customer_id) {
      return NextResponse.json({ error: "NO_SUBSCRIPTION" }, { status: 404, headers: NO_STORE });
    }

    const locale = req.nextUrl?.searchParams.get("locale");
    const safeLocale = locale && /^[a-z]{2}$/.test(locale) ? locale : "it";
    const stripe = new Stripe(stripeSecret);
    const session = await stripe.billingPortal.sessions.create({
      customer: last.stripe_customer_id,
      return_url: `${siteUrl.replace(/\/+$/, "")}/${safeLocale}/fornitori-dashboard`,
    });
    return NextResponse.json({ url: session.url }, { headers: NO_STORE });
  } catch (e: unknown) {
    console.error("STRIPE PORTAL error:", e);
    return NextResponse.json({ error: "PORTAL_SESSION_CREATE_FAILED" }, { status: 500, headers: NO_STORE });
  }
}
