begin;
-- Income of organised events (Rocco, 29 December 2026: "Vai continua" on the analysis of every event).
-- Only private.valid_celebration_details changes: club night, concert, fair, historical re-enactment,
-- municipal event and food festival accept an optional "income" list in the plan details
-- (tickets, tables, stands, sponsors, grants, takings; expected amount and whether it was collected).
-- No table, column or row changes; no payment goes through the app.
-- Rollback: re-run 20261229000000_split_expenses_all_celebrations.sql.
create or replace function private.valid_celebration_details(t text, d jsonb)
returns boolean language plpgsql immutable set search_path='' as $$
declare k text; x jsonb; y jsonb; ids text[]; allowed text[]; people text[];
begin
 if jsonb_typeof(d) is distinct from 'object' or octet_length(d::text)>40000 then return false;end if;
 allowed:=case t when 'graduation' then array['proclamation'] when 'confirmation' then array['sponsor']
  when 'communion' then array['advancedBy','reimbursements'] when 'corporate' then array['team','approval']
  when 'charity-gala' then array['funds'] when 'baby-shower' then array['games','gifts']
  when 'retirement' then array['groupGift','contributions'] when 'club-night' then array['booking','split','income']
  when 'friends-trip' then array['split'] when 'bachelor-party' then array['split'] when 'bachelorette-party' then array['split']
  when 'birthday' then array['split'] when 'fifty' then array['split'] when 'concert' then array['split','income']
  when 'fair' then array['income'] when 'historical-reenactment' then array['income'] when 'municipal-event' then array['income'] when 'food-festival' then array['income'] else array[]::text[] end;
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
commit;
