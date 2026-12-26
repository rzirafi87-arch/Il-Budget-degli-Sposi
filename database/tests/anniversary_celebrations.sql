-- Synthetic fixture only; run on the disposable full-schema stack and roll back.
begin;
insert into auth.users(id,email) values
 ('99261000-0000-4000-8000-000000000001','anniversary-owner@example.invalid'),
 ('99261000-0000-4000-8000-000000000002','anniversary-stranger@example.invalid');
do $$
declare actor uuid:='99261000-0000-4000-8000-000000000001';
 stranger uuid:='99261000-0000-4000-8000-000000000002';
 scen text; eid uuid; expense uuid; guest uuid; request uuid; result jsonb; workspace jsonb; rev integer;
 base jsonb:='{"version":1,"eventType":"anniversary","role":"organizer","scenario":"undecided","celebrantName":"Synthetic couple","age":25,"eventDate":"2030-06-14","startTime":"20:00","venue":"Trattoria","address":"","replyBy":"2030-06-01","replyContact":"Famiglia","theme":"","privateNotes":"PRIVATE_ANNIVERSARY","programme":[{"id":"toast","title":"Brindisi","at":"2030-06-14T22:00"}],"completed":{}}';
 p jsonb;
begin
 foreach scen in array array['dinner','family','vows'] loop
  eid:=gen_random_uuid(); expense:=gen_random_uuid(); guest:=gen_random_uuid(); request:=gen_random_uuid();
  p:=base||jsonb_build_object('scenario',scen);
  if public.create_celebration_preview(eid,actor,'synthetic_'||replace(eid::text,'-',''),'IT','it',p)<>eid then raise exception 'CREATE_ANNIVERSARY_FAILED %',scen;end if;
  perform public.create_celebration_preview(eid,actor,'synthetic_retry_000001','IT','it',p);
  if (select count(*) from public.events where id=eid)<>1 then raise exception 'DUPLICATE_ANNIVERSARY %',scen;end if;
  if (select name from public.events where id=eid)<>'Anniversario di matrimonio' or (select event_date from public.events where id=eid)<>date '2030-06-14' then raise exception 'ANNIVERSARY_EVENT_LOST %',scen;end if;
  if not private.valid_celebration_party_plan(p||'{"age":null}') then raise exception 'OPTIONAL_YEARS_REJECTED %',scen;end if;
  if private.valid_celebration_party_plan(p||'{"scenario":"weekend"}') or private.valid_celebration_party_plan(p||'{"age":200}') then raise exception 'INVALID_ANNIVERSARY_ACCEPTED %',scen;end if;
  workspace:=public.read_celebration_workspace(eid,actor);
  if workspace->>'eventType'<>'anniversary' then raise exception 'WORKSPACE_TYPE_LOST %',scen;end if;
  result:=public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(workspace->>'revision')::integer,'{"kind":"budget","totalBudget":1600,"currency":"EUR"}');
  result:=public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(result->>'revision')::integer,
   jsonb_build_object('kind','expense','id',expense,'category','food','subcategory','Pranzo','description','Synthetic lunch','supplier','','amount',1400,'stage','committed','savedSupplierId',null,'share','common'));
  result:=public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(result->>'revision')::integer,
   jsonb_build_object('kind','guest','id',guest,'name','Synthetic guest','rsvp','yes','notes','','ceremonyRsvp','pending','menu','pending'));
  rev:=(result->>'revision')::integer;
  result:=public.mutate_celebration_workspace(eid,actor,request,rev,
   jsonb_build_object('kind','payment','id',request,'expenseId',expense,'amount',270,'date','2030-05-01','note','PRIVATE_PAYMENT'));
  if public.mutate_celebration_workspace(eid,actor,request,rev,
   jsonb_build_object('kind','payment','id',request,'expenseId',expense,'amount',270,'date','2030-05-01','note','PRIVATE_PAYMENT'))<>result then raise exception 'PAYMENT_REPLAY_LOST %',scen;end if;
  if (select paid_amount from public.expenses where id=expense)<>270 or (select jsonb_array_length(payment_installments) from public.expenses where id=expense)<>1 then raise exception 'CANONICAL_PAYMENT_DUPLICATED %',scen;end if;
  if (select count(*) from public.guests where event_id=eid and attending)<>1 then raise exception 'GUEST_LOST %',scen;end if;
  if public.save_celebration_party_plan(eid,actor,1,p||'{"role":"celebrant","completed":{"prepare":true}}')<>2 then raise exception 'ANNIVERSARY_PLAN_SAVE_FAILED %',scen;end if;
  begin
   perform public.read_celebration_workspace(eid,stranger);
   raise exception 'FOREIGN_ANNIVERSARY_READ %',scen;
  exception when insufficient_privilege then null;end;
  begin
   perform public.save_celebration_party_plan(eid,actor,2,p||'{"eventType":"birthday","scenario":"home"}');
   raise exception 'CROSSED_ANNIVERSARY_TYPE %',scen;
  exception when insufficient_privilege then null;end;
 end loop;
 -- Earlier types keep their rules after the replacement.
 if private.valid_celebration_party_plan(base||'{"eventType":"graduation","scenario":"toast"}') then raise exception 'CEREMONY_AGE_RULE_LOST';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"communion","scenario":"vows","age":null}') then raise exception 'CEREMONY_SCENARIO_RULE_LOST';end if;
 if not private.valid_celebration_party_plan(base||'{"eventType":"confirmation","scenario":"lunch","age":null}') then raise exception 'CEREMONY_PLAN_REJECTED';end if;
 raise notice 'PASS_ANNIVERSARY_CANONICAL_LIFECYCLE';
end $$;
rollback;
