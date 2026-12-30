-- Registrations and entrance check-in (20261230140000). Synthetic fixture only; rolled back at the end.
begin;
insert into auth.users(id,email) values ('99301400-0000-4000-8000-000000000001','registrations-owner@example.invalid');
do $$
declare owner uuid:='99301400-0000-4000-8000-000000000001';
 fest uuid:=gen_random_uuid(); fair uuid:=gen_random_uuid(); bday uuid:=gen_random_uuid();
 tok text:=repeat('a',43); door text:=repeat('b',43); tok2 text:=repeat('c',43); door2 text:=repeat('d',43); tok3 text:=repeat('e',43); door3 text:=repeat('f',43);
 plan jsonb:='{"version":1,"eventType":"food-festival","role":"organizer","scenario":"undecided","celebrantName":"Sagra","age":null,"eventDate":"2030-08-14","startTime":"18:00","venue":"","address":"","replyBy":null,"replyContact":"","theme":"","privateNotes":"","programme":[],"completed":{},"details":{"days":[{"id":"d1","date":"2030-08-14","open":"18:00","close":"","note":""},{"id":"d2","date":"2030-08-15","open":"","close":"","note":""}]}}';
 r jsonb; r2 jsonb; c jsonb;
 base jsonb:=plan-'details';
begin
 -- Days and volunteers in the plan details.
 if not private.valid_celebration_party_plan(base||'{"eventType":"food-festival","scenario":"undecided","details":{"days":[{"id":"d1","date":"2030-08-14","open":"18:00","close":"23:30","note":""},{"id":"d2","date":"2030-08-15","open":"","close":"","note":"Fuochi"}],"volunteers":[{"id":"v","name":"Ada","contact":"333","task":"kitchen","days":["d2"],"confirmed":true}]}}') then raise exception 'DAYS_VOLUNTEERS_REJECTED';end if;
 if not private.valid_celebration_party_plan(base||'{"eventType":"fair","scenario":"undecided","details":{"volunteers":[{"id":"v","name":"Ada","contact":"","task":"entrance","days":[],"confirmed":false}]}}') then raise exception 'VOLUNTEER_WITHOUT_DAYS_REJECTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"birthday","scenario":"undecided","details":{"days":[]}}') then raise exception 'BIRTHDAY_DAYS_ACCEPTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"fair","scenario":"undecided","details":{"days":[{"id":"d1","date":"2030-08-14","open":"","close":"","note":""},{"id":"d2","date":"2030-08-14","open":"","close":"","note":""}]}}') then raise exception 'REPEATED_DATE_ACCEPTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"fair","scenario":"undecided","details":{"days":[{"id":"d1","date":"2030-08-14","open":"25:00","close":"","note":""}]}}') then raise exception 'BAD_TIME_ACCEPTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"fair","scenario":"undecided","details":{"days":[{"id":"d1","date":"2030-08-14","open":"","close":"","note":""}],"volunteers":[{"id":"v","name":"Ada","contact":"","task":"entrance","days":["d9"],"confirmed":false}]}}') then raise exception 'UNKNOWN_SHIFT_ACCEPTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"fair","scenario":"undecided","details":{"days":[{"id":"d1","date":"2030-08-14","open":"","close":"","note":""}],"volunteers":[{"id":"v","name":"Ada","contact":"","task":"entrance","days":["d1","d1"],"confirmed":false}]}}') then raise exception 'REPEATED_SHIFT_ACCEPTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"fair","scenario":"undecided","details":{"volunteers":[{"id":"v","name":"Ada","contact":"","task":"boss","days":[],"confirmed":false}]}}') then raise exception 'UNKNOWN_TASK_ACCEPTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"fair","scenario":"undecided","details":{"volunteers":[{"id":"v","name":"Ada","contact":"","task":"bar","days":[],"confirmed":"yes"}]}}') then raise exception 'CONFIRMED_FLAG_ACCEPTED';end if;
 if public.create_celebration_preview(fest,owner,'synthetic_registr_000001','IT','it',plan-'details')<>fest then raise exception 'CREATE_FAILED';end if;
 if public.save_celebration_party_plan(fest,owner,1,plan)<>2 then raise exception 'PLAN_SAVE_FAILED';end if;
 insert into public.events(id,owner_id,name,event_type) values (fair,owner,'Synthetic fair','fair'),(bday,owner,'Synthetic birthday','birthday');
 insert into public.event_registration_links(event_id,token,door_token) values (fest,tok,door),(fair,tok2,door2),(bday,tok3,door3);

 -- Clients never reach the tables or the functions directly.
 if has_function_privilege('anon','public.submit_event_registration(text,jsonb)','EXECUTE')
  or has_function_privilege('authenticated','public.set_event_registration_checkin(text,uuid,text,boolean)','EXECUTE')
  or has_table_privilege('anon','public.event_registrations','SELECT')
  or has_table_privilege('authenticated','public.event_registration_links','SELECT') then raise exception 'REGISTRATION_PRIVILEGES_OPEN';end if;

 -- A sign-up for one day gets a readable six-character code.
 r:=public.submit_event_registration(tok,'{"name":" Pro Loco ","kind":"group","people":12,"days":["d2"],"contact":"333","note":"Stand 4"}');
 if (r->>'code')!~'^[A-HJ-NP-Z2-9]{6}$' then raise exception 'REGISTRATION_CODE_WRONG';end if;
 if (select name||'/'||people||'/'||array_to_string(day_ids,',') from public.event_registrations where id=(r->>'id')::uuid)<>'Pro Loco/12/d2' then raise exception 'REGISTRATION_ROW_WRONG';end if;
 -- Unknown days, bad kinds and extra keys are refused.
 begin perform public.submit_event_registration(tok,'{"name":"X","kind":"group","people":1,"days":["d9"],"contact":"","note":""}'); raise exception 'UNKNOWN_DAY_ACCEPTED'; exception when sqlstate '22023' then null; end;
 begin perform public.submit_event_registration(tok,'{"name":"X","kind":"vip","people":1,"days":[],"contact":"","note":""}'); raise exception 'BAD_KIND_ACCEPTED'; exception when sqlstate '22023' then null; end;
 begin perform public.submit_event_registration(tok,'{"name":"X","kind":"group","people":51,"days":[],"contact":"","note":""}'); raise exception 'TOO_MANY_PEOPLE_ACCEPTED'; exception when sqlstate '22023' then null; end;
 begin perform public.submit_event_registration(tok,'{"name":"X","kind":"group","people":1.5,"days":[],"contact":"","note":""}'); raise exception 'FRACTION_ACCEPTED'; exception when sqlstate '22023' then null; end;
 begin perform public.submit_event_registration(tok,'{"name":"X","kind":"group","people":1,"days":["d1","d1"],"contact":"","note":""}'); raise exception 'REPEATED_DAY_ACCEPTED'; exception when sqlstate '22023' then null; end;
 begin perform public.submit_event_registration(tok,'{"name":"X","kind":"group","people":1,"days":[],"contact":"","note":"","paid":true}'); raise exception 'EXTRA_KEY_ACCEPTED'; exception when sqlstate '22023' then null; end;
 -- The door token is not a sign-up token, and a birthday takes no registrations.
 begin perform public.submit_event_registration(door,'{"name":"X","kind":"group","people":1,"days":[],"contact":"","note":""}'); raise exception 'DOOR_TOKEN_SIGNS_UP'; exception when sqlstate '22023' then null; end;
 begin perform public.submit_event_registration(tok3,'{"name":"X","kind":"group","people":1,"days":[],"contact":"","note":""}'); raise exception 'BIRTHDAY_REGISTRATION_ACCEPTED'; exception when sqlstate '22023' then null; end;
 -- A fair without days takes registrations without days, checked in on "event".
 r2:=public.submit_event_registration(tok2,'{"name":"Espositore","kind":"exhibitor","people":2,"days":[],"contact":"","note":""}');
 c:=public.set_event_registration_checkin(door2,(r2->>'id')::uuid,'event',true);
 if c->'checkedIn'<>'["event"]'::jsonb then raise exception 'SINGLE_DAY_CHECKIN_WRONG';end if;
 begin perform public.set_event_registration_checkin(door2,(r2->>'id')::uuid,'d1',true); raise exception 'DAY_ON_SINGLE_DAY_ACCEPTED'; exception when sqlstate '22023' then null; end;

 -- Check-in per day, idempotent, and undo.
 c:=public.set_event_registration_checkin(door,(r->>'id')::uuid,'d2',true);
 c:=public.set_event_registration_checkin(door,(r->>'id')::uuid,'d2',true);
 if c->'checkedIn'<>'["d2"]'::jsonb then raise exception 'CHECKIN_NOT_IDEMPOTENT';end if;
 c:=public.set_event_registration_checkin(door,(r->>'id')::uuid,'d1',true);
 c:=public.set_event_registration_checkin(door,(r->>'id')::uuid,'d2',false);
 if c->'checkedIn'<>'["d1"]'::jsonb then raise exception 'CHECKIN_UNDO_WRONG';end if;
 -- The sign-up token cannot check in; another event's door cannot touch this registration.
 begin perform public.set_event_registration_checkin(tok,(r->>'id')::uuid,'d1',true); raise exception 'SIGNUP_TOKEN_CHECKS_IN'; exception when sqlstate '22023' then null; end;
 begin perform public.set_event_registration_checkin(door2,(r->>'id')::uuid,'event',true); raise exception 'FOREIGN_DOOR_ACCEPTED'; exception when sqlstate '22023' then null; end;
 begin perform public.set_event_registration_checkin(door,(r->>'id')::uuid,'d9',true); raise exception 'UNKNOWN_CHECKIN_DAY_ACCEPTED'; exception when sqlstate '22023' then null; end;

 -- Closed link: no sign-up, no check-in.
 update public.event_registration_links set enabled=false where event_id=fest;
 begin perform public.submit_event_registration(tok,'{"name":"X","kind":"group","people":1,"days":[],"contact":"","note":""}'); raise exception 'CLOSED_SIGNUP_ACCEPTED'; exception when sqlstate '22023' then null; end;
 begin perform public.set_event_registration_checkin(door,(r->>'id')::uuid,'d1',false); raise exception 'CLOSED_CHECKIN_ACCEPTED'; exception when sqlstate '22023' then null; end;
 update public.event_registration_links set enabled=true, max_registrations=1 where event_id=fest;
 begin perform public.submit_event_registration(tok,'{"name":"X","kind":"group","people":1,"days":[],"contact":"","note":""}'); raise exception 'LIMIT_IGNORED'; exception when sqlstate '22023' then if sqlerrm<>'REGISTRATION_LIMIT_REACHED' then raise; end if; end;

 -- Deleting the event removes its link and registrations.
 delete from public.events where id=fair;
 if exists(select 1 from public.event_registrations where event_id=fair) or exists(select 1 from public.event_registration_links where event_id=fair) then raise exception 'REGISTRATIONS_OUTLIVE_EVENT';end if;
 raise notice 'PASS_EVENT_REGISTRATIONS';
end $$;
rollback;
