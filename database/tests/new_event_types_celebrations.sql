-- Synthetic fixture only; run on the disposable full-schema stack and roll back.
begin;
insert into auth.users(id,email) values
 ('99262000-0000-4000-8000-000000000001','new-events-owner@example.invalid'),
 ('99262000-0000-4000-8000-000000000002','new-events-stranger@example.invalid');
do $$
declare actor uuid:='99262000-0000-4000-8000-000000000001';
 stranger uuid:='99262000-0000-4000-8000-000000000002';
 c text[]; eid uuid; expense uuid; guest uuid; request uuid; result jsonb; workspace jsonb; rev integer; p jsonb;
 base jsonb:='{"version":1,"eventType":"birthday","role":"organizer","scenario":"undecided","celebrantName":"Synthetic","age":null,"eventDate":"2030-06-14","startTime":"18:00","venue":"Sala","address":"","replyBy":"2030-06-01","replyContact":"Referente","theme":"","privateNotes":"PRIVATE_NEW_EVENT","programme":[{"id":"welcome","title":"Accoglienza","at":"2030-06-14T18:30"}],"completed":{}}';
begin
 foreach c slice 1 in array array[array['gender-reveal','home','hall','Gender reveal'],array['baby-shower','home','hall','Baby shower'],array['retirement','aperitif','family','Festa di pensionamento'],array['engagement-party','home','hall','Festa di fidanzamento'],array['proposal','home','toast','Proposta di matrimonio'],array['corporate','day-out','dinner','Evento aziendale'],array['bar-mitzvah','ceremony','hall','Bar/Bat Mitzvah'],array['quinceanera','family','hall','Quinceañera'],array['charity-gala','aperitif','hall','Evento culturale, benefico o gala']] loop
  eid:=gen_random_uuid(); expense:=gen_random_uuid(); guest:=gen_random_uuid(); request:=gen_random_uuid();
  p:=base||jsonb_build_object('eventType',c[1],'scenario',c[2]);
  if public.create_celebration_preview(eid,actor,'synthetic_'||replace(eid::text,'-',''),'IT','it',p)<>eid then raise exception 'CREATE_FAILED %',c[1];end if;
  perform public.create_celebration_preview(eid,actor,'synthetic_retry_000001','IT','it',p);
  if (select count(*) from public.events where id=eid)<>1 then raise exception 'DUPLICATE_EVENT %',c[1];end if;
  if (select name from public.events where id=eid)<>c[4] or (select event_date from public.events where id=eid)<>date '2030-06-14' then raise exception 'EVENT_NAME_OR_DATE_LOST %',c[1];end if;
  if not private.valid_celebration_party_plan(p||jsonb_build_object('scenario',c[3])) then raise exception 'FORMAT_REJECTED %',c[1];end if;
  if private.valid_celebration_party_plan(p||'{"scenario":"vows"}') then raise exception 'FOREIGN_FORMAT_ACCEPTED %',c[1];end if;
  workspace:=public.read_celebration_workspace(eid,actor);
  if workspace->>'eventType'<>c[1] then raise exception 'WORKSPACE_TYPE_LOST %',c[1];end if;
  result:=public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(workspace->>'revision')::integer,'{"kind":"budget","totalBudget":1600,"currency":"EUR"}');
  result:=public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(result->>'revision')::integer,
   jsonb_build_object('kind','expense','id',expense,'category','venue','subcategory','Sala','description','Synthetic venue','supplier','','amount',1400,'stage','committed','savedSupplierId',null,'share','common'));
  result:=public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(result->>'revision')::integer,
   jsonb_build_object('kind','guest','id',guest,'name','Synthetic guest','rsvp','yes','notes','','ceremonyRsvp','pending','menu','pending'));
  rev:=(result->>'revision')::integer;
  result:=public.mutate_celebration_workspace(eid,actor,request,rev,
   jsonb_build_object('kind','payment','id',request,'expenseId',expense,'amount',270,'date','2030-05-01','note','PRIVATE_PAYMENT'));
  if public.mutate_celebration_workspace(eid,actor,request,rev,
   jsonb_build_object('kind','payment','id',request,'expenseId',expense,'amount',270,'date','2030-05-01','note','PRIVATE_PAYMENT'))<>result then raise exception 'PAYMENT_REPLAY_LOST %',c[1];end if;
  if (select paid_amount from public.expenses where id=expense)<>270 or (select jsonb_array_length(payment_installments) from public.expenses where id=expense)<>1 then raise exception 'CANONICAL_PAYMENT_DUPLICATED %',c[1];end if;
  if (select count(*) from public.guests where event_id=eid and attending)<>1 then raise exception 'GUEST_LOST %',c[1];end if;
  if public.save_celebration_party_plan(eid,actor,1,p||'{"role":"celebrant","completed":{"prepare":true}}')<>2 then raise exception 'PLAN_SAVE_FAILED %',c[1];end if;
  begin
   perform public.read_celebration_workspace(eid,stranger);
   raise exception 'FOREIGN_READ %',c[1];
  exception when insufficient_privilege then null;end;
  begin
   perform public.save_celebration_party_plan(eid,actor,2,p||'{"eventType":"birthday","scenario":"home"}');
   raise exception 'CROSSED_TYPE %',c[1];
  exception when insufficient_privilege then null;end;
 end loop;
 -- Earlier types keep their rules after the replacement.
 if private.valid_celebration_party_plan(base||'{"eventType":"anniversary","scenario":"weekend"}') then raise exception 'ANNIVERSARY_SCENARIO_RULE_LOST';end if;
 if not private.valid_celebration_party_plan(base||'{"eventType":"anniversary","scenario":"vows","age":25}') then raise exception 'ANNIVERSARY_PLAN_REJECTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"graduation","scenario":"toast","age":8}') then raise exception 'CEREMONY_AGE_RULE_LOST';end if;
 raise notice 'PASS_NEW_EVENT_TYPES_CANONICAL_LIFECYCLE';
end $$;
rollback;
