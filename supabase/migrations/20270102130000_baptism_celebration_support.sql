-- Battesimo (baptism) moves to the same celebration page as the other ceremonies
-- (First Communion, Confirmation). Each function is patched from its live text, so later
-- changes made by other migrations are kept. Every replacement must find its anchor or the
-- migration fails loudly; applying it twice is a no-op.
-- No data changes: Production has no baptism event. The old family planner tables
-- (baptism_family_plans and its functions) are left as they are.
-- Rollback: scripts/rollback/baptism-celebration-rollback.sql (swaps the same literals back).
do $migration$
declare
  f record;
  src text;
  list_old constant text := $a$'bachelorette-party','graduation','communion','confirmation','anniversary'$a$;
  list_new constant text := $a$'bachelorette-party','graduation','communion','confirmation','baptism','anniversary'$a$;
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

  -- Plan rules: home, restaurant or hall like the birthday; no age, like the other ceremonies.
  src := pg_get_functiondef('private.valid_celebration_party_plan(jsonb)'::regprocedure);
  if position($a$('birthday','fifty','eighteenth','baptism') and$a$ in src) = 0 then
    if position($a$p->>'eventType' in ('birthday','fifty','eighteenth') and$a$ in src) = 0
    or position($a$('bachelor-party','bachelorette-party','graduation','communion','confirmation') and p->'age'$a$ in src) = 0 then
      raise exception 'valid_celebration_party_plan: scenario or age anchor not found';
    end if;
    src := replace(src, $a$p->>'eventType' in ('birthday','fifty','eighteenth') and$a$, $a$p->>'eventType' in ('birthday','fifty','eighteenth','baptism') and$a$);
    src := replace(src, $a$('bachelor-party','bachelorette-party','graduation','communion','confirmation') and p->'age'$a$,
                        $a$('bachelor-party','bachelorette-party','graduation','communion','confirmation','baptism') and p->'age'$a$);
    execute src;
  end if;

  -- Default event name.
  src := pg_get_functiondef('public.create_celebration_preview(uuid,uuid,text,text,text,jsonb)'::regprocedure);
  if position($a$when 'baptism' then$a$ in src) = 0 then
    if position($a$ when 'confirmation' then ($a$ in src) = 0 then
      raise exception 'create_celebration_preview: name anchor not found';
    end if;
    execute replace(src, $a$ when 'confirmation' then ($a$,
      $a$ when 'baptism' then ('{"it": "Battesimo", "en": "Baptism", "fr": "Baptême", "es": "Bautizo", "de": "Taufe"}'::jsonb)->>p_language when 'confirmation' then ($a$);
  end if;

  -- Godfather or godmother, like the Confirmation.
  src := pg_get_functiondef('private.valid_celebration_details(text,jsonb)'::regprocedure);
  if position($a$when 'baptism' then array['sponsor']$a$ in src) = 0 then
    if position($a$when 'confirmation' then array['sponsor']$a$ in src) = 0 then
      raise exception 'valid_celebration_details: anchor not found';
    end if;
    execute replace(src, $a$when 'confirmation' then array['sponsor']$a$, $a$when 'confirmation' then array['sponsor'] when 'baptism' then array['sponsor']$a$);
  end if;

  -- Guest page: a separate reply for the church ceremony, like the other ceremonies.
  src := pg_get_functiondef('public.submit_event_rsvp(text,uuid,text,jsonb)'::regprocedure);
  if position($a$'confirmation', 'baptism')$a$ in src) = 0 then
    if position($a$ceremony := etype in ('graduation', 'communion', 'confirmation');$a$ in src) = 0 then
      raise exception 'submit_event_rsvp: ceremony anchor not found';
    end if;
    execute replace(src, $a$ceremony := etype in ('graduation', 'communion', 'confirmation');$a$, $a$ceremony := etype in ('graduation', 'communion', 'confirmation', 'baptism');$a$);
  end if;
end
$migration$;
