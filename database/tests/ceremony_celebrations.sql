-- Synthetic fixture only; run on the disposable full-schema stack and roll back.
begin;
insert into auth.users(id,email) values
 ('99230000-0000-4000-8000-000000000001','ceremony-owner@example.invalid'),
 ('99230000-0000-4000-8000-000000000002','ceremony-stranger@example.invalid');
do $$
declare actor uuid:='99230000-0000-4000-8000-000000000001';
 stranger uuid:='99230000-0000-4000-8000-000000000002';
 kind text; scen text; eid uuid; expense uuid; request uuid; result jsonb; workspace jsonb; rev integer; i integer;
 kinds text[]:=array['graduation','communion','confirmation'];
 scenarios text[]:=array['dinner','home','aperitif'];
 wrong text[]:=array['weekend','hall','restaurant'];
 base jsonb:='{"version":1,"eventType":"graduation","role":"organizer","scenario":"undecided","celebrantName":"Synthetic","age":null,"eventDate":"2030-05-18","startTime":"11:00","venue":"Chiesa","address":"","replyBy":"2030-05-10","replyContact":"Famiglia","theme":"","privateNotes":"PRIVATE_CEREMONY","programme":[{"id":"lunch","title":"Pranzo","at":"2030-05-18T13:00"}],"completed":{}}';
 p jsonb;
begin
 for i in 1..3 loop
  kind:=kinds[i]; scen:=scenarios[i];
  eid:=gen_random_uuid(); expense:=gen_random_uuid(); request:=gen_random_uuid();
  p:=base||jsonb_build_object('eventType',kind,'scenario',scen);
  if public.create_celebration_preview(eid,actor,'synthetic_'||replace(eid::text,'-',''),'IT','it',p)<>eid then raise exception 'CREATE_CEREMONY_FAILED %',kind;end if;
  perform public.create_celebration_preview(eid,actor,'synthetic_retry_000001','IT','it',p);
  if (select count(*) from public.events where id=eid)<>1 then raise exception 'DUPLICATE_CEREMONY %',kind;end if;
  if (select name from public.events where id=eid) not in ('Laurea','Prima Comunione','Cresima') then raise exception 'CEREMONY_NAME_LOST %',kind;end if;
  if private.valid_celebration_party_plan(p||'{"age":8}') or private.valid_celebration_party_plan(p||jsonb_build_object('scenario',wrong[i])) then raise exception 'INVALID_CEREMONY_ACCEPTED %',kind;end if;
  workspace:=public.read_celebration_workspace(eid,actor);
  if workspace->>'eventType'<>kind then raise exception 'WORKSPACE_TYPE_LOST %',kind;end if;
  result:=public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(workspace->>'revision')::integer,'{"kind":"budget","totalBudget":1500,"currency":"EUR"}');
  result:=public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(result->>'revision')::integer,
   jsonb_build_object('kind','expense','id',expense,'category','adultMeal','subcategory','Pranzo','description','Synthetic lunch','supplier','','amount',900,'stage','committed','savedSupplierId',null));
  rev:=(result->>'revision')::integer;
  result:=public.mutate_celebration_workspace(eid,actor,request,rev,
   jsonb_build_object('kind','payment','id',request,'expenseId',expense,'amount',300,'date','2030-05-01','note','PRIVATE_PAYMENT'));
  if public.mutate_celebration_workspace(eid,actor,request,rev,
   jsonb_build_object('kind','payment','id',request,'expenseId',expense,'amount',300,'date','2030-05-01','note','PRIVATE_PAYMENT'))<>result then raise exception 'PAYMENT_REPLAY_LOST %',kind;end if;
  if (select paid_amount from public.expenses where id=expense)<>300 or (select jsonb_array_length(payment_installments) from public.expenses where id=expense)<>1 then raise exception 'CANONICAL_PAYMENT_DUPLICATED %',kind;end if;
  if public.save_celebration_party_plan(eid,actor,1,p||'{"role":"celebrant","completed":{"prepare":true}}')<>2 then raise exception 'CEREMONY_PLAN_SAVE_FAILED %',kind;end if;
  begin
   perform public.read_celebration_workspace(eid,stranger);
   raise exception 'FOREIGN_CEREMONY_READ %',kind;
  exception when insufficient_privilege then null;end;
  begin
   perform public.save_celebration_party_plan(eid,actor,2,p||'{"eventType":"birthday","scenario":"home"}');
   raise exception 'CROSSED_CEREMONY_TYPE %',kind;
  exception when insufficient_privilege then null;end;
 end loop;
 raise notice 'PASS_CEREMONY_CANONICAL_LIFECYCLE';
end $$;
rollback;
