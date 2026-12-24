-- Synthetic fixture only; run on the disposable full-schema stack and roll back.
-- Ceremony reply, meal and family share: stored, read back, validated, kept when a legacy command omits them.
begin;
insert into auth.users(id,email) values
 ('99240000-0000-4000-8000-000000000001','ceremony-details-owner@example.invalid'),
 ('99240000-0000-4000-8000-000000000002','ceremony-details-stranger@example.invalid');
do $$
declare actor uuid:='99240000-0000-4000-8000-000000000001';
 stranger uuid:='99240000-0000-4000-8000-000000000002';
 eid uuid:=gen_random_uuid(); guest uuid:=gen_random_uuid(); expense uuid:=gen_random_uuid(); result jsonb; ws jsonb;
 p jsonb:='{"version":1,"eventType":"communion","role":"organizer","scenario":"restaurant","celebrantName":"Synthetic","age":null,"eventDate":"2030-05-18","startTime":"11:00","venue":"","address":"","replyBy":null,"replyContact":"","theme":"","privateNotes":"","programme":[],"completed":{}}';
 rev integer;
begin
 perform public.create_celebration_preview(eid,actor,'synthetic_'||replace(eid::text,'-',''),'IT','it',p);
 rev:=(public.read_celebration_workspace(eid,actor)->>'revision')::integer;
 result:=public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),rev,
  jsonb_build_object('kind','guest','id',guest,'name','Synthetic guest','rsvp','yes','notes','','ceremonyRsvp','no','menu','child'));
 result:=public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(result->>'revision')::integer,
  jsonb_build_object('kind','expense','id',expense,'category','venue','subcategory','Sala','description','Synthetic hall','supplier','','amount',800,'stage','committed','savedSupplierId',null,'share','family_b'));
 ws:=public.read_celebration_workspace(eid,actor);
 if ws->'guests'->0->>'ceremonyRsvp'<>'no' or ws->'guests'->0->>'menu'<>'child' or ws->'guests'->0->>'rsvp'<>'yes' then raise exception 'GUEST_DETAILS_LOST %',ws->'guests';end if;
 if ws->'expenses'->0->>'share'<>'family_b' then raise exception 'SHARE_LOST %',ws->'expenses';end if;
 -- A client deployed before the details omits the keys: stored values stay.
 result:=public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(ws->>'revision')::integer,
  jsonb_build_object('kind','guest','id',guest,'name','Renamed guest','rsvp','no','notes',''));
 result:=public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(result->>'revision')::integer,
  jsonb_build_object('kind','expense','id',expense,'category','venue','subcategory','Sala','description','Synthetic hall','supplier','','amount',900,'stage','committed','savedSupplierId',null));
 ws:=public.read_celebration_workspace(eid,actor);
 if ws->'guests'->0->>'ceremonyRsvp'<>'no' or ws->'guests'->0->>'menu'<>'child' or ws->'guests'->0->>'name'<>'Renamed guest' then raise exception 'LEGACY_COMMAND_ERASED_GUEST %',ws->'guests';end if;
 if ws->'expenses'->0->>'share'<>'family_b' or (ws->'expenses'->0->>'amount')::numeric<>900 then raise exception 'LEGACY_COMMAND_ERASED_SHARE %',ws->'expenses';end if;
 -- Unknown values and unknown keys are rejected.
 begin
  perform public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(ws->>'revision')::integer,
   jsonb_build_object('kind','guest','id',guest,'name','x','rsvp','yes','notes','','ceremonyRsvp','yes','menu','vegan'));
  raise exception 'INVALID_MENU_ACCEPTED';
 exception when invalid_parameter_value then null;end;
 begin
  perform public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(ws->>'revision')::integer,
   jsonb_build_object('kind','expense','id',expense,'category','venue','subcategory','Sala','description','x','supplier','','amount',1,'stage','committed','savedSupplierId',null,'share','bride'));
  raise exception 'INVALID_SHARE_ACCEPTED';
 exception when invalid_parameter_value then null;end;
 begin
  perform public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(ws->>'revision')::integer,
   jsonb_build_object('kind','budget','totalBudget',1,'currency','EUR','share','family_a'));
  raise exception 'OPTIONAL_KEY_LEAKED_TO_BUDGET';
 exception when invalid_parameter_value then null;end;
 begin
  update public.guests set ceremony_rsvp='maybe' where id=guest;
  raise exception 'CHECK_CONSTRAINT_MISSING';
 exception when check_violation then null;end;
 begin
  perform public.read_celebration_workspace(eid,stranger);
  raise exception 'FOREIGN_DETAILS_READ';
 exception when insufficient_privilege then null;end;
 -- Existing rows outside the planner keep a null ceremony reply.
 if exists(select 1 from public.guests where id<>guest and ceremony_rsvp is not null) then raise exception 'OTHER_ROWS_CHANGED';end if;
 raise notice 'PASS_CEREMONY_GUEST_DETAILS';
end $$;
rollback;
