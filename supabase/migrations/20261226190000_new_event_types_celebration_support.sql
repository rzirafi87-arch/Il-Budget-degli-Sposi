begin;
-- Event types that were still "coming soon" in the celebration planner: gender reveal, baby shower,
-- retirement, engagement party, proposal, corporate event, Bar/Bat Mitzvah, quinceañera, charity or cultural gala.
-- Replaces the six celebration functions with their current bodies (20261226150000) plus these nine types,
-- their three formats each (stored with the existing scenario keys) and their event names in five languages.
-- No table, column or row changes.
-- Rollback: re-run 20261226150000_anniversary_celebration_support.sql (see scripts/rollback/new-events-rollback.md).
create or replace function private.valid_celebration_party_plan(p jsonb)
returns boolean language plpgsql immutable set search_path='' as $$
declare k text; v jsonb; item jsonb; day date; stamp timestamp; expected_keys text[]:=array['version','eventType','role','scenario','celebrantName','age','eventDate','startTime','venue','address','replyBy','replyContact','theme','privateNotes','programme','completed'];
begin
 if jsonb_typeof(p) is distinct from 'object' or octet_length(p::text)>50000
 or (select count(*) from jsonb_object_keys(p))<>array_length(expected_keys,1)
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
 for k,v in select key,value from jsonb_each(p->'completed') loop
  if k not in ('prepare','invite','replies','final','party','close') or jsonb_typeof(v)<>'boolean' then return false;end if;
 end loop;
 return true;
exception when others then return false;
end $$;

create or replace function public.save_celebration_party_plan(p_event_id uuid,p_actor_id uuid,p_revision integer,p_plan jsonb)
returns integer language plpgsql security definer set search_path='' as $$
declare event_kind text; current_rev integer; prior_base integer; prior_plan jsonb;
begin
 if p_actor_id is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='42501';end if;
 if p_revision is null or p_revision<0 or p_revision>=2147483647 or not private.valid_celebration_party_plan(p_plan) then raise exception 'INVALID_CELEBRATION_PLAN' using errcode='22023';end if;
 select case event_type::text when 'BIRTHDAY' then 'birthday' when 'FIFTY' then 'fifty' else event_type::text end into event_kind from public.events where id=p_event_id for update;
 if not found then raise exception 'EVENT_UNAVAILABLE' using errcode='42501';end if;
 perform 1 from public.event_members where event_id=p_event_id and user_id=p_actor_id for share;
 if private.event_access_role_for_actor(p_event_id,p_actor_id) is null or event_kind not in ('birthday','fifty','bachelor-party','bachelorette-party','graduation','communion','confirmation','anniversary','gender-reveal','baby-shower','retirement','engagement-party','proposal','corporate','bar-mitzvah','quinceanera','charity-gala') or event_kind is distinct from p_plan->>'eventType' then raise exception 'EVENT_UNAVAILABLE' using errcode='42501';end if;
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

