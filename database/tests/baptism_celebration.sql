-- Battesimo on the celebration page (20270102130000). Synthetic fixture, rolled back.
begin;
insert into auth.users(id,email) values ('99270102-0000-4000-8000-000000000001','baptism-owner@example.invalid');
do $$
declare actor uuid:='99270102-0000-4000-8000-000000000001';
 eid uuid:=gen_random_uuid(); expense uuid:=gen_random_uuid();
 ws jsonb; result jsonb;
 p jsonb:='{"version":1,"eventType":"baptism","role":"celebrant","scenario":"restaurant","celebrantName":"Synthetic","age":null,"eventDate":"2030-05-12","startTime":"11:00","venue":"","address":"","replyBy":null,"replyContact":"","theme":"","privateNotes":"","programme":[],"completed":{}}';
begin
 if not private.valid_celebration_party_plan(p) then raise exception 'BAPTISM_PLAN_REJECTED';end if;
 if not private.valid_celebration_party_plan(p||'{"scenario":"hall","moreScenarios":["home"]}') then raise exception 'BAPTISM_SCENARIOS_REJECTED';end if;
 if private.valid_celebration_party_plan(p||'{"age":1}') then raise exception 'BAPTISM_AGE_NOT_CHECKED';end if;
 if private.valid_celebration_party_plan(p||'{"scenario":"weekend"}') then raise exception 'BAPTISM_SCENARIO_NOT_CHECKED';end if;
 if not private.valid_celebration_party_plan(p||'{"details":{"sponsor":{"name":"Synthetic","role":"godmother"}}}') then raise exception 'BAPTISM_SPONSOR_REJECTED';end if;
 if private.valid_celebration_party_plan(p||'{"details":{"proclamation":{"date":null,"time":"","place":""}}}') then raise exception 'BAPTISM_DETAILS_NOT_CHECKED';end if;
 if not private.valid_celebration_party_plan(p||'{"eventType":"confirmation","scenario":"lunch"}') then raise exception 'CONFIRMATION_RULE_LOST';end if;
 if public.create_celebration_preview(eid,actor,'synthetic_'||replace(eid::text,'-',''),'IT','it',p)<>eid then raise exception 'CREATE_FAILED';end if;
 if (select name||'/'||event_type from public.events where id=eid)<>'Battesimo/baptism' then raise exception 'NAME_OR_TYPE_WRONG';end if;
 ws:=public.read_celebration_workspace(eid,actor);
 if ws->>'eventType'<>'baptism' then raise exception 'WORKSPACE_NOT_READABLE';end if;
 result:=public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(ws->>'revision')::integer,'{"kind":"budget","totalBudget":2500,"currency":"EUR"}');
 result:=public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(result->>'revision')::integer,
  jsonb_build_object('kind','expense','id',expense,'category','cake','subcategory','Torta','description','Synthetic','supplier','','amount',150,'stage','committed','savedSupplierId',null,'share','common'));
 if (select total_budget from public.events where id=eid)<>2500 or not exists(select 1 from public.expenses where id=expense) then raise exception 'WORKSPACE_WRITE_LOST';end if;
 raise notice 'PASS_BAPTISM_CELEBRATION';
end $$;
rollback;
