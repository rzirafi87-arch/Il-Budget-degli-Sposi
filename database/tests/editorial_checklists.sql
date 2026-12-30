-- Synthetic fixture only; run on the disposable full-schema stack and roll back.
-- Editorial checklist ids (20261226220000_editorial_celebration_checklists.sql).
begin;
insert into auth.users(id,email) values ('99262200-0000-4000-8000-000000000001','editorial-owner@example.invalid');
do $$
declare actor uuid:='99262200-0000-4000-8000-000000000001'; eid uuid:=gen_random_uuid(); t text;
 base jsonb:='{"version":1,"eventType":"communion","role":"organizer","scenario":"home","celebrantName":"Synthetic","age":null,"eventDate":"2030-05-12","startTime":"10:00","venue":"","address":"","replyBy":null,"replyContact":"","theme":"","privateNotes":"","programme":[{"id":"ed-home-1","title":"Ritrovo","at":"2030-05-12T10:00"}],"completed":{}}';
begin
 if public.create_celebration_preview(eid,actor,'synthetic_editorial_000001','IT','it',base)<>eid then raise exception 'CREATE_FAILED';end if;
 -- Old standard keys and the event's own editorial ids are accepted together.
 if public.save_celebration_party_plan(eid,actor,1,base||'{"completed":{"prepare":true,"communion.task.01":true,"communion.task.guests":false}}')<>2 then raise exception 'EDITORIAL_SAVE_FAILED';end if;
 if (select plan->'completed'->>'communion.task.01' from public.celebration_party_plans where event_id=eid)<>'true' then raise exception 'EDITORIAL_TICK_LOST';end if;
 -- Ids of another event, unknown ids and non-boolean values are rejected.
 foreach t in array array['{"graduation.task.01":true}','{"communion.task.05":true}','{"communion.task.01":"yes"}','{"communion.task.01 ":true}','{"birthday.task.01":true}'] loop
  if private.valid_celebration_party_plan(base||jsonb_build_object('completed',t::jsonb)) then raise exception 'BAD_COMPLETED_ACCEPTED %',t;end if;
 end loop;
 if private.valid_celebration_party_plan(base||jsonb_build_object('completed',(select jsonb_object_agg('k'||i,true) from generate_series(1,81) i))) then raise exception 'TOO_MANY_KEYS_ACCEPTED';end if;
 -- Pre-wedding ids keep the six standard names; birthday keeps only the standard keys.
 if not private.valid_celebration_party_plan(base||'{"eventType":"bachelor-party","scenario":"weekend","completed":{"bachelor-party.task.prepare":true}}') then raise exception 'PREWEDDING_REJECTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"bachelor-party","scenario":"weekend","completed":{"bachelor-party.task.01":true}}') then raise exception 'PREWEDDING_NUMBERED_ACCEPTED';end if;
 if not private.valid_celebration_party_plan(base||'{"eventType":"birthday","completed":{"prepare":true,"close":false}}') then raise exception 'BIRTHDAY_REJECTED';end if;
 if private.valid_celebration_party_plan(base||'{"eventType":"birthday","completed":{"birthday.task.01":true}}') then raise exception 'BIRTHDAY_EDITORIAL_ACCEPTED';end if;
 foreach t in array array['graduation','confirmation','anniversary','gender-reveal','baby-shower','retirement','engagement-party','proposal','corporate','bar-mitzvah','quinceanera','charity-gala'] loop
  if not private.valid_celebration_party_plan(base||jsonb_build_object('eventType',t,'scenario','undecided','completed',jsonb_build_object(t||'.task.04',true,t||'.task.close',true))) then raise exception 'EDITORIAL_REJECTED %',t;end if;
 end loop;
 raise notice 'PASS_EDITORIAL_CHECKLISTS';
end $$;
rollback;
