-- Synthetic data for the rollback drill on the disposable stack only (committed on purpose):
-- an existing-style event with a guest and an expense written through the new planner.
insert into auth.users(id,email) values ('99250000-0000-4000-8000-000000000001','rollback-drill@example.invalid');
do $$
declare actor uuid:='99250000-0000-4000-8000-000000000001'; eid uuid:=gen_random_uuid(); r jsonb;
 p jsonb:='{"version":1,"eventType":"communion","role":"organizer","scenario":"restaurant","celebrantName":"Drill","age":null,"eventDate":"2030-05-18","startTime":"11:00","venue":"","address":"","replyBy":null,"replyContact":"","theme":"","privateNotes":"","programme":[],"completed":{}}';
begin
 perform public.create_celebration_preview(eid,actor,'drill_'||replace(eid::text,'-',''),'IT','it',p);
 r:=public.read_celebration_workspace(eid,actor);
 r:=public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(r->>'revision')::integer,
  jsonb_build_object('kind','guest','id',gen_random_uuid(),'name','Drill guest','rsvp','yes','notes','','ceremonyRsvp','yes','menu','adult'));
 r:=public.mutate_celebration_workspace(eid,actor,gen_random_uuid(),(r->>'revision')::integer,
  jsonb_build_object('kind','expense','id',gen_random_uuid(),'category','venue','subcategory','Sala','description','Drill hall','supplier','','amount',500,'stage','committed','savedSupplierId',null,'share','common'));
end $$;
