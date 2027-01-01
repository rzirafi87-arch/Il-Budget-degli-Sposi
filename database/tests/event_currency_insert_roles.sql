-- Regression: the currency trigger must not block event creation for any role that creates events.
begin;
do $$
declare owner uuid := gen_random_uuid(); ev uuid; cur text;
begin
  insert into auth.users(id, email) values (owner, 'currency-' || owner || '@example.test');

  -- Server routes (service_role): party in the United Kingdom takes GBP.
  set local role service_role;
  insert into public.events(owner_id, name, event_type, country)
    values (owner, 'Synthetic 18th', 'eighteenth', 'gb') returning id, currency into ev, cur;
  reset role;
  if cur is distinct from 'GBP' then raise exception 'service_role insert: expected GBP, got %', cur; end if;

  -- Browser (authenticated, own event): Italy keeps EUR.
  perform set_config('request.jwt.claims', json_build_object('sub', owner, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.events(owner_id, name, event_type, country)
    values (owner, 'Synthetic birthday', 'birthday', 'it') returning currency into cur;
  reset role;
  if cur is distinct from 'EUR' then raise exception 'authenticated insert: expected EUR, got %', cur; end if;

  -- The helper stays closed to clients.
  if has_function_privilege('authenticated', 'private.currency_for_country(text)', 'EXECUTE') then
    raise exception 'currency_for_country must stay closed to authenticated';
  end if;
  raise notice 'event currency trigger: service_role and authenticated inserts OK';
end
$$;
rollback;
