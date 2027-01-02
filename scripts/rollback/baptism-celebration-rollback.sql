-- Rollback of 20270102130000_baptism_celebration_support.sql: removes 'baptism' from the
-- celebration functions by swapping back the same literals. Run only if no baptism event has a
-- celebration plan (select count(*) from public.celebration_party_plans where plan->>'eventType'='baptism').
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
    'private.valid_celebration_details(text,jsonb)',
    'public.submit_event_rsvp(text,uuid,text,jsonb)'
  ]) as sig loop
    src := pg_get_functiondef(f.sig::regprocedure);
    src := replace(src, $a$'confirmation','baptism','anniversary'$a$, $a$'confirmation','anniversary'$a$);
    src := replace(src, $a$('birthday','fifty','eighteenth','baptism') and$a$, $a$('birthday','fifty','eighteenth') and$a$);
    src := replace(src, $a$'communion','confirmation','baptism') and p->'age'$a$, $a$'communion','confirmation') and p->'age'$a$);
    src := replace(src, $a$ when 'baptism' then ('{"it": "Battesimo", "en": "Baptism", "fr": "Baptême", "es": "Bautizo", "de": "Taufe"}'::jsonb)->>p_language$a$, '');
    src := replace(src, $a$ when 'baptism' then array['sponsor']$a$, '');
    src := replace(src, $a$'confirmation', 'baptism');$a$, $a$'confirmation');$a$);
    execute src;
  end loop;
end
$rollback$;
