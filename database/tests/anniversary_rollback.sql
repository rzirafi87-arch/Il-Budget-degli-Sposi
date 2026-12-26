-- Run after re-applying 20261223190000 and 20261224090000: the anniversary must be refused again.
do $$
declare p jsonb:='{"version":1,"eventType":"anniversary","role":"celebrant","scenario":"dinner","celebrantName":"","age":null,"eventDate":null,"startTime":"","venue":"","address":"","replyBy":null,"replyContact":"","theme":"","privateNotes":"","programme":[],"completed":{}}';
begin
 if private.valid_celebration_party_plan(p) then raise exception 'ANNIVERSARY_STILL_ACCEPTED';end if;
 if not private.valid_celebration_party_plan(p||'{"eventType":"birthday","scenario":"home"}') then raise exception 'BIRTHDAY_REJECTED_AFTER_ROLLBACK';end if;
 raise notice 'PASS_ANNIVERSARY_ROLLBACK';
end $$;
