import { requirePaymentsCapability } from "@/lib/monetizationCapability";
import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
import { getServiceClient } from "@/lib/supabaseServer";
import { sendSubscriptionActivated } from "@/lib/emailService";
import {
  ENTITY_COLUMN,
  ENTITY_TABLE,
  activationFromInvoice,
  nextExpiry,
  parseSubscriptionMetadata,
} from "@/lib/supplierBilling";
import Stripe from "stripe";

type Db = ReturnType<typeof getServiceClient>;

/**
 * Fattura pagata (primo pagamento o rinnovo): registra il pagamento una sola
 * volta (payment_id = id fattura, indice unico) e allunga la scadenza della scheda.
 */
async function handleInvoicePaid(db: Db, invoice: Stripe.Invoice) {
  const activation = activationFromInvoice(invoice);
  if (!activation) return "ignored";

  const table = ENTITY_TABLE[activation.entity_type];
  const { data: entity } = await db
    .from(table)
    .select("id, user_id, name, email, subscription_expires_at")
    .eq("id", activation.entity_id)
    .maybeSingle();
  // Se la scheda è sparita o ha cambiato proprietario non si attiva nulla.
  if (!entity || entity.user_id !== activation.user_id) return "entity_mismatch";

  const expiresAt = nextExpiry(activation.periodEnd, entity.subscription_expires_at);

  const { data: inserted, error: txError } = await db
    .from("subscription_transactions")
    .upsert(
      {
        [ENTITY_COLUMN[activation.entity_type]]: activation.entity_id,
        tier: activation.tier,
        amount: activation.amount,
        currency: activation.currency,
        billing_period: activation.billing_period,
        payment_provider: "stripe",
        payment_id: activation.invoiceId,
        stripe_customer_id: activation.customerId,
        stripe_subscription_id: activation.subscriptionId,
        status: "completed",
        starts_at: activation.periodStart.toISOString(),
        expires_at: expiresAt.toISOString(),
      },
      { onConflict: "payment_provider,payment_id", ignoreDuplicates: true },
    )
    .select("id");
  if (txError) throw txError;
  // Evento già ricevuto (Stripe ripete gli invii): la riga esiste già, ma la
  // scheda si aggiorna comunque (operazione ripetibile senza effetti doppi).
  const isNew = Boolean(inserted && inserted.length > 0);

  const { error: updateError } = await db
    .from(table)
    .update({ subscription_tier: activation.tier, subscription_expires_at: expiresAt.toISOString() })
    .eq("id", activation.entity_id);
  if (updateError) throw updateError;

  if (!isNew) return "duplicate";
  if (entity.email && entity.name && invoice.billing_reason === "subscription_create") {
    await sendSubscriptionActivated(entity.email, entity.name, activation.tier, expiresAt, activation.billing_period);
  }
  return "activated";
}

/** Pagamento non riuscito: resta traccia, la scheda scade da sola a fine periodo. */
async function handleInvoiceFailed(db: Db, invoice: Stripe.Invoice) {
  const details = invoice.parent?.subscription_details;
  const meta = parseSubscriptionMetadata(details?.metadata as Record<string, string> | null);
  if (!meta || !invoice.id) return "ignored";
  const { error } = await db.from("subscription_transactions").upsert(
    {
      [ENTITY_COLUMN[meta.entity_type]]: meta.entity_id,
      tier: meta.tier,
      amount: (invoice.amount_due ?? 0) / 100,
      currency: (invoice.currency || "eur").toUpperCase(),
      billing_period: meta.billing_period,
      payment_provider: "stripe",
      payment_id: `${invoice.id}:failed`,
      stripe_customer_id: typeof invoice.customer === "string" ? invoice.customer : invoice.customer?.id ?? null,
      stripe_subscription_id:
        typeof details?.subscription === "string" ? details.subscription : details?.subscription?.id ?? null,
      status: "failed",
    },
    { onConflict: "payment_provider,payment_id", ignoreDuplicates: true },
  );
  if (error) throw error;
  return "recorded";
}

export async function POST(req: NextRequest) {
  const unavailable = requirePaymentsCapability();
  if (unavailable) return unavailable;

  const stripeSecret = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripeSecret || !webhookSecret) {
    return NextResponse.json({ error: "PAYMENTS_NOT_CONFIGURED" }, { status: 503 });
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const stripe = new Stripe(stripeSecret);
  const body = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err: unknown) {
    console.error("Webhook signature verification failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    const db = getServiceClient();
    let outcome = "ignored";

    switch (event.type) {
      case "invoice.paid":
        outcome = await handleInvoicePaid(db, event.data.object);
        break;
      case "invoice.payment_failed":
        outcome = await handleInvoiceFailed(db, event.data.object);
        break;
      // Disdetta: l'abbonamento non si rinnova più e la scheda torna gratuita
      // alla scadenza già salvata (cron check-subscriptions). Nulla da scrivere qui.
      case "customer.subscription.deleted":
        outcome = "ends_at_expiry";
        break;
      default:
        break;
    }

    return NextResponse.json({ received: true, outcome });
  } catch (e: unknown) {
    // 500 = Stripe riprova più tardi; l'indice unico evita doppioni.
    console.error("STRIPE WEBHOOK error:", e);
    return NextResponse.json({ error: "WEBHOOK_PROCESSING_FAILED" }, { status: 500 });
  }
}
