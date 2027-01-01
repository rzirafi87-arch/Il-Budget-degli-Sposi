-- Verifica di 20270101170000_supplier_subscription_billing.sql (nessun dato lasciato).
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

insert into public.suppliers(id,name,category,region,province,city,country_code,source,external_id,verification_status)
values ('72000000-0000-4000-8000-000000000001','Fornitore Prova','photographer','Sicilia','AG','Agrigento','IT','manual','billing-test','TO_CHECK');

-- Senza payment_id si possono avere più righe (NULL distinti).
insert into public.subscription_transactions (supplier_id, tier, amount, payment_provider, payment_id, status)
values ('72000000-0000-4000-8000-000000000001', 'base', 1, 'stripe', null, 'pending'), ('72000000-0000-4000-8000-000000000001', 'base', 1, 'stripe', null, 'pending');

-- Lo stesso pagamento Stripe non si registra due volte.
insert into public.subscription_transactions (supplier_id, tier, amount, payment_provider, payment_id, status)
values ('72000000-0000-4000-8000-000000000001', 'premium', 69.9, 'stripe', 'in_test_1', 'completed');

do $$
begin
  begin
    insert into public.subscription_transactions (supplier_id, tier, amount, payment_provider, payment_id, status)
    values ('72000000-0000-4000-8000-000000000001', 'premium', 69.9, 'stripe', 'in_test_1', 'completed');
    raise exception 'duplicate Stripe payment accepted';
  exception when unique_violation then
    null;
  end;
end $$;

-- Il server (service_role) registra i pagamenti come fa il webhook, con upsert sul vincolo nuovo.
set local role service_role;
insert into public.subscription_transactions (supplier_id, tier, amount, payment_provider, payment_id, status, stripe_customer_id, stripe_subscription_id)
values ('72000000-0000-4000-8000-000000000001', 'base', 29.9, 'stripe', 'in_test_2', 'completed', 'cus_test', 'sub_test')
on conflict (payment_provider, payment_id) do nothing;
insert into public.subscription_transactions (supplier_id, tier, amount, payment_provider, payment_id, status)
values ('72000000-0000-4000-8000-000000000001', 'base', 29.9, 'stripe', 'in_test_2', 'completed')
on conflict (payment_provider, payment_id) do nothing;
do $$
begin
  if (select count(*) from public.subscription_transactions where payment_id = 'in_test_2') <> 1 then
    raise exception 'service_role upsert not idempotent';
  end if;
end $$;
reset role;

-- Un utente collegato (authenticated) non può registrare pagamenti da solo.
set local role authenticated;
do $$
begin
  begin
    insert into public.subscription_transactions (supplier_id, tier, amount, payment_provider, payment_id, status)
    values ('72000000-0000-4000-8000-000000000001', 'premium_plus', 0, 'stripe', 'in_fake', 'completed');
    raise exception 'authenticated insert accepted';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- Gli anonimi continuano a non poter leggere nulla.
do $$
begin
  if has_table_privilege('anon', 'public.subscription_transactions', 'select') then
    raise exception 'anon can read subscription_transactions';
  end if;
end $$;

rollback;
\echo 'supplier_subscription_billing: OK'
