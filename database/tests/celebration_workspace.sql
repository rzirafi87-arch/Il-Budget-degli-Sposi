begin;
insert into auth.users(id,email) values
 ('99160000-0000-4000-8000-000000000001','workspace-owner@example.invalid'),
 ('99160000-0000-4000-8000-000000000002','workspace-stranger@example.invalid');
create function pg_temp.workspace_command(e uuid,a uuid,c jsonb,r uuid default gen_random_uuid()) returns jsonb language plpgsql as $$
begin return public.mutate_celebration_workspace(e,a,r,(public.read_celebration_workspace(e,a)->>'revision')::integer,c);end $$;
do $$
declare actor uuid:='99160000-0000-4000-8000-000000000001'; stranger uuid:='99160000-0000-4000-8000-000000000002';
 eid uuid; other uuid:='99160000-0000-4000-8000-000000000003'; cost uuid; guest uuid; contact uuid; req uuid; pay uuid; rev integer;
 plan jsonb:='{"version":1,"eventType":"birthday","role":"celebrant","scenario":"home","celebrantName":"Synthetic","age":null,"eventDate":null,"startTime":"","venue":"","address":"","replyBy":null,"replyContact":"","theme":"","privateNotes":"PRIVATE_SYNTHETIC","programme":[],"completed":{}}';
 command jsonb; before_data jsonb; result jsonb; type text; role text; catalog uuid; before_count integer;
