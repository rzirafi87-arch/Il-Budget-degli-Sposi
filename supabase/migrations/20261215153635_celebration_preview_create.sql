begin;
-- Preview-only caller; existing public registration remains disabled for these types.
-- Event and initial plan are committed together. A lost HTTP response can be
-- retried with the same client UUID without creating a second event.
create function public.create_celebration_preview(
 p_event_id uuid, p_actor_id uuid, p_public_id text,
 p_country text, p_language text, p_plan jsonb
) returns uuid language plpgsql security definer set search_path='' as $$
declare existing_owner uuid; existing_plan jsonb; existing_revision integer;
 existing_country text; existing_language text;
begin
 if p_actor_id is null or p_event_id is null then
  raise exception 'AUTHENTICATION_REQUIRED' using errcode='42501';
 end if;
 if p_country is null or p_country !~ '^[A-Z]{2}$'
 or p_language is null or p_language not in ('it','en','fr','es','de')
 or p_public_id is null or p_public_id !~ '^[A-Za-z0-9_-]{20,64}$'
 or not private.valid_celebration_party_plan(p_plan) then
  raise exception 'INVALID_CELEBRATION_PLAN' using errcode='22023';
 end if;
 -- Serialize retries even before the event row exists.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_event_id::text,0));
 select owner_id,country,language into existing_owner,existing_country,existing_language
 from public.events where id=p_event_id for update;
 if found then
  if existing_owner is distinct from p_actor_id
  or private.event_access_role_for_actor(p_event_id,p_actor_id) is null then
   raise exception 'EVENT_UNAVAILABLE' using errcode='42501';
  end if;
  select plan,revision into existing_plan,existing_revision
  from public.celebration_party_plans where event_id=p_event_id for update;
  if existing_revision=1 and existing_plan=p_plan
  and existing_country=p_country and existing_language=p_language then return p_event_id; end if;
  raise exception 'CELEBRATION_CREATE_CONFLICT' using errcode='40001';
 end if;
 insert into public.events(id,owner_id,public_id,event_type,name,country,language,event_date)
 values(p_event_id,p_actor_id,p_public_id,p_plan->>'eventType',
 case p_language
 when 'it' then case p_plan->>'eventType' when 'fifty' then 'Festa dei 50 anni' else 'Compleanno' end
 when 'fr' then case p_plan->>'eventType' when 'fifty' then 'Fête des 50 ans' else 'Anniversaire' end
 when 'es' then case p_plan->>'eventType' when 'fifty' then 'Fiesta de los 50 años' else 'Cumpleaños' end
 when 'de' then case p_plan->>'eventType' when 'fifty' then '50. Geburtstag' else 'Geburtstag' end
 else case p_plan->>'eventType' when 'fifty' then '50th birthday' else 'Birthday' end end,
 p_country,p_language,(p_plan->>'eventDate')::date);
 -- The existing events_create_owner_membership trigger maintains membership.
 perform public.save_celebration_party_plan(p_event_id,p_actor_id,0,p_plan);
 return p_event_id;
end $$;
revoke all on function public.create_celebration_preview(uuid,uuid,text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.create_celebration_preview(uuid,uuid,text,text,text,jsonb) to service_role;
commit;
