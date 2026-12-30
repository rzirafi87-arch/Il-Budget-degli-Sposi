-- Synthetic fixture only; run on the disposable full-schema stack and roll back.
begin;
insert into auth.users(id,email) values
 ('99210000-0000-4000-8000-000000000001','prewedding-owner@example.invalid'),
 ('99210000-0000-4000-8000-000000000002','prewedding-stranger@example.invalid');
do $$
declare actor uuid:='99210000-0000-4000-8000-000000000001';
 stranger uuid:='99210000-0000-4000-8000-000000000002';
 kind text; eid uuid; expense uuid; request uuid; result jsonb; workspace jsonb; rev integer;
 p jsonb:='{"version":1,"eventType":"bachelor-party","role":"organizer","scenario":"weekend","celebrantName":"Synthetic","age":null,"eventDate":"2030-05-18","startTime":"18:00","venue":"Ritrovo","address":"","replyBy":"2030-05-10","replyContact":"Referente","theme":"","privateNotes":"PRIVATE_PREWEDDING","programme":[{"id":"return","title":"Rientro","at":"2030-05-20T16:30"}],"completed":{}}';
begin
 foreach kind in array array['bachelor-party','bachelorette-party'] loop
  eid:=gen_random_uuid(); expense:=gen_random_uuid(); request:=gen_random_uuid();
  p:=jsonb_set(p,'{eventType}',to_jsonb(kind));
  if public.create_celebration_preview(eid,actor,'synthetic_'||replace(eid::text,'-',''),'IT','it',p)<>eid then raise exception 'CREATE_PREWEDDING_FAILED';end if;
  perform public.create_celebration_preview(eid,actor,'synthetic_retry_000001','IT','it',p);
  if (select count(*) from public.events where id=eid)<>1 then raise exception 'DUPLICATE_PREWEDDING';end if;
  if private.valid_celebration_party_plan(p||'{"age":30}') or private.valid_celebration_party_plan(p||'{"scenario":"home"}') then raise exception 'INVALID_PREWEDDING_ACCEPTED';end if;
  workspace:=public.read_celebration_workspace(eid,actor);
  if workspace->>'eventType'<>kind then raise exception 'WORKSPACE_TYPE_LOST';end if;
  result:=public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(workspace->>'revision')::integer,'{"kind":"budget","totalBudget":2000,"currency":"EUR"}');
  result:=public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(result->>'revision')::integer,
   jsonb_build_object('kind','expense','id',expense,'category','Servizi','subcategory','Cena','description','Synthetic dinner','supplier','','amount',1000,'stage','committed','savedSupplierId',null));
  rev:=(result->>'revision')::integer;
  result:=public.mutate_celebration_workspace(eid,actor,request,rev,
   jsonb_build_object('kind','payment','id',request,'expenseId',expense,'amount',250,'date','2030-05-10','note','PRIVATE_PAYMENT'));
  if public.mutate_celebration_workspace(eid,actor,request,rev,
   jsonb_build_object('kind','payment','id',request,'expenseId',expense,'amount',250,'date','2030-05-10','note','PRIVATE_PAYMENT'))<>result then raise exception 'PAYMENT_REPLAY_LOST';end if;
  if (select paid_amount from public.expenses where id=expense)<>250 or (select jsonb_array_length(payment_installments) from public.expenses where id=expense)<>1 then raise exception 'CANONICAL_PAYMENT_DUPLICATED';end if;
  if public.save_celebration_party_plan(eid,actor,1,p||'{"role":"celebrant","completed":{"prepare":true}}')<>2 then raise exception 'PREWEDDING_PLAN_SAVE_FAILED';end if;
  begin
   perform public.read_celebration_workspace(eid,stranger);
   raise exception 'FOREIGN_PREWEDDING_READ';
  exception when insufficient_privilege then null;end;
  begin
   perform public.save_celebration_party_plan(eid,actor,2,p||jsonb_build_object('eventType',case when kind='bachelor-party' then 'bachelorette-party' else 'bachelor-party' end));
   raise exception 'CROSSED_PREWEDDING_TYPE';
  exception when insufficient_privilege then null;end;
 end loop;
 raise notice 'PASS_PREWEDDING_CANONICAL_LIFECYCLE';
end $$;
rollback;
