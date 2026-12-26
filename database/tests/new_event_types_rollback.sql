-- Run after re-applying 20261226150000: the nine new event types must be refused again.
do $$
declare p jsonb:='{"version":1,"eventType":"retirement","role":"celebrant","scenario":"dinner","celebrantName":"","age":null,"eventDate":null,"startTime":"","venue":"","address":"","replyBy":null,"replyContact":"","theme":"","privateNotes":"","programme":[],"completed":{}}';
 t text;
begin
 foreach t in array array['gender-reveal','baby-shower','retirement','engagement-party','proposal','corporate','bar-mitzvah','quinceanera','charity-gala'] loop
  if private.valid_celebration_party_plan(p||jsonb_build_object('eventType',t,'scenario','undecided')) then raise exception 'NEW_TYPE_STILL_ACCEPTED %',t;end if;
 end loop;
 if not private.valid_celebration_party_plan(p||'{"eventType":"anniversary","scenario":"vows"}') then raise exception 'ANNIVERSARY_REJECTED_AFTER_ROLLBACK';end if;
 raise notice 'PASS_NEW_EVENT_TYPES_ROLLBACK';
end $$;
