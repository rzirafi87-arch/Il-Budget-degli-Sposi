-- Synthetic fixture only; run on the disposable full-schema stack and roll back.
-- Gift list and collection on every party (20270101090000) and shares on a gift of the gift list (20270101091000).
begin;
insert into auth.users(id,email) values ('99270101-0000-4000-8000-000000000001','gifts-owner@example.invalid');
do $$
declare actor uuid:='99270101-0000-4000-8000-000000000001'; eid uuid:=gen_random_uuid(); other uuid:=gen_random_uuid(); gift uuid; p jsonb;
 base jsonb:='{"version":1,"eventType":"birthday","role":"celebrant","scenario":"home","celebrantName":"Synthetic","age":18,"eventDate":"2030-05-12","startTime":"20:00","venue":"","address":"","replyBy":null,"replyContact":"","theme":"","privateNotes":"","programme":[],"completed":{}}';
 gifts jsonb:='{"gifts":[{"id":"g1","item":"Bici","giver":"Zii","status":"promised"}],"groupGift":{"description":"Bici","target":300},"contributions":[{"id":"c1","name":"Cugini","amount":50,"paid":false}]}';
begin
 -- Every celebration accepts the gift list and the collection, with the same item rules as before.
 if not private.valid_celebration_party_plan(base||jsonb_build_object('details',gifts)) then raise exception 'BIRTHDAY_GIFTS_REJECTED';end if;
 if not private.valid_celebration_party_plan(base||'{"eventType":"graduation","scenario":"dinner","age":null}'::jsonb||jsonb_build_object('details',gifts)) then raise exception 'GRADUATION_GIFTS_REJECTED';end if;
 if not private.valid_celebration_party_plan(base||'{"eventType":"baby-shower","scenario":"hall","age":null}'::jsonb||jsonb_build_object('details','{"games":[],"gifts":[]}'::jsonb)) then raise exception 'BABY_SHOWER_REGRESSION';end if;
 if private.valid_celebration_party_plan(base||'{"details":{"gifts":[{"id":"g1","item":"","giver":"","status":"wanted"}]}}') then raise exception 'EMPTY_GIFT_ACCEPTED';end if;
 if private.valid_celebration_party_plan(base||'{"details":{"contributions":[{"id":"c1","name":"A","amount":0,"paid":false}]}}') then raise exception 'ZERO_SHARE_ACCEPTED';end if;
 if private.valid_celebration_party_plan(base||'{"details":{"sponsor":{"name":"x","role":"godmother"}}}') then raise exception 'FOREIGN_DETAILS_ACCEPTED';end if;
 if public.create_celebration_preview(eid,actor,'synthetic_gifts_0000001','IT','it',base)<>eid then raise exception 'CREATE_FAILED';end if;
 p:=base||jsonb_build_object('details',gifts);
 if public.save_celebration_party_plan(eid,actor,1,p)<>2 then raise exception 'GIFTS_SAVE_FAILED';end if;

 -- Shares on a gift of the gift list: same event only, no access for anon or signed-in clients.
 insert into public.events(id,owner_id,name,event_type) values (other,actor,'Other party','eighteenth');
 insert into public.gift_list_items(event_id,created_by,type,name,target_amount) values (eid,actor,'other','Bici',300) returning id into gift;
 insert into public.gift_list_contributions(event_id,gift_id,name,amount,created_by) values (eid,gift,'Zii',100,actor);
 begin
  insert into public.gift_list_contributions(event_id,gift_id,name,amount) values (other,gift,'Intruso',1);
  raise exception 'CROSS_EVENT_SHARE_ACCEPTED';
 exception when foreign_key_violation then null;end;
 begin
  insert into public.gift_list_contributions(event_id,gift_id,name,amount) values (eid,gift,'Zero',0);
  raise exception 'ZERO_SHARE_ROW_ACCEPTED';
 exception when check_violation then null;end;
 if has_table_privilege('anon','public.gift_list_contributions','select') or has_table_privilege('authenticated','public.gift_list_contributions','select') then raise exception 'CLIENT_ACCESS_GRANTED';end if;
 if not (select relrowsecurity from pg_class where oid='public.gift_list_contributions'::regclass) then raise exception 'RLS_OFF';end if;
 delete from public.gift_list_items where id=gift;
 if exists(select 1 from public.gift_list_contributions where gift_id=gift) then raise exception 'SHARES_LEFT_AFTER_GIFT_DELETE';end if;
 raise notice 'gift list and collection: all checks passed';
end $$;
rollback;
