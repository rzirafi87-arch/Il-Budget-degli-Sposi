begin;
-- Several ways of celebrating in one event (e.g. a toast near the university, then a dinner,
-- then a party), requested by Rocco on 30 December 2026.
-- Replaces only private.valid_celebration_party_plan; body identical to
-- 20261228220000_friends_trip_split_expenses.sql plus the optional "moreScenarios" key
-- (1 to 3 extra scenario values, each valid for the event type). Plans without the key are
-- validated exactly as before. No table, column or row changes.
-- Rollback: re-run the private.valid_celebration_party_plan definition of 20261228220000.
create or replace function private.valid_celebration_party_plan(p jsonb)
returns boolean language plpgsql immutable set search_path='' as $$
declare k text; v jsonb; item jsonb; day date; stamp timestamp; expected_keys text[]:=array['version','eventType','role','scenario','celebrantName','age','eventDate','startTime','venue','address','replyBy','replyContact','theme','privateNotes','programme','completed'];
begin
 if jsonb_typeof(p) is distinct from 'object' or octet_length(p::text)>50000
 or (select count(*) from jsonb_object_keys(p))<>array_length(expected_keys,1)+(case when p ? 'details' then 1 else 0 end)+(case when p ? 'moreScenarios' then 1 else 0 end)
 or not (p ?& expected_keys) or p->'version' is distinct from '1'::jsonb
 or coalesce(p->>'eventType','') not in ('birthday','fifty','bachelor-party','bachelorette-party','graduation','communion','confirmation','anniversary','gender-reveal','baby-shower','retirement','engagement-party','proposal','corporate','bar-mitzvah','quinceanera','charity-gala','club-night','concert','fair','historical-reenactment','municipal-event','food-festival','friends-trip')
 or coalesce(p->>'role','') not in ('celebrant','organizer')
 or (p->>'eventType' in ('birthday','fifty') and coalesce(p->>'scenario','') not in ('home','restaurant','hall','undecided'))
 or (p->>'eventType' in ('bachelor-party','bachelorette-party') and coalesce(p->>'scenario','') not in ('restaurant','day-out','weekend','undecided'))
 or (p->>'eventType'='graduation' and coalesce(p->>'scenario','') not in ('toast','dinner','hall','undecided'))
 or (p->>'eventType'='communion' and coalesce(p->>'scenario','') not in ('home','restaurant','undecided'))
 or (p->>'eventType'='confirmation' and coalesce(p->>'scenario','') not in ('ceremony','lunch','aperitif','undecided'))
 or (p->>'eventType'='anniversary' and coalesce(p->>'scenario','') not in ('dinner','family','vows','undecided'))
 or (p->>'eventType'='gender-reveal' and coalesce(p->>'scenario','') not in ('home','day-out','hall','undecided'))
 or (p->>'eventType'='baby-shower' and coalesce(p->>'scenario','') not in ('home','lunch','hall','undecided'))
 or (p->>'eventType'='retirement' and coalesce(p->>'scenario','') not in ('aperitif','dinner','family','undecided'))
 or (p->>'eventType'='engagement-party' and coalesce(p->>'scenario','') not in ('home','dinner','hall','undecided'))
 or (p->>'eventType'='proposal' and coalesce(p->>'scenario','') not in ('home','dinner','toast','undecided'))
 or (p->>'eventType'='corporate' and coalesce(p->>'scenario','') not in ('day-out','hall','dinner','undecided'))
 or (p->>'eventType'='bar-mitzvah' and coalesce(p->>'scenario','') not in ('ceremony','lunch','hall','undecided'))
 or (p->>'eventType'='quinceanera' and coalesce(p->>'scenario','') not in ('family','ceremony','hall','undecided'))
 or (p->>'eventType'='charity-gala' and coalesce(p->>'scenario','') not in ('aperitif','dinner','hall','undecided'))
 or (p->>'eventType'='club-night' and coalesce(p->>'scenario','') not in ('hall','aperitif','day-out','undecided'))
 or (p->>'eventType'='concert' and coalesce(p->>'scenario','') not in ('day-out','hall','aperitif','undecided'))
 or (p->>'eventType'='fair' and coalesce(p->>'scenario','') not in ('hall','day-out','weekend','undecided'))
 or (p->>'eventType'='historical-reenactment' and coalesce(p->>'scenario','') not in ('day-out','weekend','dinner','undecided'))
 or (p->>'eventType'='municipal-event' and coalesce(p->>'scenario','') not in ('ceremony','day-out','hall','undecided'))
 or (p->>'eventType'='food-festival' and coalesce(p->>'scenario','') not in ('day-out','weekend','dinner','undecided'))
 or (p->>'eventType'='friends-trip' and coalesce(p->>'scenario','') not in ('day-out','weekend','family','undecided')) then return false;end if;
 -- Optional further ways of celebrating: 1 to 3 distinct values, each valid for the event type
 -- (checked by validating the plan with that value as its main scenario), never 'undecided' or the main one.
 if p ? 'moreScenarios' then
  if jsonb_typeof(p->'moreScenarios') is distinct from 'array' or jsonb_array_length(p->'moreScenarios') not between 1 and 3
  or coalesce(p->>'scenario','undecided')='undecided'
  or (select count(*) from jsonb_array_elements(p->'moreScenarios'))<>(select count(distinct x) from jsonb_array_elements(p->'moreScenarios') x) then return false;end if;
  for item in select value from jsonb_array_elements(p->'moreScenarios') loop
   if jsonb_typeof(item) is distinct from 'string' or item->>0 in ('undecided',p->>'scenario')
   or not private.valid_celebration_party_plan(jsonb_set(p-'moreScenarios','{scenario}',item)) then return false;end if;
  end loop;
 end if;
 foreach k in array array['celebrantName','venue','address','replyContact','theme','privateNotes'] loop
  if jsonb_typeof(p->k) is distinct from 'string' or length(p->>k)>(case k when 'celebrantName' then 120 when 'venue' then 200 when 'address' then 300 when 'replyContact' then 200 when 'theme' then 120 else 4000 end)
  or (p->>k)~'[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]' or (k<>'privateNotes' and (p->>k)~'[\r\n]') then return false;end if;
 end loop;
 if p->'age'<>'null'::jsonb then
  if jsonb_typeof(p->'age')<>'number' or (p->>'age')::numeric<>trunc((p->>'age')::numeric) or (p->>'age')::numeric<0 or (p->>'age')::numeric>130 then return false;end if;
 end if;
 if p->>'eventType'='fifty' and p->'age' is distinct from '50'::jsonb then return false;end if;
 if p->>'eventType' in ('bachelor-party','bachelorette-party','graduation','communion','confirmation') and p->'age' is distinct from 'null'::jsonb then return false;end if;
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
 if p ? 'details' and not private.valid_celebration_details(p->>'eventType',p->'details') then return false;end if;
 if (select count(*) from jsonb_object_keys(p->'completed'))>80 then return false;end if;
 for k,v in select key,value from jsonb_each(p->'completed') loop
  if jsonb_typeof(v)<>'boolean' then return false;end if;
  if k in ('prepare','invite','replies','final','party','close') then continue;end if;
  if p->>'eventType' in ('bachelor-party','bachelorette-party') then
   if k !~ ('^'||(p->>'eventType')||'\.task\.(prepare|invite|replies|final|party|close)$') then return false;end if;
  elsif p->>'eventType' in ('graduation','communion','confirmation','anniversary','gender-reveal','baby-shower','retirement','engagement-party','proposal','corporate','bar-mitzvah','quinceanera','charity-gala') then
   if k !~ ('^'||(p->>'eventType')||'\.task\.(0[1-4]|guests|reminder|day|close)$') then return false;end if;
  else return false;
  end if;
 end loop;
 return true;
exception when others then return false;
end $$;
revoke all on function private.valid_celebration_party_plan(jsonb) from public,anon,authenticated;
commit;
