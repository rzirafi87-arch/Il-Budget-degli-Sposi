-- Synthetic identities only. All fixture writes roll back, including trigger side effects.
begin;
insert into auth.users(id,email) values
 ('99150000-0000-4000-8000-000000000001','celebration-owner@example.invalid'),
 ('99150000-0000-4000-8000-000000000002','celebration-stranger@example.invalid');
do $$
declare actor uuid:='99150000-0000-4000-8000-000000000001';
 stranger uuid:='99150000-0000-4000-8000-000000000002';
 birthday uuid:='99150000-0000-4000-8000-000000000003';
 fifty uuid:='99150000-0000-4000-8000-000000000004';
 failed uuid:='99150000-0000-4000-8000-000000000005';
 p jsonb:='{"version":1,"eventType":"birthday","role":"celebrant","scenario":"home","celebrantName":"Synthetic","age":null,"eventDate":null,"startTime":"","venue":"","address":"","replyBy":null,"replyContact":"","theme":"","privateNotes":"PRIVATE_SYNTHETIC","programme":[],"completed":{}}';
 q jsonb; code text;
begin
 if public.create_celebration_preview(birthday,actor,'synthetic_birthday_001','IT','it',p)<>birthday then raise exception 'CREATE_BIRTHDAY_FAILED';end if;
 if public.create_celebration_preview(birthday,actor,'synthetic_retry_00001','IT','it',p)<>birthday then raise exception 'CREATE_REPLAY_FAILED';end if;
 if (select count(*) from public.events where id=birthday)<>1 then raise exception 'DUPLICATE_PARENT';end if;
 if (select revision from public.celebration_party_plans where event_id=birthday)<>1 then raise exception 'WRONG_INITIAL_REVISION';end if;
 if (select event_date from public.events where id=birthday) is not null then raise exception 'UNDECIDED_DATE_LOST';end if;
 if private.event_access_role_for_actor(birthday,actor)<>'owner' then raise exception 'OWNER_MEMBERSHIP_MISSING';end if;
 begin
  perform public.create_celebration_preview(birthday,stranger,'synthetic_foreign_001','IT','it',p);
  raise exception 'FOREIGN_REPLAY_ACCEPTED';
 exception when insufficient_privilege then null;end;
 begin
  perform public.create_celebration_preview(birthday,actor,'synthetic_changed_001','IT','it',p||'{"theme":"changed"}');
  raise exception 'CHANGED_REPLAY_ACCEPTED';
 exception when serialization_failure then if sqlerrm<>'CELEBRATION_CREATE_CONFLICT' then raise;end if;end;
 q:=p||'{"eventType":"fifty","age":50,"role":"organizer"}';
 if public.create_celebration_preview(fifty,actor,'synthetic_fiftieth_001','FR','fr',q)<>fifty then raise exception 'CREATE_FIFTY_FAILED';end if;
 if (select name from public.events where id=fifty)<>'Fête des 50 ans' then raise exception 'LOCALIZED_NAME_LOST';end if;
 if public.save_celebration_party_plan(birthday,actor,1,p||'{"eventDate":"2030-05-18"}')<>2 then raise exception 'UPDATE_FAILED';end if;
 if (select event_date from public.events where id=birthday)<>date '2030-05-18' then raise exception 'CANONICAL_DATE_LOST';end if;
 if (select revision from public.celebration_party_plans where event_id=fifty)<>1 then raise exception 'CROSSED_EVENT_WRITE';end if;
 begin
  perform public.create_celebration_preview(birthday,actor,'synthetic_old_req_001','IT','it',p);
  raise exception 'UPDATED_EVENT_RECREATED';
 exception when serialization_failure then null;end;
 -- Inject a plan failure after parent creation; the function must leave no orphan.
 execute 'alter table public.celebration_party_plans add constraint synthetic_reject_create check (plan->>''theme'' is distinct from ''rollback'')';
 begin
  perform public.create_celebration_preview(failed,actor,'synthetic_rollback_001','IT','it',p||'{"theme":"rollback"}');
  raise exception 'ROLLBACK_NOT_EXERCISED';
 exception when check_violation then null;end;
 if exists(select 1 from public.events where id=failed) or exists(select 1 from public.event_members where event_id=failed)
 or exists(select 1 from public.celebration_party_plans where event_id=failed) then raise exception 'ORPHAN_AFTER_FAILURE';end if;
 foreach code in array array['anon','authenticated'] loop
  if has_function_privilege(code,'public.create_celebration_preview(uuid,uuid,text,text,text,jsonb)','execute')
  or has_function_privilege(code,'public.save_celebration_party_plan(uuid,uuid,integer,jsonb)','execute')
  or has_table_privilege(code,'public.celebration_party_plans','select') then raise exception 'CLIENT_PRIVILEGE_LEAK';end if;
 end loop;
 if not has_function_privilege('service_role','public.create_celebration_preview(uuid,uuid,text,text,text,jsonb)','execute') then raise exception 'SERVER_RPC_UNAVAILABLE';end if;
 raise notice 'PASS_CELEBRATION_CREATION_FULL_SCHEMA';
end $$;
rollback;
