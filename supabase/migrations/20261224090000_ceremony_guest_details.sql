begin;
-- Preview-only extension for ceremony events (graduation, First Communion, Confirmation) in the private planner:
-- a separate reply for the ceremony, the guest's meal (adult, child, none) and, for expenses, which family pays.
-- Additive: one nullable guests column (no default, no rewrite, existing rows stay null) and two replaced functions.
-- The meal reuses guests.menu_preferences[1] like the baptism planner; the family share reuses expenses.spend_type.
-- Commands without the new keys remain valid and keep the stored values.
alter table public.guests add column if not exists ceremony_rsvp text;
do $$ begin
 if not exists(select 1 from pg_constraint where conname='guests_ceremony_rsvp_check' and conrelid='public.guests'::regclass) then
  alter table public.guests add constraint guests_ceremony_rsvp_check check (ceremony_rsvp is null or ceremony_rsvp in ('pending','yes','no'));
 end if;
end $$;

create or replace function public.read_celebration_workspace(p_event uuid,p_actor uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if p_actor is null or private.event_access_role_for_actor(p_event,p_actor) is null then
  raise exception 'EVENT_UNAVAILABLE' using errcode='42501';end if;
 select jsonb_build_object('eventId',e.id,'eventType',e.event_type,
  'revision',coalesce(v.revision,0),'totalBudget',coalesce(e.total_budget,0),'currency',e.currency,
  'expenses',coalesce((select jsonb_agg(jsonb_build_object(
   'id',x.id,'category',x.category,'subcategory',x.subcategory,'description',coalesce(x.description,''),
   'supplier',coalesce(x.supplier,''),'amount',coalesce(x.committed_amount,x.amount,0),'paid',coalesce(x.paid_amount,0),
   'status',x.status,'share',coalesce(x.spend_type,'common'),'savedSupplierId',x.saved_supplier_id,'installments',coalesce(x.payment_installments,'[]'::jsonb)) order by x.inserted_at,x.id)
   from public.expenses x where x.event_id=e.id),'[]'::jsonb),
  'guests',coalesce((select jsonb_agg(jsonb_build_object('id',g.id,'name',g.name,'rsvp',
   case when not coalesce(g.rsvp_received,false) then 'pending' when g.attending then 'yes' else 'no' end,
   'notes',coalesce(g.notes,''),'ceremonyRsvp',coalesce(g.ceremony_rsvp,'pending'),
   'menu',case when g.menu_preferences[1] in ('adult','child','none') then g.menu_preferences[1] else 'pending' end) order by g.created_at,g.id) from public.guests g where g.event_id=e.id),'[]'::jsonb),
  'contacts',coalesce((select jsonb_agg(c.data order by c.id) from (
   select s.id,jsonb_build_object('id',s.id,'kind','supplier','name',coalesce(s.private_overrides->>'name',s.catalog_snapshot->>'name',p.name),
    'address',coalesce(s.private_overrides->>'address_line',s.catalog_snapshot->>'address_line',p.address_line,''),
    'phone',coalesce(s.private_overrides->>'phone',s.catalog_snapshot->>'phone',p.phone,''),
    'email',coalesce(s.private_overrides->>'email',s.catalog_snapshot->>'email',p.email,''),
    'quote',s.quote_amount,'selected',s.status='SELECTED','private',false,'catalogId',s.supplier_id) data
   from public.saved_suppliers s join public.suppliers p on p.id=s.supplier_id where s.event_id=e.id
   union all
   select s.id,jsonb_build_object('id',s.id,'kind','location','name',coalesce(s.private_overrides->>'name',s.catalog_snapshot->>'name',p.name),
    'address',coalesce(s.private_overrides->>'address_line',s.catalog_snapshot->>'address_line',p.address_line,''),
    'phone',coalesce(s.private_overrides->>'phone',s.catalog_snapshot->>'phone',p.phone,''),
    'email',coalesce(s.private_overrides->>'email',s.catalog_snapshot->>'email',p.email,''),
    'quote',s.quote_amount,'selected',s.selected,'private',false,'catalogId',s.location_id) data
   from public.saved_locations s join public.locations p on p.id=s.location_id where s.event_id=e.id and s.location_role='party'
   union all
   select p.id,jsonb_build_object('id',p.id,'kind',p.entity_type,'name',coalesce(p.override_data->>'name',p.snapshot_data->>'name'),
    'address',coalesce(p.override_data->>'address_line',p.snapshot_data->>'address_line',''),
    'phone',coalesce(p.override_data->>'phone',p.snapshot_data->>'phone',''),
    'email',coalesce(p.override_data->>'email',p.snapshot_data->>'email',''),'quote',null,'selected',false,'private',true) data
   from public.event_private_catalog_records p where p.event_id=e.id and p.entity_type in ('supplier','location')
  ) c),'[]'::jsonb)) into result
 from public.events e left join public.celebration_workspace_versions v on v.event_id=e.id
 where e.id=p_event and e.event_type in ('birthday','fifty','bachelor-party','bachelorette-party','graduation','communion','confirmation');
 if result is null then raise exception 'EVENT_UNAVAILABLE' using errcode='42501';end if;
 return result;
end $$;

create or replace function public.mutate_celebration_workspace(p_event uuid,p_actor uuid,p_request uuid,p_revision integer,p_command jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare prior public.celebration_workspace_requests%rowtype; rev integer; kind text:=p_command->>'kind';
 eid uuid; cid uuid; sid uuid; cost public.expenses%rowtype; money_value numeric; paid numeric; item jsonb; previous jsonb;
 result jsonb; record_data jsonb; expected_keys text[]; optional_keys text[];
begin
 -- Parent lock serializes this workspace with creation, plan saves and event deletion.
 perform 1 from public.events where id=p_event and event_type in ('birthday','fifty','bachelor-party','bachelorette-party','graduation','communion','confirmation') for update;
 if not found or p_actor is null then
  raise exception 'EVENT_UNAVAILABLE' using errcode='42501';end if;
 perform 1 from public.event_members where event_id=p_event and user_id=p_actor for share;
 if private.event_access_role_for_actor(p_event,p_actor) is null then raise exception 'EVENT_UNAVAILABLE' using errcode='42501';end if;
 if p_request is null or p_revision is null or p_revision<0 or jsonb_typeof(p_command) is distinct from 'object' then
  raise exception 'INVALID_WORKSPACE_REQUEST' using errcode='22023';end if;
 select * into prior from public.celebration_workspace_requests where event_id=p_event and request_id=p_request;
 if found then
  if prior.actor_id<>p_actor or prior.revision<>p_revision or prior.command<>p_command then
   raise exception 'WORKSPACE_RETRY_CONFLICT' using errcode='40001';end if;
  return prior.result;
 end if;
 select coalesce((select revision from public.celebration_workspace_versions where event_id=p_event),0) into rev;
 if p_revision<>rev then raise exception 'WORKSPACE_CONFLICT' using errcode='40001';end if;
 expected_keys:=case kind
  when 'budget' then array['kind','totalBudget','currency']
  when 'expense' then array['kind','id','category','subcategory','description','supplier','amount','stage','savedSupplierId']
  when 'payment' then array['kind','id','expenseId','amount','date','note']
  when 'guest' then array['kind','id','name','rsvp','notes']
  when 'contact' then array['kind','id','entityType','name','address','phone','email']
  when 'catalog' then array['kind','entityType','catalogId','quote','selected'] end;
 -- Ceremony details are optional so that clients deployed before them keep working; absent keys keep stored values.
 optional_keys:=case kind when 'expense' then array['share'] when 'guest' then array['ceremonyRsvp','menu'] else array[]::text[] end;
 if expected_keys is null or not p_command ?& expected_keys or exists(select 1 from jsonb_object_keys(p_command) k where not k=any(expected_keys||optional_keys)) then
  raise exception 'INVALID_WORKSPACE_COMMAND' using errcode='22023';end if;
 if kind in ('budget','expense','payment') then
  if jsonb_typeof(p_command->case when kind='budget' then 'totalBudget' else 'amount' end) is distinct from 'number' then
   raise exception 'INVALID_AMOUNT' using errcode='22023';end if;
  money_value:=(p_command->>case when kind='budget' then 'totalBudget' else 'amount' end)::numeric;
  if money_value<0 or money_value>99999999.99 or money_value<>round(money_value,2) then raise exception 'INVALID_AMOUNT' using errcode='22023';end if;
 end if;
 if kind='budget' then
  if p_command->>'currency' not in ('EUR','GBP','USD','MXN','JPY','CNY','INR') then raise exception 'INVALID_CURRENCY' using errcode='22023';end if;
  if exists(select 1 from public.expenses where event_id=p_event) and (select currency from public.events where id=p_event)<>p_command->>'currency' then
   raise exception 'CURRENCY_ALREADY_IN_USE' using errcode='22023';end if;
  perform public.patch_event_details(p_event,p_actor,jsonb_build_object('total_budget',money_value,'currency',p_command->>'currency'),null);
 elsif kind='expense' then
  eid:=(p_command->>'id')::uuid;
  if nullif(btrim(p_command->>'description'),'') is null or length(p_command->>'description')>200
   or nullif(btrim(p_command->>'category'),'') is null or length(p_command->>'category')>120
   or nullif(btrim(p_command->>'subcategory'),'') is null or length(p_command->>'subcategory')>120
   or jsonb_typeof(p_command->'supplier') is distinct from 'string' or length(p_command->>'supplier')>200
   or p_command->>'stage' not in ('quote','committed')
   or (p_command ? 'share' and coalesce(p_command->>'share','') not in ('common','family_a','family_b')) then raise exception 'INVALID_EXPENSE' using errcode='22023';end if;
  select * into cost from public.expenses where id=eid for update;
  if found and cost.event_id<>p_event then raise exception 'EXPENSE_UNAVAILABLE' using errcode='42501';end if;
  paid:=coalesce(cost.paid_amount,0);
  if money_value<paid or (paid>0 and p_command->>'stage'='quote') then raise exception 'EXPENSE_BELOW_PAID' using errcode='22023';end if;
  sid:=(p_command->>'savedSupplierId')::uuid;
  if sid is not null and not exists(select 1 from public.saved_suppliers where id=sid and event_id=p_event) then raise exception 'SUPPLIER_UNAVAILABLE' using errcode='42501';end if;
  select id into cid from public.categories where event_id=p_event and name=p_command->>'category' order by id fetch first row only;
  if cid is null then insert into public.categories(event_id,name) values(p_event,p_command->>'category') returning id into cid;end if;
  perform public.ensure_subcategory(cid,p_command->>'subcategory');
  select id into sid from public.subcategories where category_id=cid and canonical_key is null and not coalesce(is_custom,false)
   and lower(btrim(name))=lower(btrim(p_command->>'subcategory')) order by id fetch first row only;
  insert into public.expenses(id,event_id,category,subcategory,subcategory_id,description,supplier,amount,committed_amount,paid_amount,status,spend_type,saved_supplier_id)
  values(eid,p_event,p_command->>'category',p_command->>'subcategory',sid,p_command->>'description',p_command->>'supplier',money_value,money_value,0,
   case when p_command->>'stage'='quote' then 'quote' else 'pending' end,coalesce(p_command->>'share','common'),(p_command->>'savedSupplierId')::uuid)
  on conflict(id) do update set category=excluded.category,subcategory=excluded.subcategory,subcategory_id=excluded.subcategory_id,
   description=excluded.description,supplier=excluded.supplier,amount=excluded.amount,committed_amount=excluded.committed_amount,
   saved_supplier_id=excluded.saved_supplier_id,spend_type=case when p_command ? 'share' then excluded.spend_type else expenses.spend_type end,status=case when p_command->>'stage'='quote' then 'quote' when paid>0 and paid=money_value then 'approved' else 'pending' end
   where expenses.event_id=p_event;
  if not found then raise exception 'EXPENSE_UNAVAILABLE' using errcode='42501';end if;
 elsif kind='payment' then
  eid:=(p_command->>'expenseId')::uuid;
  if money_value<=0 or p_command->>'date' !~ '^\d{4}-\d{2}-\d{2}$' or (p_command->>'date')::date not between date '1900-01-01' and date '2200-12-31'
   or jsonb_typeof(p_command->'note') is distinct from 'string' or length(p_command->>'note')>500 then raise exception 'INVALID_PAYMENT' using errcode='22023';end if;
  select * into cost from public.expenses where id=eid and event_id=p_event for update;
  if not found then raise exception 'EXPENSE_UNAVAILABLE' using errcode='42501';end if;
  item:=jsonb_build_object('id',(p_command->>'id')::uuid,'amount',money_value,'date',p_command->>'date','note',p_command->>'note');
  select value into previous from jsonb_array_elements(coalesce(cost.payment_installments,'[]'::jsonb)) where value->>'id'=p_command->>'id';
  if found then
   if previous<>item then raise exception 'PAYMENT_RETRY_CONFLICT' using errcode='40001';end if;
  else
   if cost.status in ('quote','rejected') or coalesce(cost.paid_amount,0)+money_value>coalesce(cost.committed_amount,cost.amount,0) then
    raise exception 'PAYMENT_EXCEEDS_REMAINING' using errcode='22023';end if;
   update public.expenses set paid_amount=coalesce(paid_amount,0)+money_value,
    payment_installments=coalesce(payment_installments,'[]'::jsonb)||jsonb_build_array(item),
    status=case when coalesce(paid_amount,0)+money_value=committed_amount then 'approved' else 'pending' end,
    payment_status=case when coalesce(paid_amount,0)+money_value=committed_amount then 'paid' else 'partial' end
   where id=eid and event_id=p_event;
  end if;
 elsif kind='guest' then
  eid:=(p_command->>'id')::uuid;
  if nullif(btrim(p_command->>'name'),'') is null or length(p_command->>'name')>200
   or p_command->>'rsvp' not in ('pending','yes','no') or jsonb_typeof(p_command->'notes') is distinct from 'string' or length(p_command->>'notes')>1000
   or (p_command ? 'ceremonyRsvp' and coalesce(p_command->>'ceremonyRsvp','') not in ('pending','yes','no'))
   or (p_command ? 'menu' and coalesce(p_command->>'menu','') not in ('pending','adult','child','none')) then
   raise exception 'INVALID_GUEST' using errcode='22023';end if;
  if exists(select 1 from public.guests where id=eid and event_id<>p_event) then raise exception 'GUEST_UNAVAILABLE' using errcode='42501';end if;
  insert into public.guests(id,event_id,name,guest_type,rsvp_received,attending,notes,ceremony_rsvp,menu_preferences)
  values(eid,p_event,p_command->>'name','common',p_command->>'rsvp'<>'pending',p_command->>'rsvp'='yes',p_command->>'notes',
   p_command->>'ceremonyRsvp',case when p_command ? 'menu' then array[p_command->>'menu'] end)
  on conflict(id) do update set name=excluded.name,rsvp_received=excluded.rsvp_received,attending=excluded.attending,notes=excluded.notes,
   ceremony_rsvp=case when p_command ? 'ceremonyRsvp' then excluded.ceremony_rsvp else guests.ceremony_rsvp end,
   menu_preferences=case when p_command ? 'menu' then excluded.menu_preferences else guests.menu_preferences end
  where guests.event_id=p_event;
  if not found then raise exception 'GUEST_UNAVAILABLE' using errcode='42501';end if;
 elsif kind='contact' then
  eid:=(p_command->>'id')::uuid;
  if p_command->>'entityType' not in ('supplier','location') or nullif(btrim(p_command->>'name'),'') is null or length(p_command->>'name')>200
   or jsonb_typeof(p_command->'address') is distinct from 'string' or length(p_command->>'address')>300
   or jsonb_typeof(p_command->'phone') is distinct from 'string' or length(p_command->>'phone')>100
   or jsonb_typeof(p_command->'email') is distinct from 'string' or length(p_command->>'email')>200 then raise exception 'INVALID_CONTACT' using errcode='22023';end if;
  if exists(select 1 from public.event_private_catalog_records where id=eid and (event_id<>p_event or entity_type<>p_command->>'entityType')) then
   raise exception 'CONTACT_UNAVAILABLE' using errcode='42501';end if;
  record_data:=jsonb_build_object('name',p_command->>'name','address_line',p_command->>'address','phone',p_command->>'phone','email',p_command->>'email');
  insert into public.event_private_catalog_records(id,event_id,entity_type,client_key,snapshot_data,snapshot_fingerprint,created_by)
  values(eid,p_event,p_command->>'entityType',eid,record_data,repeat('0',64),p_actor)
  on conflict(id) do update set override_data=record_data
  where event_private_catalog_records.event_id=p_event and event_private_catalog_records.entity_type=p_command->>'entityType';
  if not found then raise exception 'CONTACT_UNAVAILABLE' using errcode='42501';end if;
 elsif kind='catalog' then
  eid:=(p_command->>'catalogId')::uuid;
  if p_command->>'entityType' not in ('supplier','location') or jsonb_typeof(p_command->'selected') is distinct from 'boolean'
   or (p_command->'quote'<>'null'::jsonb and (jsonb_typeof(p_command->'quote') is distinct from 'number' or (p_command->>'quote')::numeric<0 or (p_command->>'quote')::numeric>99999999.99)) then
   raise exception 'INVALID_SELECTION' using errcode='22023';end if;
  if p_command->>'entityType'='supplier' then
   insert into public.saved_suppliers(event_id,supplier_id,quote_amount,status)
   values(p_event,eid,(p_command->>'quote')::numeric,case when (p_command->>'selected')::boolean then 'SELECTED' else 'SAVED' end)
   on conflict(event_id,supplier_id) do update set quote_amount=excluded.quote_amount,status=excluded.status;
  else
   if (p_command->>'selected')::boolean then update public.saved_locations set selected=false,status='considering' where event_id=p_event and location_role='party' and selected and location_id<>eid;end if;
   insert into public.saved_locations(event_id,location_id,location_role,quote_amount,selected,status)
   values(p_event,eid,'party',(p_command->>'quote')::numeric,(p_command->>'selected')::boolean,case when (p_command->>'selected')::boolean then 'selected' else 'considering' end)
   on conflict(event_id,location_id,location_role) do update set quote_amount=excluded.quote_amount,selected=excluded.selected,status=excluded.status;
  end if;
 end if;
 select coalesce((select revision from public.celebration_workspace_versions where event_id=p_event),0) into rev;
 result:=jsonb_build_object('eventId',p_event,'requestId',p_request,'revision',rev);
 insert into public.celebration_workspace_requests values(p_event,p_request,p_actor,p_revision,p_command,result);
 return result;
end $$;

revoke all on function public.read_celebration_workspace(uuid,uuid),public.mutate_celebration_workspace(uuid,uuid,uuid,integer,jsonb) from public,anon,authenticated;
grant execute on function public.read_celebration_workspace(uuid,uuid),public.mutate_celebration_workspace(uuid,uuid,uuid,integer,jsonb) to service_role;
commit;
