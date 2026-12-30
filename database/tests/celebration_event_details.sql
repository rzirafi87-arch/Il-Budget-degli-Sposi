-- Synthetic fixture only; run on the disposable full-schema stack and roll back.
-- Event-specific details (20261227090000_celebration_event_details.sql).
begin;
insert into auth.users(id,email) values ('99270900-0000-4000-8000-000000000001','details-owner@example.invalid');
do $$
declare actor uuid:='99270900-0000-4000-8000-000000000001'; eid uuid:=gen_random_uuid(); p jsonb;
 base jsonb:='{"version":1,"eventType":"communion","role":"organizer","scenario":"home","celebrantName":"Synthetic","age":null,"eventDate":"2030-05-12","startTime":"10:00","venue":"","address":"","replyBy":null,"replyContact":"","theme":"","privateNotes":"","programme":[],"completed":{}}';
begin
 if public.create_celebration_preview(eid,actor,'synthetic_details_000001','IT','it',base)<>eid then raise exception 'CREATE_FAILED';end if;
 p:=base||'{"details":{"advancedBy":"family_a","reimbursements":[{"id":"r1","from":"family_b","amount":120.5,"date":"2030-05-20","note":""}]}}';
 if public.save_celebration_party_plan(eid,actor,1,p)<>2 then raise exception 'DETAILS_SAVE_FAILED';end if;
 if (select plan->'details'->'reimbursements'->0->>'amount' from public.celebration_party_plans where event_id=eid)<>'120.5' then raise exception 'DETAILS_LOST';end if;
 -- Plans without details keep validating; details of another event type are rejected.
 if public.save_celebration_party_plan(eid,actor,2,base)<>3 then raise exception 'PLAN_WITHOUT_DETAILS_REJECTED';end if;
 begin
  perform public.save_celebration_party_plan(eid,actor,3,base||'{"details":{"sponsor":{"name":"x","role":"godmother"}}}');
  raise exception 'FOREIGN_DETAILS_ACCEPTED';
 exception when invalid_parameter_value then null;end;
 if private.valid_celebration_party_plan(base||'{"details":{"reimbursements":[{"id":"r1","from":"family_b","amount":0,"date":"2030-05-20","note":""}]}}') then raise exception 'ZERO_AMOUNT_ACCEPTED';end if;
 if private.valid_celebration_party_plan(base||'{"details":{"advancedBy":"family_a"},"extra":1}') then raise exception 'EXTRA_KEY_ACCEPTED';end if;
 if not private.valid_celebration_party_plan(base||'{"eventType":"graduation","scenario":"toast","details":{"proclamation":{"date":"2030-05-03","time":"11:00","place":"Aula"}}}') then raise exception 'GRADUATION_REJECTED';end if;
 if not private.valid_celebration_party_plan(base||'{"eventType":"confirmation","scenario":"lunch","details":{"sponsor":{"name":"Zia","role":"godmother"}}}') then raise exception 'CONFIRMATION_REJECTED';end if;
 if not private.valid_celebration_party_plan(base||'{"eventType":"corporate","scenario":"hall","details":{"team":[{"id":"a","name":"Ada","role":"approver"}],"approval":{"status":"approved","by":"Ada","date":"2030-01-01","note":""}}}') then raise exception 'CORPORATE_REJECTED';end if;
 if not private.valid_celebration_party_plan(base||'{"eventType":"charity-gala","scenario":"hall","details":{"funds":[{"id":"f","kind":"pledge","source":"Banca","amount":1000,"date":null,"note":""}]}}') then raise exception 'GALA_REJECTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"birthday","details":{"funds":[]}}') then raise exception 'BIRTHDAY_DETAILS_ACCEPTED';end if;
 if not private.valid_celebration_party_plan(base||'{"eventType":"baby-shower","scenario":"hall","details":{"games":[{"id":"g","name":"Quiz","note":""}],"gifts":[{"id":"x","item":"Culla","giver":"","status":"promised"}]}}') then raise exception 'BABY_SHOWER_REJECTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"baby-shower","scenario":"hall","details":{"gifts":[{"id":"x","item":"Culla","giver":"","status":"lost"}]}}') then raise exception 'GIFT_STATUS_ACCEPTED';end if;
 if not private.valid_celebration_party_plan(base||'{"eventType":"retirement","scenario":"dinner","details":{"groupGift":{"description":"Bici","target":300},"contributions":[{"id":"c","name":"Ufficio","amount":20,"paid":true}]}}') then raise exception 'RETIREMENT_REJECTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"retirement","scenario":"dinner","details":{"contributions":[{"id":"c","name":"Ufficio","amount":20,"paid":"yes"}]}}') then raise exception 'PAID_FLAG_ACCEPTED';end if;
 -- Income of organised events (20261229090000_organized_events_income.sql).
 if not private.valid_celebration_party_plan(base||'{"eventType":"food-festival","scenario":"undecided","details":{"income":[{"id":"i","kind":"bar","source":"Cassa","amount":1500,"received":false,"date":null,"note":""}]}}') then raise exception 'INCOME_REJECTED';end if;
 if not private.valid_celebration_party_plan(base||'{"eventType":"club-night","scenario":"undecided","details":{"booking":{"url":"","note":""},"income":[{"id":"i","kind":"tickets","source":"Prevendite","amount":20,"received":true,"date":"2030-12-31","note":""}]}}') then raise exception 'CLUB_INCOME_REJECTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"birthday","scenario":"undecided","details":{"income":[]}}') then raise exception 'BIRTHDAY_INCOME_ACCEPTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"fair","scenario":"undecided","details":{"income":[{"id":"i","kind":"loan","source":"A","amount":1,"received":false,"date":null,"note":""}]}}') then raise exception 'INCOME_KIND_ACCEPTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"fair","scenario":"undecided","details":{"income":[{"id":"i","kind":"stands","source":"A","amount":1,"received":"yes","date":null,"note":""}]}}') then raise exception 'INCOME_FLAG_ACCEPTED';end if;
 -- Days and volunteers of organised events (20261230140000_organized_events_days_volunteers_registrations.sql).
 if not private.valid_celebration_party_plan(base||'{"eventType":"food-festival","scenario":"undecided","details":{"days":[{"id":"d1","date":"2030-08-14","open":"18:00","close":"23:30","note":""},{"id":"d2","date":"2030-08-15","open":"","close":"","note":"Fuochi"}],"volunteers":[{"id":"v","name":"Ada","contact":"333","task":"kitchen","days":["d2"],"confirmed":true}]}}') then raise exception 'DAYS_VOLUNTEERS_REJECTED';end if;
 if not private.valid_celebration_party_plan(base||'{"eventType":"fair","scenario":"undecided","details":{"volunteers":[{"id":"v","name":"Ada","contact":"","task":"entrance","days":[],"confirmed":false}]}}') then raise exception 'VOLUNTEER_WITHOUT_DAYS_REJECTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"birthday","scenario":"undecided","details":{"days":[]}}') then raise exception 'BIRTHDAY_DAYS_ACCEPTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"fair","scenario":"undecided","details":{"days":[{"id":"d1","date":"2030-08-14","open":"","close":"","note":""},{"id":"d2","date":"2030-08-14","open":"","close":"","note":""}]}}') then raise exception 'REPEATED_DATE_ACCEPTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"fair","scenario":"undecided","details":{"days":[{"id":"d1","date":"2030-08-14","open":"25:00","close":"","note":""}]}}') then raise exception 'BAD_TIME_ACCEPTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"fair","scenario":"undecided","details":{"days":[{"id":"d1","date":"2030-08-14","open":"","close":"","note":""}],"volunteers":[{"id":"v","name":"Ada","contact":"","task":"entrance","days":["d9"],"confirmed":false}]}}') then raise exception 'UNKNOWN_SHIFT_ACCEPTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"fair","scenario":"undecided","details":{"days":[{"id":"d1","date":"2030-08-14","open":"","close":"","note":""}],"volunteers":[{"id":"v","name":"Ada","contact":"","task":"entrance","days":["d1","d1"],"confirmed":false}]}}') then raise exception 'REPEATED_SHIFT_ACCEPTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"fair","scenario":"undecided","details":{"volunteers":[{"id":"v","name":"Ada","contact":"","task":"boss","days":[],"confirmed":false}]}}') then raise exception 'UNKNOWN_TASK_ACCEPTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"fair","scenario":"undecided","details":{"volunteers":[{"id":"v","name":"Ada","contact":"","task":"bar","days":[],"confirmed":"yes"}]}}') then raise exception 'CONFIRMED_FLAG_ACCEPTED';end if;
 raise notice 'PASS_CELEBRATION_EVENT_DETAILS';
end $$;
rollback;
