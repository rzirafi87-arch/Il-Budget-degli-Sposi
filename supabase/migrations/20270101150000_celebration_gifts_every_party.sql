-- Gift list and collection (colletta) on every celebration.
-- Until now "gifts" was accepted only on the baby shower and "groupGift"/"contributions" only on
-- the retirement. The item rules are unchanged (already in private.valid_celebration_details);
-- only the list of allowed keys grows, like "split". No payments: amounts are reminders only.
--
-- The function is patched from its current text instead of being rewritten in full, so that it
-- keeps any change another migration made to it in the meantime. The patch fails loudly if the
-- anchor line is missing, and is a no-op when applied twice.
-- Rollback: scripts/rollback/gift-list-contributions-rollback.sql (reverses this patch the same way).
do $migration$
declare
  src text;
  anchor constant text := $a$ if not 'split'=any(allowed) then allowed:=allowed||array['split'];end if;$a$;
  addition constant text := $b$
 -- Gift list and collection are allowed on every celebration (the app shows them on private parties).
 allowed:=allowed||array['gifts','groupGift','contributions'];$b$;
begin
  src := pg_get_functiondef('private.valid_celebration_details(text,jsonb)'::regprocedure);
  if position(addition in src) > 0 then
    return;
  end if;
  if position(anchor in src) = 0 then
    raise exception 'valid_celebration_details: anchor line not found, patch not applied';
  end if;
  execute replace(src, anchor, anchor || addition);
end
$migration$;
revoke all on function private.valid_celebration_details(text,jsonb) from public,anon,authenticated;
