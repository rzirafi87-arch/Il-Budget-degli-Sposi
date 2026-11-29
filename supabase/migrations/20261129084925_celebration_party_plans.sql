begin;
-- Draft isolated Preview persistence; no expenses, deposits or public capability changes.
create table public.celebration_party_plans (
 event_id uuid primary key references public.events(id) on delete cascade,
 revision integer not null default 1 check(revision>0),
 plan jsonb not null check(jsonb_typeof(plan)='object'),
 request_plan jsonb not null, base_revision integer not null check(base_revision>=0)
);
alter table public.celebration_party_plans enable row level security;
revoke all on public.celebration_party_plans from public,anon,authenticated;
grant select on public.celebration_party_plans to service_role;

create function private.valid_celebration_party_plan(p jsonb)
returns boolean language plpgsql immutable set search_path='' as $$
declare k text; v jsonb; item jsonb; day date; stamp timestamp; expected_keys text[]:=array['version','eventType','role','scenario','celebrantName','age','eventDate','startTime','venue','address','replyBy','replyContact','theme','privateNotes','programme','completed'];
begin
 if jsonb_typeof(p) is distinct from 'object' or octet_length(p::text)>50000
 or (select count(*) from jsonb_object_keys(p))<>array_length(expected_keys,1)
 or not (p ?& expected_keys) or p->'version' is distinct from '1'::jsonb
 or coalesce(p->>'eventType','') not in ('birthday','fifty')
 or coalesce(p->>'role','') not in ('celebrant','organizer')
 or coalesce(p->>'scenario','') not in ('home','restaurant','hall','undecided') then return false;end if;
 foreach k in array array['celebrantName','venue','address','replyContact','theme','privateNotes'] loop
  if jsonb_typeof(p->k) is distinct from 'string' or length(p->>k)>(case k when 'celebrantName' then 120 when 'venue' then 200 when 'address' then 300 when 'replyContact' then 200 when 'theme' then 120 else 4000 end)
  or (p->>k)~'[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]' or (k<>'privateNotes' and (p->>k)~'[\r\n]') then return false;end if;
 end loop;
 if p->'age'<>'null'::jsonb then
  if jsonb_typeof(p->'age')<>'number' or (p->>'age')::numeric<>trunc((p->>'age')::numeric) or (p->>'age')::numeric<0 or (p->>'age')::numeric>130 then return false;end if;
 end if;
 if p->>'eventType'='fifty' and p->'age' is distinct from '50'::jsonb then return false;end if;
 foreach k in array array['eventDate','replyBy'] loop
  if p->k<>'null'::jsonb then
   if jsonb_typeof(p->k)<>'string' or (p->>k)!~'^(19|20|21)[0-9]{2}-[0-9]{2}-[0-9]{2}$' then return false;end if;
   day:=(p->>k)::date;
   if to_char(day,'YYYY-MM-DD')<>p->>k then return false;end if;
  end if;
 end loop;
 if p->>'replyBy'>p->>'eventDate' then return false;end if;
 if jsonb_typeof(p->'startTime')<>'string' or (p->>'startTime'<>'' and p->>'startTime'!~'^([01][0-9]|2[0-3]):[0-5][0-9]$') then return false;end if;
 if jsonb_typeof(p->'programme') is distinct from 'array' or jsonb_array_length(p->'programme')>40 or jsonb_typeof(p->'completed') is distinct from 'object' then return false;end if;
 if (select count(*) from jsonb_array_elements(p->'programme'))<>(select count(distinct x->>'id') from jsonb_array_elements(p->'programme') x) then return false;end if;
 for item in select value from jsonb_array_elements(p->'programme') loop
  if jsonb_typeof(item)<>'object' or not (item ?& array['id','title','at']) or (select count(*) from jsonb_object_keys(item))<>3
   or jsonb_typeof(item->'id')<>'string' or item->>'id'!~'^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$'
   or jsonb_typeof(item->'title')<>'string' or btrim(item->>'title')='' or length(item->>'title')>160 or (item->>'title')~'[\x01-\x1F\x7F]'
   or jsonb_typeof(item->'at')<>'string' or item->>'at'!~'^(19|20|21)[0-9]{2}-[0-9]{2}-[0-9]{2}T([01][0-9]|2[0-3]):[0-5][0-9]$' then return false;end if;
  stamp:=(item->>'at')::timestamp;
  if to_char(stamp,'YYYY-MM-DD"T"HH24:MI')<>item->>'at' then return false;end if;
  if p->>'eventDate' is not null and stamp<(p->>'eventDate')::date+coalesce(nullif(p->>'startTime',''),'00:00')::time then return false;end if;
 end loop;
 for k,v in select key,value from jsonb_each(p->'completed') loop
  if k not in ('prepare','invite','replies','final','party','close') or jsonb_typeof(v)<>'boolean' then return false;end if;
 end loop;
 return true;
exception when others then return false;
end $$;
revoke all on function private.valid_celebration_party_plan(jsonb) from public,anon,authenticated;

create function public.save_celebration_party_plan(p_event_id uuid,p_actor_id uuid,p_revision integer,p_plan jsonb)
returns integer language plpgsql security definer set search_path='' as $$
declare event_kind text; current_rev integer; prior_base integer; prior_plan jsonb;
begin
 if p_actor_id is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='42501';end if;
 if p_revision is null or p_revision<0 or p_revision>=2147483647 or not private.valid_celebration_party_plan(p_plan) then raise exception 'INVALID_CELEBRATION_PLAN' using errcode='22023';end if;
 select case event_type::text when 'BIRTHDAY' then 'birthday' when 'FIFTY' then 'fifty' else event_type::text end into event_kind from public.events where id=p_event_id for update;
 if not found then raise exception 'EVENT_UNAVAILABLE' using errcode='42501';end if;
 perform 1 from public.event_members where event_id=p_event_id and user_id=p_actor_id for share;
 if private.event_access_role_for_actor(p_event_id,p_actor_id) is null or event_kind not in ('birthday','fifty') or event_kind is distinct from p_plan->>'eventType' then raise exception 'EVENT_UNAVAILABLE' using errcode='42501';end if;
 select revision,base_revision,request_plan into current_rev,prior_base,prior_plan from public.celebration_party_plans where event_id=p_event_id for update;
 if found then
  -- Exact JSON comparison avoids hash-collision dependence for idempotency.
  if prior_base=p_revision and prior_plan=p_plan then return current_rev;end if;
  if current_rev<>p_revision then raise exception 'CELEBRATION_PLAN_CONFLICT' using errcode='40001';end if;
  update public.celebration_party_plans set plan=p_plan,revision=revision+1,request_plan=p_plan,base_revision=p_revision where event_id=p_event_id returning revision into current_rev;
 else
  if p_revision<>0 then raise exception 'CELEBRATION_PLAN_CONFLICT' using errcode='40001';end if;
  insert into public.celebration_party_plans(event_id,plan,request_plan,base_revision) values(p_event_id,p_plan,p_plan,p_revision) returning revision into current_rev;
 end if;
 update public.events set event_date=(p_plan->>'eventDate')::date where id=p_event_id;
 return current_rev;
end $$;
revoke all on function public.save_celebration_party_plan(uuid,uuid,integer,jsonb) from public,anon,authenticated;
grant execute on function public.save_celebration_party_plan(uuid,uuid,integer,jsonb) to service_role;
commit;
