-- Saved amounts in the currency of the event's country.
--
-- 1. A new event takes the currency of its country instead of the column default (EUR):
--    a party in the United Kingdom starts in GBP, in Brazil in BRL, in the Emirates in AED.
--    Only inserts are touched: existing events and later budget changes keep their currency.
-- 2. The celebration budget also accepts AED and BRL, so every country the app offers
--    (it, es, fr, de, gb, us, mx, br, ae, in, jp) can save its own currency.
--
-- Rollback: drop trigger events_currency_from_country on public.events;
--           drop function private.events_currency_from_country(); drop function private.currency_for_country(text);
--           and rerun the DO block below with the two literals swapped (only if no event uses AED or BRL).

create or replace function private.currency_for_country(p_country text) returns text
language sql immutable set search_path = '' as $$
  select case lower(btrim(coalesce(p_country, '')))
    when 'it' then 'EUR' when 'es' then 'EUR' when 'fr' then 'EUR' when 'de' then 'EUR'
    when 'gb' then 'GBP' when 'us' then 'USD' when 'mx' then 'MXN' when 'br' then 'BRL'
    when 'ae' then 'AED' when 'in' then 'INR' when 'jp' then 'JPY' when 'cn' then 'CNY'
    else null end
$$;
revoke all on function private.currency_for_country(text) from public, anon, authenticated;

create or replace function private.events_currency_from_country() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- EUR is the column default, so it is treated as "not chosen" on insert.
  if new.currency is null or new.currency = 'EUR' then
    new.currency := coalesce(private.currency_for_country(new.country), new.currency, 'EUR');
  end if;
  return new;
end
$$;
revoke all on function private.events_currency_from_country() from public, anon, authenticated;

drop trigger if exists events_currency_from_country on public.events;
create trigger events_currency_from_country before insert on public.events
  for each row execute function private.events_currency_from_country();

-- Widen only the currency list of the live mutate_celebration_workspace, whatever the rest of
-- its body is today (other migrations redefine it for new event types). Grants are kept by
-- CREATE OR REPLACE. Fails loudly if the list is not found, instead of silently doing nothing.
do $$
declare
  def text := pg_get_functiondef('public.mutate_celebration_workspace(uuid,uuid,uuid,integer,jsonb)'::regprocedure);
  old_list constant text := $l$('EUR','GBP','USD','MXN','JPY','CNY','INR')$l$;
  new_list constant text := $l$('EUR','GBP','USD','MXN','JPY','CNY','INR','AED','BRL')$l$;
begin
  if position(new_list in def) > 0 then return; end if;
  if position(old_list in def) = 0 then
    raise exception 'mutate_celebration_workspace: currency list not found';
  end if;
  execute replace(def, old_list, new_list);
end
$$;
