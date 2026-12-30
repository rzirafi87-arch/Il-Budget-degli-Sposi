-- Organised events (20261227120000): six new types, their formats and the club-night booking link.
do $$
declare p jsonb:='{"version":1,"eventType":"concert","role":"organizer","scenario":"undecided","celebrantName":"Synthetic","age":null,"eventDate":null,"startTime":"","venue":"","address":"","replyBy":null,"replyContact":"","theme":"","privateNotes":"","programme":[],"completed":{}}';
 c text[];
begin
 foreach c slice 1 in array array[array['club-night','hall','weekend'],array['concert','day-out','vows'],array['fair','weekend','dinner'],
   array['historical-reenactment','dinner','hall'],array['municipal-event','ceremony','home'],array['food-festival','weekend','hall']] loop
  if not private.valid_celebration_party_plan(p||jsonb_build_object('eventType',c[1],'scenario',c[2])) then raise exception 'ORGANIZED_TYPE_REJECTED %',c[1];end if;
  if private.valid_celebration_party_plan(p||jsonb_build_object('eventType',c[1],'scenario',c[3])) then raise exception 'ORGANIZED_FORMAT_ACCEPTED % %',c[1],c[3];end if;
  if private.valid_celebration_party_plan(p||jsonb_build_object('eventType',c[1],'completed',jsonb_build_object(c[1]||'.task.01',true))) then raise exception 'EDITORIAL_TASK_ACCEPTED %',c[1];end if;
 end loop;
 if not private.valid_celebration_party_plan(p||'{"eventType":"club-night","details":{"booking":{"url":"https://example.com/prenota","note":"Tavoli"}}}') then raise exception 'BOOKING_REJECTED';end if;
 if not private.valid_celebration_party_plan(p||'{"eventType":"club-night","details":{"booking":{"url":"","note":""}}}') then raise exception 'EMPTY_BOOKING_REJECTED';end if;
 if private.valid_celebration_party_plan(p||'{"eventType":"club-night","details":{"booking":{"url":"javascript:alert(1)","note":""}}}') then raise exception 'SCRIPT_URL_ACCEPTED';end if;
 if private.valid_celebration_party_plan(p||'{"eventType":"club-night","details":{"booking":{"url":"https://example.com","note":"","price":10}}}') then raise exception 'BOOKING_PAYMENT_FIELD_ACCEPTED';end if;
 if private.valid_celebration_party_plan(p||'{"eventType":"concert","details":{"booking":{"url":"","note":""}}}') then raise exception 'BOOKING_ON_CONCERT_ACCEPTED';end if;
 -- Earlier types keep their rules.
 if not private.valid_celebration_party_plan(p||'{"eventType":"charity-gala","scenario":"hall"}') then raise exception 'GALA_REJECTED';end if;
 if private.valid_celebration_party_plan(p||'{"eventType":"anniversary","scenario":"hall"}') then raise exception 'ANNIVERSARY_FORMAT_ACCEPTED';end if;
 raise notice 'PASS_ORGANIZED_EVENT_TYPES';
end $$;