create or replace function public.create_celebration_preview(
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
 case p_plan->>'eventType'
 when 'bachelor-party' then ('{"it": "Addio al celibato", "en": "Bachelor party", "fr": "Enterrement de vie de garçon", "es": "Despedida de soltero", "de": "Junggesellenabschied"}'::jsonb)->>p_language
 when 'bachelorette-party' then ('{"it": "Addio al nubilato", "en": "Bachelorette party", "fr": "Enterrement de vie de jeune fille", "es": "Despedida de soltera", "de": "Junggesellinnenabschied"}'::jsonb)->>p_language
 when 'graduation' then ('{"it": "Laurea", "en": "Graduation", "fr": "Remise de diplôme", "es": "Graduación", "de": "Studienabschluss"}'::jsonb)->>p_language
 when 'communion' then ('{"it": "Prima Comunione", "en": "First Communion", "fr": "Première communion", "es": "Primera Comunión", "de": "Erstkommunion"}'::jsonb)->>p_language
 when 'confirmation' then ('{"it": "Cresima", "en": "Confirmation", "fr": "Confirmation", "es": "Confirmación", "de": "Firmung"}'::jsonb)->>p_language
 when 'anniversary' then ('{"it": "Anniversario di matrimonio", "en": "Wedding anniversary", "fr": "Anniversaire de mariage", "es": "Aniversario de boda", "de": "Hochzeitstag"}'::jsonb)->>p_language
 when 'gender-reveal' then ('{"it": "Gender reveal", "en": "Gender reveal", "fr": "Gender reveal", "es": "Revelación del sexo del bebé", "de": "Gender Reveal"}'::jsonb)->>p_language
 when 'baby-shower' then ('{"it": "Baby shower", "en": "Baby shower", "fr": "Baby shower", "es": "Baby shower", "de": "Babyparty"}'::jsonb)->>p_language
 when 'retirement' then ('{"it": "Festa di pensionamento", "en": "Retirement party", "fr": "Fête de départ à la retraite", "es": "Fiesta de jubilación", "de": "Abschiedsfeier zum Ruhestand"}'::jsonb)->>p_language
 when 'engagement-party' then ('{"it": "Festa di fidanzamento", "en": "Engagement party", "fr": "Fête de fiançailles", "es": "Fiesta de compromiso", "de": "Verlobungsfeier"}'::jsonb)->>p_language
 when 'proposal' then ('{"it": "Proposta di matrimonio", "en": "Marriage proposal", "fr": "Demande en mariage", "es": "Propuesta de matrimonio", "de": "Heiratsantrag"}'::jsonb)->>p_language
 when 'corporate' then ('{"it": "Evento aziendale", "en": "Corporate event", "fr": "Événement d’entreprise", "es": "Evento de empresa", "de": "Firmenveranstaltung"}'::jsonb)->>p_language
 when 'bar-mitzvah' then ('{"it": "Bar/Bat Mitzvah", "en": "Bar/Bat Mitzvah", "fr": "Bar/Bat Mitzvah", "es": "Bar/Bat Mitzvá", "de": "Bar/Bat Mizwa"}'::jsonb)->>p_language
 when 'quinceanera' then ('{"it": "Quinceañera", "en": "Quinceañera", "fr": "Quinceañera", "es": "Quinceañera", "de": "Quinceañera"}'::jsonb)->>p_language
 when 'charity-gala' then ('{"it": "Evento culturale, benefico o gala", "en": "Cultural, charity or gala event", "fr": "Événement culturel, caritatif ou gala", "es": "Evento cultural, benéfico o gala", "de": "Kultur-, Benefizveranstaltung oder Gala"}'::jsonb)->>p_language
 else case p_language
 when 'it' then case p_plan->>'eventType' when 'fifty' then 'Festa dei 50 anni' else 'Compleanno' end
 when 'fr' then case p_plan->>'eventType' when 'fifty' then 'Fête des 50 ans' else 'Anniversaire' end
 when 'es' then case p_plan->>'eventType' when 'fifty' then 'Fiesta de los 50 años' else 'Cumpleaños' end
 when 'de' then case p_plan->>'eventType' when 'fifty' then '50. Geburtstag' else 'Geburtstag' end
 else case p_plan->>'eventType' when 'fifty' then '50th birthday' else 'Birthday' end end end,
 p_country,p_language,(p_plan->>'eventDate')::date);
 -- The existing events_create_owner_membership trigger maintains membership.
 perform public.save_celebration_party_plan(p_event_id,p_actor_id,0,p_plan);
 return p_event_id;
end $$;

create or replace function private.bump_celebration_workspace() returns trigger
language plpgsql security definer set search_path='' as $$
declare eid uuid;
begin
 if tg_table_name='events' then eid:=new.id;
 elsif tg_op='DELETE' then eid:=old.event_id; else eid:=new.event_id; end if;
 if exists(select 1 from public.events where id=eid and event_type in ('birthday','fifty','bachelor-party','bachelorette-party','graduation','communion','confirmation','anniversary','gender-reveal','baby-shower','retirement','engagement-party','proposal','corporate','bar-mitzvah','quinceanera','charity-gala')) then
  insert into public.celebration_workspace_versions(event_id,revision) values(eid,1)
  on conflict(event_id) do update set revision=celebration_workspace_versions.revision+1;
 end if;
 return null;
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
 where e.id=p_event and e.event_type in ('birthday','fifty','bachelor-party','bachelorette-party','graduation','communion','confirmation','anniversary','gender-reveal','baby-shower','retirement','engagement-party','proposal','corporate','bar-mitzvah','quinceanera','charity-gala');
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
 perform 1 from public.events where id=p_event and event_type in ('birthday','fifty','bachelor-party','bachelorette-party','graduation','communion','confirmation','anniversary','gender-reveal','baby-shower','retirement','engagement-party','proposal','corporate','bar-mitzvah','quinceanera','charity-gala') for update;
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

revoke all on function private.valid_celebration_party_plan(jsonb),private.bump_celebration_workspace() from public,anon,authenticated;
revoke all on function public.save_celebration_party_plan(uuid,uuid,integer,jsonb),public.create_celebration_preview(uuid,uuid,text,text,text,jsonb),public.read_celebration_workspace(uuid,uuid),public.mutate_celebration_workspace(uuid,uuid,uuid,integer,jsonb) from public,anon,authenticated;
grant execute on function public.save_celebration_party_plan(uuid,uuid,integer,jsonb),public.create_celebration_preview(uuid,uuid,text,text,text,jsonb),public.read_celebration_workspace(uuid,uuid),public.mutate_celebration_workspace(uuid,uuid,uuid,integer,jsonb) to service_role;
commit;
