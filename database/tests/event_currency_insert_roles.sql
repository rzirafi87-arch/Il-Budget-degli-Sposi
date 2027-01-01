-- Regression: the currency trigger must not block event creation for any role that creates events.
begin;
do $$
declare owner uuid := gen_random_uuid(); ev uuid; ev2 uuid := gen_random_uuid(); cur text;
begin
  insert into auth.users(id, email) values (owner, 'currency-' || owner || '@example.test');

  -- Server routes (service_role): party in the United Kingdom takes GBP.
  set local role service_role;
  insert into public.events(owner_id, name, event_type, country)
    values (owner, 'Synthetic 18th', 'eighteenth', 'gb') returning id, currency into ev, cur;
  reset role;
  if cur is distinct from 'GBP' then raise exception 'service_role insert: expected GBP, got %', cur; end if;

  -- Browser (authenticated, own event): United Kingdom takes GBP.
  perform set_config('request.jwt.claims', json_build_object('sub', owner, 'role', 'authenticated')::text, true);
  set local role authenticated;
  -- No RETURNING: the SELECT policy is not the subject here; read the row back as owner of the test.
  insert into public.events(id, owner_id, name, event_type, country)
    values (ev2, owner, 'Synthetic birthday', 'birthday', 'gb');
  reset role;
  select currency into cur from public.events where id = ev2;
  if cur is distinct from 'GBP' then raise exception 'authenticated insert: expected GBP, got %', cur; end if;

  -- The helper stays closed to clients.
  if has_function_privilege('authenticated', 'private.currency_for_country(text)', 'EXECUTE') then
    raise exception 'currency_for_country must stay closed to authenticated';
  end if;
  raise notice 'event currency trigger: service_role and authenticated inserts OK';
end
$$;
rollback;
