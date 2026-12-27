begin;
-- Event-specific details in the celebration plan: optional "details" key (plans saved before have none).
-- graduation: proclamation {date,time,place}; confirmation: sponsor {name,role};
-- communion: advancedBy + reimbursements[]; corporate: team[] + approval; charity-gala: funds[];
-- baby-shower: games[] + gifts[]; retirement: groupGift + contributions[].
-- Adds private.valid_celebration_details and replaces private.valid_celebration_party_plan
-- (body of 20261226220000 plus the optional key). No table, column or row changes.
-- Rollback: re-run 20261226220000_editorial_celebration_checklists.sql, then
-- drop the four private.valid_celebration_* helper functions added here (see scripts/rollback/feste-release-rollback.sql).
-- (plans that already store details would then fail validation on their next save).
create or replace function private.valid_celebration_details(t text, d jsonb)
returns boolean language plpgsql immutable set search_path='' as $$
declare k text; x jsonb; ids text[]; allowed text[];
begin
 if jsonb_typeof(d) is distinct from 'object' or octet_length(d::text)>40000 then return false;end if;
 allowed:=case t when 'graduation' then array['proclamation'] when 'confirmation' then array['sponsor']
  when 'communion' then array['advancedBy','reimbursements'] when 'corporate' then array['team','approval']
  when 'charity-gala' then array['funds'] when 'baby-shower' then array['games','gifts']
  when 'retirement' then array['groupGift','contributions'] else array[]::text[] end;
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
 foreach k in array array['reimbursements','team','funds','games','gifts','contributions'] loop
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
    if k='contributions' and ((select array_agg(j order by j) from jsonb_object_keys(x) j)<>array['amount','id','name','paid']
     or not private.valid_celebration_text(x->'name',120,true) or not private.valid_celebration_amount(x->'amount')
     or jsonb_typeof(x->'paid') is distinct from 'boolean') then return false;end if;
   end loop;
  end if;
 end loop;
 return true;
exception when others then return false;
end $$;
create or replace function private.valid_celebration_day(v jsonb) returns boolean language plpgsql immutable set search_path='' as $$
begin
 return jsonb_typeof(v)='string' and v#>>'{}'~'^(19|20|21)[0-9]{2}-[0-9]{2}-[0-9]{2}$' and to_char((v#>>'{}')::date,'YYYY-MM-DD')=v#>>'{}';
exception when others then return false;
end $$;
create or replace function private.valid_celebration_text(v jsonb, max_length integer, required boolean) returns boolean language sql immutable set search_path='' as $$
 select jsonb_typeof(v)='string' and length(v#>>'{}')<=max_length and (v#>>'{}')!~'[\x01-\x1F\x7F]' and (not required or btrim(v#>>'{}')<>'');
$$;
create or replace function private.valid_celebration_amount(v jsonb) returns boolean language sql immutable set search_path='' as $$
 select jsonb_typeof(v)='number' and (v#>>'{}')::numeric>0 and (v#>>'{}')::numeric<=99999999.99 and (v#>>'{}')::numeric=round((v#>>'{}')::numeric,2);
$$;
create or replace function private.valid_celebration_party_plan(p jsonb)
returns boolean language plpgsql immutable set search_path='' as $$
declare k text; v jsonb; item jsonb; day date; stamp timestamp; expected_keys text[]:=array['version','eventType','role','scenario','celebrantName','age','eventDate','startTime','venue','address','replyBy','replyContact','theme','privateNotes','programme','completed'];
begin
 if jsonb_typeof(p) is distinct from 'object' or octet_length(p::text)>50000
 or (select count(*) from jsonb_object_keys(p))<>array_length(expected_keys,1)+(case when p ? 'details' then 1 else 0 end)
 or not (p ?& expected_keys) or p->'version' is distinct from '1'::jsonb
 or coalesce(p->>'eventType','') not in ('birthday','fifty','bachelor-party','bachelorette-party','graduation','communion','confirmation','anniversary','gender-reveal','baby-shower','retirement','engagement-party','proposal','corporate','bar-mitzvah','quinceanera','charity-gala')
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
 or (p->>'eventType'='charity-gala' and coalesce(p->>'scenario','') not in ('aperitif','dinner','hall','undecided')) then return false;end if;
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
revoke all on function private.valid_celebration_party_plan(jsonb),private.valid_celebration_details(text,jsonb),private.valid_celebration_day(jsonb),
 private.valid_celebration_text(jsonb,integer,boolean),private.valid_celebration_amount(jsonb) from public,anon,authenticated;
commit;
