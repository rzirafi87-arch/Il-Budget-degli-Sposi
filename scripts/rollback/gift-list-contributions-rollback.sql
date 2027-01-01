-- Rollback of 20270101151000_gift_list_contributions.sql and 20270101150000_celebration_gifts_every_party.sql.
-- Safe to run twice. Removes the collection shares on gifts of the gift list (informational rows only)
-- and takes the gift keys off the celebration validator, back to baby shower (gifts) and
-- retirement (groupGift, contributions) only. Before running it in Production, remove those keys from
-- the saved plans of other event types, or those plans will no longer validate when saved.
drop table if exists public.gift_list_contributions;
drop function if exists private.gift_list_contribution_guard();
do $rollback$
declare
  src text;
  addition constant text := $b$
 -- Gift list and collection are allowed on every celebration (the app shows them on private parties).
 allowed:=allowed||array['gifts','groupGift','contributions'];$b$;
begin
  if to_regprocedure('private.valid_celebration_details(text,jsonb)') is null then return; end if;
  src := pg_get_functiondef('private.valid_celebration_details(text,jsonb)'::regprocedure);
  if position(addition in src) = 0 then return; end if;
  execute replace(src, addition, '');
end
$rollback$;
revoke all on function private.valid_celebration_details(text,jsonb) from public,anon,authenticated;
