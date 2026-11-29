begin;
-- Preview only. The client-generated UUID is an idempotency key, never authority.
create function public.create_celebration(p_event_id uuid,p_actor_id uuid,p_public_id text,p_name text,p_language text,p_plan jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare existing public.events%rowtype;
begin
 if p_actor_id is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='42501';end if;
 if p_event_id is null or p_public_id is null or p_public_id !~ '^[A-Za-z0-9_-]{8,64}$'
 or p_name is null or btrim(p_name)='' or length(p_name)>120 or p_name~'[\x01-\x1F\x7F]'
 or p_language is null or p_language not in ('it','en','fr','es','de')
 or not private.valid_celebration_party_plan(p_plan) then
  raise exception 'INVALID_CELEBRATION' using errcode='22023';
 end if;
 -- Serialize retries, including concurrent first inserts, without locking other events.
 perform pg_advisory_xact_lock(hashtextextended(p_event_id::text,0));
 select * into existing from public.events where id=p_event_id for update;
 if found then
  if existing.owner_id is distinct from p_actor_id then raise exception 'EVENT_UNAVAILABLE' using errcode='42501';end if;
  if existing.name is distinct from p_name or existing.language is distinct from p_language
   or existing.event_type::text is distinct from p_plan->>'eventType'
   or not exists(select 1 from public.celebration_party_plans where event_id=p_event_id and base_revision=0 and request_plan=p_plan) then
   raise exception 'CELEBRATION_CREATE_CONFLICT' using errcode='40001';
  end if;
  return p_event_id;
 end if;
 insert into public.events(id,owner_id,public_id,name,event_type,language,event_date)
 values(p_event_id,p_actor_id,p_public_id,p_name,p_plan->>'eventType',p_language,(p_plan->>'eventDate')::date);
 perform public.save_celebration_party_plan(p_event_id,p_actor_id,0,p_plan);
 return p_event_id;
end $$;
revoke all on function public.create_celebration(uuid,uuid,text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.create_celebration(uuid,uuid,text,text,text,jsonb) to service_role;
commit;
