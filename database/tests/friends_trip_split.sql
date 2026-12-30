-- Trip with friends and shared expenses (20261228220000), on every celebration since 20261229000000.
do $$
declare p jsonb:='{"version":1,"eventType":"friends-trip","role":"organizer","scenario":"undecided","celebrantName":"Synthetic","age":null,"eventDate":null,"startTime":"","venue":"","address":"","replyBy":null,"replyContact":"","theme":"","privateNotes":"","programme":[],"completed":{}}';
 good jsonb:='{"people":[{"id":"a1","name":"Anna"},{"id":"b2","name":"Bruno"},{"id":"c3","name":"Carla"}],
  "expenses":[{"id":"e1","description":"Casa","amount":300,"paidBy":"a1","among":[],"date":"2027-07-01"},{"id":"e2","description":"Cena","amount":45.5,"paidBy":"b2","among":["b2","c3"],"date":null}],
  "transfers":[{"id":"t1","from":"c3","to":"a1","amount":100,"date":"2027-07-03"}]}';
 c text[]; t text;
begin
 foreach c slice 1 in array array[array['day-out','hall'],array['weekend','vows'],array['family','dinner']] loop
  if not private.valid_celebration_party_plan(p||jsonb_build_object('scenario',c[1])) then raise exception 'TRIP_FORMAT_REJECTED %',c[1];end if;
  if private.valid_celebration_party_plan(p||jsonb_build_object('scenario',c[2])) then raise exception 'TRIP_FORMAT_ACCEPTED %',c[2];end if;
 end loop;
 if private.valid_celebration_party_plan(p||'{"completed":{"friends-trip.task.01":true}}') then raise exception 'TRIP_EDITORIAL_TASK_ACCEPTED';end if;
 if not private.valid_celebration_party_plan(p||'{"completed":{"prepare":true,"close":false}}') then raise exception 'TRIP_TASK_REJECTED';end if;
 foreach t in array array['friends-trip','bachelor-party','bachelorette-party','birthday','fifty','club-night','concert'] loop
  if not private.valid_celebration_party_plan(p||jsonb_build_object('eventType',t,'scenario','undecided','details',jsonb_build_object('split',good))||case when t='fifty' then '{"age":50}'::jsonb else '{}'::jsonb end) then raise exception 'SPLIT_REJECTED %',t;end if;
 end loop;
 if not private.valid_celebration_party_plan(p||'{"details":{"split":{"people":[],"expenses":[],"transfers":[]}}}') then raise exception 'EMPTY_SPLIT_REJECTED';end if;
 foreach t in array array['retirement','corporate','baby-shower','anniversary','food-festival'] loop
  if not private.valid_celebration_party_plan(p||jsonb_build_object('eventType',t,'details',jsonb_build_object('split',good))) then raise exception 'SPLIT_REJECTED_ON %',t;end if;
 end loop;
 if not private.valid_celebration_party_plan(p||jsonb_build_object('eventType','graduation','details',jsonb_build_object('split',good,'proclamation','{"date":null,"time":"","place":""}'::jsonb))) then raise exception 'SPLIT_WITH_PROCLAMATION_REJECTED';end if;
 if private.valid_celebration_party_plan(p||jsonb_build_object('eventType','wedding','details',jsonb_build_object('split',good))) then raise exception 'SPLIT_ACCEPTED_ON_WEDDING';end if;
 if private.valid_celebration_party_plan(p||jsonb_build_object('eventType','retirement','details',jsonb_build_object('split',good,'booking','{"url":"","note":""}'::jsonb))) then raise exception 'BOOKING_ACCEPTED_ON_RETIREMENT';end if;
 -- Every reference must point to a person of the group; no payment fields.
 foreach t in array array[
  '{"people":[{"id":"a1","name":"Anna"}],"expenses":[{"id":"e1","description":"Casa","amount":10,"paidBy":"zz","among":[],"date":null}],"transfers":[]}',
  '{"people":[{"id":"a1","name":"Anna"}],"expenses":[{"id":"e1","description":"Casa","amount":10,"paidBy":"a1","among":["zz"],"date":null}],"transfers":[]}',
  '{"people":[{"id":"a1","name":"Anna"}],"expenses":[{"id":"e1","description":"Casa","amount":10,"paidBy":"a1","among":["a1","a1"],"date":null}],"transfers":[]}',
  '{"people":[{"id":"a1","name":"Anna"}],"expenses":[{"id":"e1","description":"Casa","amount":0,"paidBy":"a1","among":[],"date":null}],"transfers":[]}',
  '{"people":[{"id":"a1","name":"Anna"}],"expenses":[{"id":"e1","description":" ","amount":10,"paidBy":"a1","among":[],"date":null}],"transfers":[]}',
  '{"people":[{"id":"a1","name":"Anna"}],"expenses":[{"id":"e1","description":"Casa","amount":10.001,"paidBy":"a1","among":[],"date":null}],"transfers":[]}',
  '{"people":[{"id":"a1","name":"Anna"}],"expenses":[{"id":"e1","description":"Casa","amount":10,"paidBy":"a1","among":[],"date":"2027-02-30"}],"transfers":[]}',
  '{"people":[{"id":"a1","name":"Anna"}],"expenses":[{"id":"e1","description":"Casa","amount":10,"paidBy":"a1","among":[],"date":null,"iban":"IT00"}],"transfers":[]}',
  '{"people":[{"id":"a1","name":"Anna"},{"id":"a1","name":"Altra"}],"expenses":[],"transfers":[]}',
  '{"people":[{"id":"a1","name":""}],"expenses":[],"transfers":[]}',
  '{"people":[{"id":"a1","name":"Anna"},{"id":"b2","name":"Bruno"}],"expenses":[],"transfers":[{"id":"t1","from":"a1","to":"a1","amount":5,"date":null}]}',
  '{"people":[{"id":"a1","name":"Anna"},{"id":"b2","name":"Bruno"}],"expenses":[],"transfers":[{"id":"t1","from":"a1","to":"zz","amount":5,"date":null}]}',
  '{"people":[{"id":"a1","name":"Anna"},{"id":"b2","name":"Bruno"}],"expenses":[],"transfers":[{"id":"t1","from":"a1","to":"b2","amount":-5,"date":null}]}',
  '{"people":[],"expenses":[]}'] loop
  if private.valid_celebration_party_plan(p||jsonb_build_object('details',jsonb_build_object('split',t::jsonb))) then raise exception 'BAD_SPLIT_ACCEPTED %',t;end if;
 end loop;
 -- Earlier rules survive the replacement.
 if not private.valid_celebration_party_plan(p||'{"eventType":"club-night","details":{"booking":{"url":"https://example.com/prenota","note":""}}}') then raise exception 'BOOKING_REJECTED';end if;
 if private.valid_celebration_party_plan(p||'{"eventType":"birthday","details":{"funds":[]}}') then raise exception 'BIRTHDAY_FUNDS_ACCEPTED';end if;
 if private.valid_celebration_party_plan(p||'{"eventType":"anniversary","scenario":"hall"}') then raise exception 'ANNIVERSARY_FORMAT_ACCEPTED';end if;
 raise notice 'PASS_FRIENDS_TRIP_SPLIT';
end $$;
