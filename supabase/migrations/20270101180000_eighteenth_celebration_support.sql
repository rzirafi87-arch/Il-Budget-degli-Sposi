-- Diciottesimo (eighteenth) moves to the same celebration page as birthday and fifty.
-- Each function is patched from its live text (other migrations keep changing them), so the
-- patch keeps their later changes. Every replacement must find its anchor or the migration
-- fails loudly; applying it twice is a no-op.
-- No data changes: existing eighteenth events (no celebration plan yet) simply become readable
-- by the celebration workspace; their plan starts empty.
-- Rollback: scripts/rollback/eighteenth-celebration-rollback.sql (swaps the same literals back).
do $migration$
declare
  f record;
  src text;
  list_old constant text := $a$'birthday','fifty','bachelor-party'$a$;
  list_new constant text := $a$'birthday','fifty','eighteenth','bachelor-party'$a$;
begin
  for f in select unnest(array[
    'private.bump_celebration_workspace()',
    'private.valid_celebration_party_plan(jsonb)',
    'public.save_celebration_party_plan(uuid,uuid,integer,jsonb)',
    'public.read_celebration_workspace(uuid,uuid)',
    'public.mutate_celebration_workspace(uuid,uuid,uuid,integer,jsonb)'
  ]) as sig loop
    src := pg_get_functiondef(f.sig::regprocedure);
    if position(list_new in src) > 0 then continue; end if;
    if position(list_old in src) = 0 then
      raise exception '%: celebration type list not found', f.sig;
    end if;
    execute replace(src, list_old, list_new);
  end loop;

  -- Plan rules: same places as birthday, age fixed at 18.
  src := pg_get_functiondef('private.valid_celebration_party_plan(jsonb)'::regprocedure);
  if position($a$'eighteenth' and p->'age'$a$ in src) = 0 then
    if position($a$p->>'eventType' in ('birthday','fifty') and$a$ in src) = 0
    or position($a$ if p->>'eventType'='fifty' and p->'age' is distinct from '50'::jsonb then return false;end if;$a$ in src) = 0 then
      raise exception 'valid_celebration_party_plan: scenario or age anchor not found';
    end if;
    src := replace(src, $a$p->>'eventType' in ('birthday','fifty') and$a$, $a$p->>'eventType' in ('birthday','fifty','eighteenth') and$a$);
    src := replace(src,
      $a$ if p->>'eventType'='fifty' and p->'age' is distinct from '50'::jsonb then return false;end if;$a$,
      $a$ if p->>'eventType'='fifty' and p->'age' is distinct from '50'::jsonb then return false;end if;
 if p->>'eventType'='eighteenth' and p->'age' is distinct from '18'::jsonb then return false;end if;$a$);
    execute src;
  end if;

  -- Default event name.
  src := pg_get_functiondef('public.create_celebration_preview(uuid,uuid,text,text,text,jsonb)'::regprocedure);
  if position($a$when 'eighteenth' then 'Diciottesimo'$a$ in src) = 0 then
    if position($a$when 'fifty' then 'Festa dei 50 anni' else$a$ in src) = 0 then
      raise exception 'create_celebration_preview: name anchor not found';
    end if;
    src := replace(src, $a$when 'fifty' then 'Festa dei 50 anni' else$a$, $a$when 'fifty' then 'Festa dei 50 anni' when 'eighteenth' then 'Diciottesimo' else$a$);
    src := replace(src, $a$when 'fifty' then 'Fête des 50 ans' else$a$, $a$when 'fifty' then 'Fête des 50 ans' when 'eighteenth' then '18e anniversaire' else$a$);
    src := replace(src, $a$when 'fifty' then 'Fiesta de los 50 años' else$a$, $a$when 'fifty' then 'Fiesta de los 50 años' when 'eighteenth' then 'Fiesta de 18 años' else$a$);
    src := replace(src, $a$when 'fifty' then '50. Geburtstag' else$a$, $a$when 'fifty' then '50. Geburtstag' when 'eighteenth' then '18. Geburtstag' else$a$);
    src := replace(src, $a$when 'fifty' then '50th birthday' else$a$, $a$when 'fifty' then '50th birthday' when 'eighteenth' then '18th birthday' else$a$);
    execute src;
  end if;

  -- Shared expenses like the other private parties (gifts are already allowed everywhere).
  src := pg_get_functiondef('private.valid_celebration_details(text,jsonb)'::regprocedure);
  if position($a$when 'eighteenth' then array['split']$a$ in src) = 0 then
    if position($a$when 'fifty' then array['split']$a$ in src) = 0 then
      raise exception 'valid_celebration_details: anchor not found';
    end if;
    execute replace(src, $a$when 'fifty' then array['split']$a$, $a$when 'fifty' then array['split'] when 'eighteenth' then array['split']$a$);
  end if;
end
$migration$;
