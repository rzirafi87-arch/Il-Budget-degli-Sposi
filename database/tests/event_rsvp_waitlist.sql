-- Waiting list on the event page (20270101094217). Synthetic fixture only; rolled back at the end.
begin;
insert into auth.users(id,email) values ('99270101-0000-4000-8000-000000000001','waitlist-owner@example.invalid');
do $$
declare owner uuid:='99270101-0000-4000-8000-000000000001';
 ev uuid:=gen_random_uuid(); tok text:=repeat('w',43); h text:=repeat('3',64);
 a jsonb; b jsonb; c jsonb; d jsonb; x jsonb;
begin
 insert into public.events(id,owner_id,name,event_type) values (ev,owner,'Synthetic waitlist party','birthday');
 insert into public.event_rsvp_links(event_id,token,capacity) values (ev,tok,4);

 if has_function_privilege('anon','public.admit_event_rsvp_waitlist(uuid,uuid)','EXECUTE')
  or has_function_privilege('authenticated','public.admit_event_rsvp_waitlist(uuid,uuid)','EXECUTE')
  or has_function_privilege('anon','public.event_rsvp_waitlist_position(uuid,uuid)','EXECUTE')
  or has_function_privilege('authenticated','public.event_rsvp_waitlist_position(uuid,uuid)','EXECUTE') then raise exception 'WAITLIST_PRIVILEGES_OPEN';end if;
 begin insert into public.event_rsvp_links(event_id,token,capacity) values (gen_random_uuid(),repeat('z',43),0);
  raise exception 'WAITLIST_ZERO_CAPACITY_ACCEPTED'; exception when check_violation or foreign_key_violation then null; end;

 -- 4 seats: 3 fit, the next 2 wait, and 1 more waits even though it would fit (no queue jumping).
 a:=public.submit_event_rsvp(tok,null,h,'{"name":"Ada","attending":true,"adults":2,"children":1,"dietary":"","message":""}');
 b:=public.submit_event_rsvp(tok,null,h,'{"name":"Bea","attending":true,"adults":2,"children":0,"dietary":"","message":""}');
 c:=public.submit_event_rsvp(tok,null,h,'{"name":"Ciro","attending":true,"adults":1,"children":0,"dietary":"","message":""}');
 if (a->>'waitlisted')::boolean or not (b->>'waitlisted')::boolean or (b->>'position')::int<>1
  or not (c->>'waitlisted')::boolean or (c->>'position')::int<>2 then raise exception 'WAITLIST_ORDER_WRONG % % %',a,b,c;end if;
 -- Waiting guests are in the list but not confirmed.
 if (select count(*) from public.guests where event_id=ev and attending)<>3
  or (select count(*) from public.guests where event_id=ev and not rsvp_received and notes='Lista d''attesa')<>3 then raise exception 'WAITLIST_GUEST_ROWS_WRONG';end if;

 -- Ada declines; Bea is let in by the organiser; her rows become confirmed.
 x:=public.submit_event_rsvp(tok,(a->>'responseId')::uuid,h,'{"name":"Ada","attending":false,"adults":0,"children":0,"dietary":"","message":""}');
 x:=public.admit_event_rsvp_waitlist(ev,(b->>'responseId')::uuid);
 if (select count(*) from public.guests where event_id=ev and attending and rsvp_received and notes='' and name like 'Bea%')<>2 then raise exception 'WAITLIST_ADMIT_GUESTS_WRONG';end if;
 begin perform public.admit_event_rsvp_waitlist(ev,(b->>'responseId')::uuid); raise exception 'WAITLIST_DOUBLE_ADMIT'; exception when sqlstate '22023' then null; end;
 if public.event_rsvp_waitlist_position(ev,(c->>'responseId')::uuid)<>1 then raise exception 'WAITLIST_POSITION_NOT_MOVED';end if;

 -- Ciro, now first in line, fits when he updates his reply; a newcomer who does not fit waits.
 c:=public.submit_event_rsvp(tok,(c->>'responseId')::uuid,h,'{"name":"Ciro","attending":true,"adults":1,"children":0,"dietary":"","message":"Eccomi"}');
 if (c->>'waitlisted')::boolean then raise exception 'WAITLIST_FIRST_IN_LINE_NOT_ADMITTED';end if;
 d:=public.submit_event_rsvp(tok,null,h,'{"name":"Dino","attending":true,"adults":2,"children":0,"dietary":"","message":""}');
 if not (d->>'waitlisted')::boolean or (d->>'position')::int<>1 then raise exception 'WAITLIST_NEWCOMER_WRONG %',d;end if;
 -- A waiting guest who declines leaves the line.
 d:=public.submit_event_rsvp(tok,(d->>'responseId')::uuid,h,'{"name":"Dino","attending":false,"adults":0,"children":0,"dietary":"","message":""}');
 if (d->>'waitlisted')::boolean or exists (select 1 from public.event_rsvp_responses where event_id=ev and waitlisted) then raise exception 'WAITLIST_DECLINE_STAYS';end if;

 -- Without seats everyone is confirmed as before.
 update public.event_rsvp_links set capacity=null where event_id=ev;
 x:=public.submit_event_rsvp(tok,null,h,'{"name":"Eva","attending":true,"adults":20,"children":0,"dietary":"","message":""}');
 if (x->>'waitlisted')::boolean then raise exception 'WAITLIST_WITHOUT_CAPACITY';end if;
 raise notice 'PASS_EVENT_RSVP_WAITLIST';
end $$;
rollback;
