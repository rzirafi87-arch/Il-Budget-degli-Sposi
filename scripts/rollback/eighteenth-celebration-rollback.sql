-- Rollback of 20270101180000_eighteenth_celebration_support.sql: removes 'eighteenth' from the
-- celebration functions by swapping back the same literals. Run only if no eighteenth event has a
-- celebration plan (select count(*) from public.celebration_party_plans where plan->>'eventType'='eighteenth').
do $rollback$
declare f record; src text;
begin
  for f in select unnest(array[
    'private.bump_celebration_workspace()',
    'private.valid_celebration_party_plan(jsonb)',
    'public.save_celebration_party_plan(uuid,uuid,integer,jsonb)',
    'public.read_celebration_workspace(uuid,uuid)',
    'public.mutate_celebration_workspace(uuid,uuid,uuid,integer,jsonb)',
    'public.create_celebration_preview(uuid,uuid,text,text,text,jsonb)',
    'private.valid_celebration_details(text,jsonb)'
  ]) as sig loop
    src := pg_get_functiondef(f.sig::regprocedure);
    src := replace(src, $a$'birthday','fifty','eighteenth','bachelor-party'$a$, $a$'birthday','fifty','bachelor-party'$a$);
    src := replace(src, $a$('birthday','fifty','eighteenth') and$a$, $a$('birthday','fifty') and$a$);
    src := replace(src, $a$
 if p->>'eventType'='eighteenth' and p->'age' is distinct from '18'::jsonb then return false;end if;$a$, '');
    src := replace(src, $a$ when 'eighteenth' then 'Diciottesimo'$a$, '');
    src := replace(src, $a$ when 'eighteenth' then '18e anniversaire'$a$, '');
    src := replace(src, $a$ when 'eighteenth' then 'Fiesta de 18 años'$a$, '');
    src := replace(src, $a$ when 'eighteenth' then '18. Geburtstag'$a$, '');
    src := replace(src, $a$ when 'eighteenth' then '18th birthday'$a$, '');
    src := replace(src, $a$ when 'eighteenth' then array['split']$a$, '');
    execute src;
  end loop;
end
$rollback$;