begin
 perform public.create_celebration_preview(other,actor,'synthetic_workspace_other_001','IT','it',plan);
 foreach type in array array['birthday','fifty'] loop
  eid:=gen_random_uuid();cost:=gen_random_uuid();guest:=gen_random_uuid();contact:=gen_random_uuid();
  perform public.create_celebration_preview(eid,actor,'synthetic_workspace_'||replace(eid::text,'-',''),'IT','it',plan||jsonb_build_object('eventType',type,'age',case when type='fifty' then 50 else null end));
  before_data:=public.read_celebration_workspace(other,actor);
  perform pg_temp.workspace_command(eid,actor,'{"kind":"budget","totalBudget":2000,"currency":"EUR"}');
  command:=jsonb_build_object('kind','expense','id',cost,'category','Food','subcategory','Menu','description','Synthetic quote','supplier','Private supplier','amount',1000,'stage','quote','savedSupplierId',null);
  rev:=(public.read_celebration_workspace(eid,actor)->>'revision')::integer; req:=gen_random_uuid();
  result:=public.mutate_celebration_workspace(eid,actor,req,rev,command);
  if public.mutate_celebration_workspace(eid,actor,req,rev,command)<>result then raise exception 'REPLAY_RESULT_CHANGED';end if;
  if (select count(*) from public.expenses where event_id=eid)<>1 then raise exception 'EXPENSE_DUPLICATED';end if;
  begin
   perform public.mutate_celebration_workspace(eid,actor,req,rev,command||'{"amount":2000}');raise exception 'CHANGED_REPLAY_ACCEPTED';
  exception when serialization_failure then null;end;
  begin
   perform public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),rev,command);raise exception 'STALE_WRITE_ACCEPTED';
  exception when serialization_failure then null;end;
  pay:=gen_random_uuid();
  command:=jsonb_build_object('kind','payment','id',pay,'expenseId',cost,'amount',250,'date','2030-01-15','note','Private note');
  begin perform pg_temp.workspace_command(eid,actor,command);raise exception 'QUOTE_PAYMENT_ACCEPTED';exception when invalid_parameter_value then null;end;
  command:=jsonb_build_object('kind','expense','id',cost,'category','Food','subcategory','Menu','description','Accepted quote','supplier','Private supplier','amount',1000,'stage','committed','savedSupplierId',null);
  perform pg_temp.workspace_command(eid,actor,command);
  if (select count(*) from public.expenses where event_id=eid)<>1 then raise exception 'ACCEPT_DUPLICATED_EXPENSE';end if;
  command:=jsonb_build_object('kind','payment','id',pay,'expenseId',cost,'amount',250,'date','2030-01-15','note','Private note');
  req:=gen_random_uuid();rev:=(public.read_celebration_workspace(eid,actor)->>'revision')::integer;
  result:=public.mutate_celebration_workspace(eid,actor,req,rev,command);
  perform public.mutate_celebration_workspace(eid,actor,req,rev,command);
  -- The installment UUID is also idempotent under a different HTTP request UUID.
  perform pg_temp.workspace_command(eid,actor,command);
  if (select paid_amount from public.expenses where id=cost)<>250 or (select jsonb_array_length(payment_installments) from public.expenses where id=cost)<>1 then raise exception 'DEPOSIT_DUPLICATED';end if;
  begin perform pg_temp.workspace_command(eid,actor,command||'{"amount":251}');raise exception 'CHANGED_PAYMENT_RETRY_ACCEPTED';exception when serialization_failure then null;end;
  begin perform pg_temp.workspace_command(eid,actor,command||jsonb_build_object('id',gen_random_uuid(),'amount',751));raise exception 'OVERPAYMENT_ACCEPTED';exception when invalid_parameter_value then null;end;
  perform pg_temp.workspace_command(eid,actor,command||jsonb_build_object('id',gen_random_uuid(),'amount',750));
  if (select paid_amount from public.expenses where id=cost)<>1000 then raise exception 'BALANCE_WRONG';end if;
  if (select status from public.expenses where id=cost)<>'approved' then raise exception 'SETTLEMENT_STATUS_WRONG';end if;
  begin perform pg_temp.workspace_command(eid,actor,jsonb_build_object('kind','expense','id',cost,'category','Food','subcategory','Menu','description','Reduce','supplier','','amount',999,'stage','committed','savedSupplierId',null));raise exception 'BELOW_PAID_ACCEPTED';exception when invalid_parameter_value then null;end;
  command:=jsonb_build_object('kind','guest','id',guest,'name','Synthetic guest','rsvp','pending','notes','PRIVATE_GUEST');
  perform pg_temp.workspace_command(eid,actor,command);
  perform pg_temp.workspace_command(eid,actor,command||'{"rsvp":"yes"}');
  if (select count(*) from public.guests where event_id=eid)<>1 or not (select attending and rsvp_received from public.guests where id=guest) then raise exception 'GUEST_REPLAY_OR_RSVP_WRONG';end if;
  command:=jsonb_build_object('kind','contact','id',contact,'entityType','supplier','name','Personal supplier','address','Synthetic address','phone','','email','');
  perform pg_temp.workspace_command(eid,actor,command);
  perform pg_temp.workspace_command(eid,actor,command||'{"name":"Edited personal supplier"}');
  if (select count(*) from public.event_private_catalog_records where id=contact)<>1 then raise exception 'CONTACT_DUPLICATED';end if;
  catalog:=gen_random_uuid();
  insert into public.suppliers(id,name,category,region,province,city,country_code,source,external_id,verification_status)
  values(catalog,'Synthetic supplier '||type,'catering','Lazio','RM','Roma','it','admin_import',catalog::text,'VERIFIED');
  perform pg_temp.workspace_command(eid,actor,jsonb_build_object('kind','catalog','entityType','supplier','catalogId',catalog,'quote',300,'selected',true));
  if (select quote_amount from public.saved_suppliers where event_id=eid and supplier_id=catalog)<>300 then raise exception 'SUPPLIER_QUOTE_LOST';end if;
  catalog:=gen_random_uuid();
  insert into public.locations(id,name,region,province,city,country_code,source,external_id,verification_status)
  values(catalog,'Synthetic venue '||type,'Lazio','RM','Roma','it','admin_import',catalog::text,'VERIFIED');
  perform pg_temp.workspace_command(eid,actor,jsonb_build_object('kind','catalog','entityType','location','catalogId',catalog,'quote',500,'selected',true));
  if not (select selected from public.saved_locations where event_id=eid and location_id=catalog) then raise exception 'VENUE_SELECTION_LOST';end if;
  if jsonb_array_length(public.read_celebration_workspace(eid,actor)->'contacts')<>3 then raise exception 'CONTACT_PROJECTION_WRONG';end if;
  -- Direct canonical edits must invalidate a stale workspace revision too.
  rev:=(public.read_celebration_workspace(eid,actor)->>'revision')::integer;
  update public.guests set name='External canonical edit' where id=guest;
  begin perform public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),rev,'{"kind":"budget","totalBudget":3000,"currency":"EUR"}');raise exception 'CANONICAL_EDIT_NOT_TRACKED';exception when serialization_failure then null;end;
  begin perform public.read_celebration_workspace(eid,stranger);raise exception 'FOREIGN_READ_ACCEPTED';exception when insufficient_privilege then null;end;
  begin perform pg_temp.workspace_command(other,actor,jsonb_build_object('kind','payment','id',gen_random_uuid(),'expenseId',cost,'amount',1,'date','2030-01-15','note',''));raise exception 'CROSS_EVENT_PAYMENT_ACCEPTED';exception when insufficient_privilege then null;end;
  begin perform pg_temp.workspace_command(other,actor,jsonb_build_object('kind','guest','id',guest,'name','Foreign','rsvp','no','notes',''));raise exception 'CROSS_EVENT_GUEST_ACCEPTED';exception when insufficient_privilege then null;end;
  if public.read_celebration_workspace(other,actor)<>before_data then raise exception 'CROSSED_EVENT_WRITE';end if;
  before_count:=(select count(*) from public.categories where event_id=eid);
  execute 'alter table public.expenses add constraint synthetic_workspace_failure check (description is distinct from ''ROLLBACK_CANARY'')';
  begin
   perform pg_temp.workspace_command(eid,actor,jsonb_build_object('kind','expense','id',gen_random_uuid(),'category','Rollback category','subcategory','Rollback item','description','ROLLBACK_CANARY','supplier','','amount',10,'stage','committed','savedSupplierId',null));raise exception 'ROLLBACK_NOT_EXERCISED';
  exception when check_violation then null;end;
  if (select count(*) from public.categories where event_id=eid)<>before_count then raise exception 'ORPHAN_CATEGORY_AFTER_FAILURE';end if;
  execute 'alter table public.expenses drop constraint synthetic_workspace_failure';
 end loop;
 foreach role in array array['anon','authenticated'] loop
  if has_table_privilege(role,'public.celebration_workspace_requests','select') or has_function_privilege(role,'public.mutate_celebration_workspace(uuid,uuid,uuid,integer,jsonb)','execute') or has_function_privilege(role,'public.read_celebration_workspace(uuid,uuid)','execute') then raise exception 'WORKSPACE_CLIENT_PRIVILEGE_LEAK';end if;
 end loop;
 raise notice 'PASS_CELEBRATION_WORKSPACE_FULL_SCHEMA';
end $$;
rollback;
