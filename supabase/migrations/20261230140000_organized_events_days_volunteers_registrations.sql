begin;
-- Multi-day organised events, volunteers, registrations and entrance check-in
-- (Rocco, 30 December 2026: "Devi fare tutto quindi segui un tuo metro e sviluppa ciò che serve").
-- 1. private.valid_celebration_details: concert, fair, historical re-enactment, municipal event and
--    food festival accept "days" (dates with opening hours) and "volunteers" (name, contact, task,
--    days of their shifts, confirmed) in the plan details. Same rules as before for every other key.
-- 2. Two new tables, reached only by server routes with the service role: one registration link per
--    event (public sign-up token and a separate token for the volunteers at the entrance) and the
--    registrations, each with a short code to show at the entrance and the days checked in.
-- No existing row changes. Off in Production until EVENT_REGISTRATIONS_PUBLIC=1 is set.
-- Rollback: scripts/rollback/event-registrations-rollback.sql.
create or replace function private.valid_celebration_details(t text, d jsonb)
returns boolean language plpgsql immutable set search_path='' as $$
declare k text; x jsonb; y jsonb; ids text[]; allowed text[]; people text[]; days text[]:=array[]::text[]; dates text[]:=array[]::text[];
begin
 if jsonb_typeof(d) is distinct from 'object' or octet_length(d::text)>40000 then return false;end if;
 allowed:=case t when 'graduation' then array['proclamation'] when 'confirmation' then array['sponsor']
  when 'communion' then array['advancedBy','reimbursements'] when 'corporate' then array['team','approval']
  when 'charity-gala' then array['funds'] when 'baby-shower' then array['games','gifts']
  when 'retirement' then array['groupGift','contributions'] when 'club-night' then array['booking','split','income']
  when 'friends-trip' then array['split'] when 'bachelor-party' then array['split'] when 'bachelorette-party' then array['split']
  when 'birthday' then array['split'] when 'fifty' then array['split'] when 'concert' then array['split','income','days','volunteers']
  when 'fair' then array['income','days','volunteers'] when 'historical-reenactment' then array['income','days','volunteers']
  when 'municipal-event' then array['income','days','volunteers'] when 'food-festival' then array['income','days','volunteers'] else array[]::text[] end;
 -- Shared expenses are allowed on every celebration; the app shows them when friends organise for someone else.
 if not 'split'=any(allowed) then allowed:=allowed||array['split'];end if;
 for k in select jsonb_object_keys(d) loop
  if not k=any(allowed) then return false;end if;
 end loop;
 if d ? 'proclamation' then
  x:=d->'proclamation';
  if jsonb_typeof(x) is distinct from 'object' or (select array_agg(j order by j) from jsonb_object_keys(x) j)<>array['date','place','time']
   or (x->'date'<>'null'::jsonb and not private.valid_celebration_day(x->'date'))
   or jsonb_typeof(x->'time')<>'string' or (x->>'time'<>'' and x->>'time'!~'^([01][0-9]|2[0-3]):[0-5][0-9]$')
   or not private.valid_celebration_text(x->'place',200,false) then return false;end if;
 end if;
 if d ? 'sponsor' then
  x:=d->'sponsor';
  if jsonb_typeof(x) is distinct from 'object' or (select array_agg(j order by j) from jsonb_object_keys(x) j)<>array['name','role']
   or not private.valid_celebration_text(x->'name',120,false) or coalesce(x->>'role','') not in ('godfather','godmother') then return false;end if;
 end if;
 if d ? 'advancedBy' and coalesce(d->>'advancedBy','') not in ('family_a','family_b') then return false;end if;
 if d ? 'approval' then
  x:=d->'approval';
  if jsonb_typeof(x) is distinct from 'object' or (select array_agg(j order by j) from jsonb_object_keys(x) j)<>array['by','date','note','status']
   or coalesce(x->>'status','') not in ('draft','pending','approved','rejected') or not private.valid_celebration_text(x->'by',120,false)
   or (x->'date'<>'null'::jsonb and not private.valid_celebration_day(x->'date')) or not private.valid_celebration_text(x->'note',300,false) then return false;end if;
 end if;
 if d ? 'groupGift' then
  x:=d->'groupGift';
  if jsonb_typeof(x) is distinct from 'object' or (select array_agg(j order by j) from jsonb_object_keys(x) j)<>array['description','target']
   or not private.valid_celebration_text(x->'description',200,false)
   or (x->'target'<>'null'::jsonb and not private.valid_celebration_amount(x->'target')) then return false;end if;
 end if;
 foreach k in array array['reimbursements','team','funds','games','gifts','contributions','income'] loop
  if d ? k then
   if jsonb_typeof(d->k) is distinct from 'array' or jsonb_array_length(d->k)>100 then return false;end if;
   ids:=array[]::text[];
   for x in select value from jsonb_array_elements(d->k) loop
    if jsonb_typeof(x) is distinct from 'object' or jsonb_typeof(x->'id') is distinct from 'string' or x->>'id'!~'^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$' or x->>'id'=any(ids) then return false;end if;
    ids:=ids||(x->>'id');
    if k='reimbursements' and ((select array_agg(j order by j) from jsonb_object_keys(x) j)<>array['amount','date','from','id','note']
     or coalesce(x->>'from','') not in ('family_a','family_b') or not private.valid_celebration_amount(x->'amount')
     or not private.valid_celebration_day(x->'date') or not private.valid_celebration_text(x->'note',300,false)) then return false;end if;
    if k='team' and ((select array_agg(j order by j) from jsonb_object_keys(x) j)<>array['id','name','role']
     or not private.valid_celebration_text(x->'name',120,true) or coalesce(x->>'role','') not in ('lead','organizer','approver','contributor')) then return false;end if;
    if k='funds' and ((select array_agg(j order by j) from jsonb_object_keys(x) j)<>array['amount','date','id','kind','note','source']
     or coalesce(x->>'kind','') not in ('sponsorship','pledge','received') or not private.valid_celebration_text(x->'source',200,true)
     or not private.valid_celebration_amount(x->'amount') or (x->'date'<>'null'::jsonb and not private.valid_celebration_day(x->'date'))
     or not private.valid_celebration_text(x->'note',300,false)) then return false;end if;
    if k='games' and ((select array_agg(j order by j) from jsonb_object_keys(x) j)<>array['id','name','note']
     or not private.valid_celebration_text(x->'name',120,true) or not private.valid_celebration_text(x->'note',300,false)) then return false;end if;
    if k='gifts' and ((select array_agg(j order by j) from jsonb_object_keys(x) j)<>array['giver','id','item','status']
     or not private.valid_celebration_text(x->'item',200,true) or not private.valid_celebration_text(x->'giver',120,false)
     or coalesce(x->>'status','') not in ('wanted','promised','received')) then return false;end if;
    if k='income' and ((select array_agg(j order by j) from jsonb_object_keys(x) j)<>array['amount','date','id','kind','note','received','source']
     or coalesce(x->>'kind','') not in ('tickets','tables','stands','sponsor','grant','bar','other') or not private.valid_celebration_text(x->'source',200,true)
     or not private.valid_celebration_amount(x->'amount') or jsonb_typeof(x->'received') is distinct from 'boolean'
     or (x->'date'<>'null'::jsonb and not private.valid_celebration_day(x->'date'))
     or not private.valid_celebration_text(x->'note',300,false)) then return false;end if;
    if k='contributions' and ((select array_agg(j order by j) from jsonb_object_keys(x) j)<>array['amount','id','name','paid']
     or not private.valid_celebration_text(x->'name',120,true) or not private.valid_celebration_amount(x->'amount')
     or jsonb_typeof(x->'paid') is distinct from 'boolean') then return false;end if;
   end loop;
  end if;
 end loop;
 -- Days of a multi-day event: unique dates, optional opening and closing time.
 if d ? 'days' then
  if jsonb_typeof(d->'days') is distinct from 'array' or jsonb_array_length(d->'days')>31 then return false;end if;
  for x in select value from jsonb_array_elements(d->'days') loop
   if jsonb_typeof(x) is distinct from 'object' or (select array_agg(j order by j) from jsonb_object_keys(x) j)<>array['close','date','id','note','open']
    or jsonb_typeof(x->'id') is distinct from 'string' or x->>'id'!~'^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$' or x->>'id'=any(days)
    or not private.valid_celebration_day(x->'date') or x->>'date'=any(dates)
    or jsonb_typeof(x->'open')<>'string' or (x->>'open'<>'' and x->>'open'!~'^([01][0-9]|2[0-3]):[0-5][0-9]$')
    or jsonb_typeof(x->'close')<>'string' or (x->>'close'<>'' and x->>'close'!~'^([01][0-9]|2[0-3]):[0-5][0-9]$')
    or not private.valid_celebration_text(x->'note',200,false) then return false;end if;
   days:=days||(x->>'id'); dates:=dates||(x->>'date');
  end loop;
 end if;
 -- Volunteers and their shifts: each shift is one of the event days above.
 if d ? 'volunteers' then
  if jsonb_typeof(d->'volunteers') is distinct from 'array' or jsonb_array_length(d->'volunteers')>100 then return false;end if;
  ids:=array[]::text[];
  for x in select value from jsonb_array_elements(d->'volunteers') loop
   if jsonb_typeof(x) is distinct from 'object' or (select array_agg(j order by j) from jsonb_object_keys(x) j)<>array['confirmed','contact','days','id','name','task']
    or jsonb_typeof(x->'id') is distinct from 'string' or x->>'id'!~'^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$' or x->>'id'=any(ids)
    or not private.valid_celebration_text(x->'name',120,true) or not private.valid_celebration_text(x->'contact',120,false)
    or coalesce(x->>'task','') not in ('entrance','cash','bar','kitchen','stand','parking','security','cleaning','setup','info','other')
    or jsonb_typeof(x->'confirmed') is distinct from 'boolean'
    or jsonb_typeof(x->'days') is distinct from 'array'
    or exists(select 1 from jsonb_array_elements(x->'days') a(v) where jsonb_typeof(a.v) is distinct from 'string' or not (a.v#>>'{}')=any(days))
    or (select count(distinct a.v#>>'{}') from jsonb_array_elements(x->'days') a(v))<>jsonb_array_length(x->'days') then return false;end if;
   ids:=ids||(x->>'id');
  end loop;
 end if;
 if d ? 'booking' then
  x:=d->'booking';
  if jsonb_typeof(x) is distinct from 'object' or (select array_agg(j order by j) from jsonb_object_keys(x) j)<>array['note','url']
   or jsonb_typeof(x->'url')<>'string' or length(x->>'url')>500 or (x->>'url')~'[\x01-\x1F\x7F]'
   or (x->>'url'<>'' and x->>'url'!~*'^https?://[^[:space:]/?#]+\.[^[:space:]]+$')
   or not private.valid_celebration_text(x->'note',300,false) then return false;end if;
 end if;
 if d ? 'split' then
  x:=d->'split';
  if jsonb_typeof(x) is distinct from 'object' or (select array_agg(j order by j) from jsonb_object_keys(x) j)<>array['expenses','people','transfers']
   or jsonb_typeof(x->'people') is distinct from 'array' or jsonb_array_length(x->'people')>30
   or jsonb_typeof(x->'expenses') is distinct from 'array' or jsonb_array_length(x->'expenses')>100
   or jsonb_typeof(x->'transfers') is distinct from 'array' or jsonb_array_length(x->'transfers')>100 then return false;end if;
  people:=array[]::text[];
  for y in select value from jsonb_array_elements(x->'people') loop
   if jsonb_typeof(y) is distinct from 'object' or (select array_agg(j order by j) from jsonb_object_keys(y) j)<>array['id','name']
    or jsonb_typeof(y->'id') is distinct from 'string' or y->>'id'!~'^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$' or y->>'id'=any(people)
    or not private.valid_celebration_text(y->'name',60,true) then return false;end if;
   people:=people||(y->>'id');
  end loop;
  ids:=array[]::text[];
  for y in select value from jsonb_array_elements(x->'expenses') loop
   if jsonb_typeof(y) is distinct from 'object' or (select array_agg(j order by j) from jsonb_object_keys(y) j)<>array['among','amount','date','description','id','paidBy']
    or jsonb_typeof(y->'id') is distinct from 'string' or y->>'id'!~'^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$' or y->>'id'=any(ids)
    or not private.valid_celebration_text(y->'description',120,true) or not private.valid_celebration_amount(y->'amount')
    or jsonb_typeof(y->'paidBy') is distinct from 'string' or not (y->>'paidBy')=any(people)
    or jsonb_typeof(y->'among') is distinct from 'array'
    or exists(select 1 from jsonb_array_elements(y->'among') a(v) where jsonb_typeof(a.v) is distinct from 'string' or not (a.v#>>'{}')=any(people))
    or (select count(distinct a.v#>>'{}') from jsonb_array_elements(y->'among') a(v))<>jsonb_array_length(y->'among')
    or (y->'date'<>'null'::jsonb and not private.valid_celebration_day(y->'date')) then return false;end if;
   ids:=ids||(y->>'id');
  end loop;
  ids:=array[]::text[];
  for y in select value from jsonb_array_elements(x->'transfers') loop
   if jsonb_typeof(y) is distinct from 'object' or (select array_agg(j order by j) from jsonb_object_keys(y) j)<>array['amount','date','from','id','to']
    or jsonb_typeof(y->'id') is distinct from 'string' or y->>'id'!~'^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$' or y->>'id'=any(ids)
    or jsonb_typeof(y->'from') is distinct from 'string' or jsonb_typeof(y->'to') is distinct from 'string'
    or not (y->>'from')=any(people) or not (y->>'to')=any(people) or y->>'from'=y->>'to'
    or not private.valid_celebration_amount(y->'amount')
    or (y->'date'<>'null'::jsonb and not private.valid_celebration_day(y->'date')) then return false;end if;
   ids:=ids||(y->>'id');
  end loop;
 end if;
 return true;
exception when others then return false;
end $$;
revoke all on function private.valid_celebration_details(text,jsonb) from public,anon,authenticated;
revoke all on function private.valid_celebration_details(text,jsonb) from public,anon,authenticated;

create table if not exists public.event_registration_links (
  event_id uuid primary key references public.events(id) on delete cascade,
  token text not null unique check (token ~ '^[A-Za-z0-9_-]{40,64}$'),
  door_token text not null unique check (door_token ~ '^[A-Za-z0-9_-]{40,64}$'),
  enabled boolean not null default true,
  max_registrations integer not null default 1000 check (max_registrations between 1 and 3000),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (token <> door_token)
);

create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  code text not null check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  name text not null check (length(btrim(name)) between 1 and 120),
  kind text not null check (kind in ('visitor','exhibitor','performer','group','other')),
  people integer not null check (people between 1 and 50),
  day_ids text[] not null default '{}' check (cardinality(day_ids) <= 31),
  contact text not null default '' check (length(contact) <= 120),
  note text not null default '' check (length(note) <= 300),
  checked_in text[] not null default '{}' check (cardinality(checked_in) <= 32),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, code)
);
create index if not exists event_registrations_event_idx on public.event_registrations(event_id, created_at desc, id);

alter table public.event_registration_links enable row level security;
alter table public.event_registrations enable row level security;
revoke all on table public.event_registration_links from public, anon, authenticated;
revoke all on table public.event_registrations from public, anon, authenticated;
grant all on table public.event_registration_links to service_role;
grant all on table public.event_registrations to service_role;

-- Day ids of the saved plan ("event" when the plan lists no days: a single-day event).
create or replace function private.event_registration_days(p_event uuid)
returns text[] language sql stable set search_path='' as $$
  select coalesce((select array_agg(x->>'id') from public.celebration_party_plans p,
    jsonb_array_elements(case when jsonb_typeof(p.plan->'details'->'days')='array' then p.plan->'details'->'days' else '[]'::jsonb end) x
    where p.event_id=p_event), array[]::text[]);
$$;
revoke all on function private.event_registration_days(uuid) from public, anon, authenticated;

-- A public sign-up from the registration page. Returns the id and the code to show at the entrance.
create or replace function public.submit_event_registration(p_token text, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare link public.event_registration_links%rowtype; etype text; plan_days text[]; v_name text; v_kind text; v_people integer;
 v_days text[]; v_contact text; v_note text; v_code text; rid uuid; tries integer:=0;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{40,64}$' then raise exception 'REGISTRATION_CLOSED' using errcode='22023'; end if;
  select * into link from public.event_registration_links where token=p_token for update;
  if not found or not link.enabled then raise exception 'REGISTRATION_CLOSED' using errcode='22023'; end if;
  select lower(event_type) into etype from public.events where id=link.event_id;
  if etype is null or etype not in ('concert','fair','historical-reenactment','municipal-event','food-festival') then
    raise exception 'REGISTRATION_CLOSED' using errcode='22023'; end if;
  if jsonb_typeof(p_payload) is distinct from 'object'
    or (select array_agg(j order by j) from jsonb_object_keys(p_payload) j)<>array['contact','days','kind','name','note','people']
    or jsonb_typeof(p_payload->'name') is distinct from 'string' or jsonb_typeof(p_payload->'kind') is distinct from 'string'
    or jsonb_typeof(p_payload->'people') is distinct from 'number' or jsonb_typeof(p_payload->'days') is distinct from 'array'
    or jsonb_typeof(p_payload->'contact') is distinct from 'string' or jsonb_typeof(p_payload->'note') is distinct from 'string'
    or exists(select 1 from jsonb_array_elements(p_payload->'days') a(v) where jsonb_typeof(a.v) is distinct from 'string') then
    raise exception 'INVALID_REGISTRATION' using errcode='22023'; end if;
  if (p_payload->>'people')::numeric<>trunc((p_payload->>'people')::numeric) then raise exception 'INVALID_REGISTRATION' using errcode='22023'; end if;
  v_name:=btrim(regexp_replace(p_payload->>'name','[[:cntrl:]]','','g'));
  v_kind:=p_payload->>'kind';
  v_people:=(p_payload->>'people')::numeric;
  v_contact:=btrim(regexp_replace(p_payload->>'contact','[[:cntrl:]]',' ','g'));
  v_note:=btrim(regexp_replace(p_payload->>'note','[[:cntrl:]]',' ','g'));
  select coalesce(array_agg(distinct a.v#>>'{}'),array[]::text[]) into v_days from jsonb_array_elements(p_payload->'days') a(v);
  plan_days:=private.event_registration_days(link.event_id);
  if length(v_name) not between 1 and 120 or v_kind not in ('visitor','exhibitor','performer','group','other')
    or v_people not between 1 and 50 or length(v_contact)>120 or length(v_note)>300
    or cardinality(v_days)<>jsonb_array_length(p_payload->'days') or not v_days<@plan_days then
    raise exception 'INVALID_REGISTRATION' using errcode='22023'; end if;
  if (select count(*) from public.event_registrations where event_id=link.event_id)>=link.max_registrations then
    raise exception 'REGISTRATION_LIMIT_REACHED' using errcode='22023'; end if;
  loop
    -- Six characters without 0/O/1/I, easy to read aloud at the entrance.
    v_code:=(select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789',1+floor(random()*32)::int,1),'') from generate_series(1,6));
    exit when not exists(select 1 from public.event_registrations where event_id=link.event_id and code=v_code);
    tries:=tries+1;
    if tries>20 then raise exception 'REGISTRATION_SAVE_FAILED'; end if;
  end loop;
  insert into public.event_registrations(event_id,code,name,kind,people,day_ids,contact,note)
  values (link.event_id,v_code,v_name,v_kind,v_people,v_days,v_contact,v_note) returning id into rid;
  return jsonb_build_object('id',rid,'code',v_code,'people',v_people,'days',to_jsonb(v_days));
end $$;
revoke all on function public.submit_event_registration(text,jsonb) from public, anon, authenticated;
grant execute on function public.submit_event_registration(text,jsonb) to service_role;

-- Entrance: mark (or unmark) a registration as entered on one day ("event" for a single-day event).
create or replace function public.set_event_registration_checkin(p_door_token text, p_registration uuid, p_day text, p_present boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare link public.event_registration_links%rowtype; plan_days text[]; result text[];
begin
  if p_door_token is null or p_door_token !~ '^[A-Za-z0-9_-]{40,64}$' then raise exception 'REGISTRATION_CLOSED' using errcode='22023'; end if;
  select * into link from public.event_registration_links where door_token=p_door_token;
  if not found or not link.enabled then raise exception 'REGISTRATION_CLOSED' using errcode='22023'; end if;
  plan_days:=private.event_registration_days(link.event_id);
  if p_present is null or p_day is null or not (case when cardinality(plan_days)=0 then p_day='event' else p_day=any(plan_days) end) then
    raise exception 'INVALID_CHECKIN' using errcode='22023'; end if;
  update public.event_registrations set
    checked_in=case when p_present then (case when p_day=any(checked_in) then checked_in else checked_in||p_day end) else array_remove(checked_in,p_day) end,
    updated_at=now()
  where id=p_registration and event_id=link.event_id returning checked_in into result;
  if not found then raise exception 'REGISTRATION_NOT_FOUND' using errcode='22023'; end if;
  return jsonb_build_object('id',p_registration,'checkedIn',to_jsonb(result));
end $$;
revoke all on function public.set_event_registration_checkin(text,uuid,text,boolean) from public, anon, authenticated;
grant execute on function public.set_event_registration_checkin(text,uuid,text,boolean) to service_role;

comment on table public.event_registration_links is
  'One registration link per organised event: token for public sign-up, door_token for the entrance. Served only by server routes.';
comment on table public.event_registrations is
  'Sign-ups for organised events; code is shown at the entrance, checked_in lists the days the person entered.';
commit;
