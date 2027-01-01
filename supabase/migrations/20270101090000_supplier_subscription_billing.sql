-- Abbonamenti fornitori con Stripe (modalità abbonamento), pagamenti SPENTI:
-- flags.payments_stripe resta false. Solo colonne e indici, nessun dato toccato.
-- Rollback: scripts/rollback/supplier-subscription-billing-rollback.sql

alter table public.subscription_transactions
  add column if not exists stripe_customer_id text,
  add column if not exists stripe_subscription_id text;

-- Un pagamento Stripe (id fattura) si registra una sola volta anche se
-- Stripe ripete l'invio del webhook. I valori NULL restano ammessi più volte.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.subscription_transactions'::regclass
      and conname = 'subscription_transactions_provider_payment_key'
  ) then
    alter table public.subscription_transactions
      add constraint subscription_transactions_provider_payment_key
      unique (payment_provider, payment_id);
  end if;
end $$;

create index if not exists idx_transactions_stripe_subscription
  on public.subscription_transactions (stripe_subscription_id)
  where stripe_subscription_id is not null;

create index if not exists idx_transactions_stripe_customer
  on public.subscription_transactions (stripe_customer_id)
  where stripe_customer_id is not null;
