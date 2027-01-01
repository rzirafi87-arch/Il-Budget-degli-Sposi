-- Diciottesimo on the celebration page (20270101180000). Synthetic fixture, rolled back.
begin;
insert into auth.users(id,email) values ('99270118-0000-4000-8000-000000000001','eighteenth-owner@example.invalid');
do $$
declare actor uuid:='99270118-0000-4000-8000-000000000001';
 eid uuid:=gen_random_uuid(); legacy uuid:=gen_random_uuid(); expense uuid:=gen_random_uuid();
 ws jsonb; result jsonb;
 p jsonb:='{"version":1,"eventType":"eighteenth","role":"celebrant","scenario":"hall","celebrantName":"Synthetic","age":18,"eventDate":"2030-06-14","startTime":"20:00","venue":"","address":"","replyBy":null,"replyContact":"","theme":"","privateNotes":"","programme":[],"completed":{}}';
begin
 if not private.valid_celebration_party_plan(p) then raise exception 'EIGHTEENTH_PLAN_REJECTED';end if;
 if private.valid_celebration_party_plan(p||'{"age":19}') then raise exception 'EIGHTEENTH_AGE_NOT_CHECKED';end if;
 if private.valid_celebration_party_plan(p||'{"scenario":"weekend"}') then raise exception 'EIGHTEENTH_SCENARIO_NOT_CHECKED';end if;
 if not private.valid_celebration_party_plan(p||'{"eventType":"fifty","age":50}') then raise exception 'FIFTY_RULE_LOST';end if;
 if private.valid_celebration_party_plan(p||'{"eventType":"fifty","age":18}') then raise exception 'FIFTY_AGE_RULE_LOST';end if;
 if public.create_celebration_preview(eid,actor,'synthetic_'||replace(eid::text,'-',''),'IT','it',p)<>eid then raise exception 'CREATE_FAILED';end if;
 if (select name||'/'||event_type from public.events where id=eid)<>'Diciottesimo/eighteenth' then raise exception 'NAME_OR_TYPE_WRONG';end if;
 ws:=public.read_celebration_workspace(eid,actor);
 result:=public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(ws->>'revision')::integer,'{"kind":"budget","totalBudget":3000,"currency":"EUR"}');
 result:=public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(result->>'revision')::integer,
  jsonb_build_object('kind','expense','id',expense,'category','venue','subcategory','Sala','description','Synthetic','supplier','','amount',1200,'stage','committed','savedSupplierId',null,'share','common'));
 if (select total_budget from public.events where id=eid)<>3000 or not exists(select 1 from public.expenses where id=expense) then raise exception 'WORKSPACE_WRITE_LOST';end if;
 if public.save_celebration_party_plan(eid,actor,1,p||'{"details":{"split":{"people":[],"expenses":[],"transfers":[]}}}')<>2 then raise exception 'SPLIT_DETAILS_REJECTED';end if;
 -- An eighteenth created with the old setup (no plan) opens on the new page too.
 insert into public.events(id,owner_id,public_id,event_type,name,country,language) values(legacy,actor,'synthetic_legacy_eighteenth_01','eighteenth','Vecchio','IT','it');
 if public.read_celebration_workspace(legacy,actor)->>'eventType'<>'eighteenth' then raise exception 'LEGACY_NOT_READABLE';end if;
 if public.save_celebration_party_plan(legacy,actor,0,p)<>1 then raise exception 'LEGACY_PLAN_NOT_SAVED';end if;
 raise notice 'PASS_EIGHTEENTH_CELEBRATION';
end $$;
rollback;
