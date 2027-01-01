-- Rollback di 20270101150000_supplier_subscription_billing.sql
drop index if exists public.idx_transactions_stripe_customer;
drop index if exists public.idx_transactions_stripe_subscription;
alter table public.subscription_transactions
  drop constraint if exists subscription_transactions_provider_payment_key;
alter table public.subscription_transactions
  drop column if exists stripe_subscription_id,
  drop column if exists stripe_customer_id;
