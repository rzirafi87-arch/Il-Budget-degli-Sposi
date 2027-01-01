-- Verifica di 20270101090000_supplier_subscription_billing.sql (nessun dato lasciato).
begin;

do $$
begin
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'subscription_transactions'
                   and column_name = 'stripe_customer_id') then
    raise exception 'stripe_customer_id missing';
  end if;
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'subscription_transactions'
                   and column_name = 'stripe_subscription_id') then
    raise exception 'stripe_subscription_id missing';
  end if;
end $$;

-- Senza payment_id si possono avere più righe (NULL distinti).
insert into public.subscription_transactions (tier, amount, payment_provider, payment_id, status)
values ('base', 1, 'stripe', null, 'pending'), ('base', 1, 'stripe', null, 'pending');

-- Lo stesso pagamento Stripe non si registra due volte.
insert into public.subscription_transactions (tier, amount, payment_provider, payment_id, status)
values ('premium', 69.9, 'stripe', 'in_test_1', 'completed');

do $$
begin
  begin
    insert into public.subscription_transactions (tier, amount, payment_provider, payment_id, status)
    values ('premium', 69.9, 'stripe', 'in_test_1', 'completed');
    raise exception 'duplicate Stripe payment accepted';
  exception when unique_violation then
    null;
  end;
end $$;

-- Gli anonimi continuano a non poter leggere nulla.
do $$
begin
  if has_table_privilege('anon', 'public.subscription_transactions', 'select') then
    raise exception 'anon can read subscription_transactions';
  end if;
end $$;

rollback;
\echo 'supplier_subscription_billing: OK'
