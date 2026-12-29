-- Event page with online RSVP (20261229030000). Synthetic fixture only; rolled back at the end.
begin;
insert into auth.users(id,email) values ('99263000-0000-4000-8000-000000000001','rsvp-owner@example.invalid');
do $$
declare owner uuid:='99263000-0000-4000-8000-000000000001';
 bday uuid:=gen_random_uuid(); comm uuid:=gen_random_uuid(); prop uuid:=gen_random_uuid();
 tok text:=repeat('a',43); tok2 text:=repeat('b',43); tok3 text:=repeat('c',43);
 h text:=repeat('1',64); h2 text:=repeat('2',64);
 known uuid:=gen_random_uuid(); r jsonb; r2 jsonb; n integer; bad text;
begin
 insert into public.events(id,owner_id,name,event_type) values (bday,owner,'Synthetic birthday','birthday'),(comm,owner,'Synthetic communion','communion'),(prop,owner,'Synthetic proposal','proposal');
 insert into public.event_rsvp_links(event_id,token) values (bday,tok),(comm,tok2),(prop,tok3);
 insert into public.guests(id,event_id,name,guest_type) values (known,bday,'Anna Rossi','common');

 -- Clients never reach the tables or the function directly.
 if has_function_privilege('anon','public.submit_event_rsvp(text,uuid,text,jsonb)','EXECUTE')
  or has_function_privilege('authenticated','public.submit_event_rsvp(text,uuid,text,jsonb)','EXECUTE')
  or has_table_privilege('anon','public.event_rsvp_responses','SELECT')
  or has_table_privilege('authenticated','public.event_rsvp_links','SELECT') then raise exception 'RSVP_PRIVILEGES_OPEN';end if;

 -- A reply from a guest already on the list reuses that row; companions get their own rows.
 r:=public.submit_event_rsvp(tok,null,h,'{"name":" anna rossi ","attending":true,"adults":2,"children":1,"dietary":"Celiachia","message":"Ci saremo!"}');
 if (select count(*) from public.guests where event_id=bday)<>3 then raise exception 'RSVP_GUEST_ROWS_WRONG';end if;
 if not (select rsvp_received and attending from public.guests where id=known) then raise exception 'RSVP_KNOWN_GUEST_NOT_UPDATED';end if;
 if (select allergies_intolerances from public.guests where id=known)<>'Celiachia' then raise exception 'RSVP_DIETARY_LOST';end if;
 if (select guest_ids[1] from public.event_rsvp_responses where id=(r->>'responseId')::uuid)<>known then raise exception 'RSVP_MAIN_GUEST_WRONG';end if;

 -- The same device changes its reply: companions are replaced, nothing is duplicated.
 r2:=public.submit_event_rsvp(tok,(r->>'responseId')::uuid,h,'{"name":"Anna Rossi","attending":false,"adults":0,"children":0,"dietary":"","message":"Purtroppo no"}');
 if (select count(*) from public.guests where event_id=bday)<>1 or (select attending from public.guests where id=known) then raise exception 'RSVP_EDIT_WRONG';end if;
 if (select count(*) from public.event_rsvp_responses where event_id=bday)<>1 then raise exception 'RSVP_EDIT_DUPLICATED';end if;
 if (select allergies_intolerances from public.guests where id=known)<>'' then raise exception 'RSVP_DECLINE_KEEPS_DIETARY';end if;
 -- Another device cannot change it.
 begin perform public.submit_event_rsvp(tok,(r->>'responseId')::uuid,h2,'{"name":"X","attending":false,"adults":0,"children":0,"dietary":"","message":""}');
  raise exception 'RSVP_FOREIGN_EDIT_ACCEPTED'; exception when sqlstate '42501' then null; end;

 -- A new name becomes a new guest.
 r:=public.submit_event_rsvp(tok,null,h2,'{"name":"Bruno","attending":true,"adults":1,"children":0,"dietary":"","message":""}');
 if (select count(*) from public.guests where event_id=bday)<>2 then raise exception 'RSVP_NEW_GUEST_MISSING';end if;

 -- Ceremony events record both moments and the meals.
 r:=public.submit_event_rsvp(tok2,null,h,'{"name":"Carla","attending":true,"ceremonyAttending":false,"adults":1,"children":1,"dietary":"","message":""}');
 if (select count(*) from public.guests where event_id=comm and ceremony_rsvp='no')<>2
  or (select count(*) from public.guests where event_id=comm and menu_preferences[1]='child')<>1 then raise exception 'RSVP_CEREMONY_WRONG';end if;

 -- Invalid replies, closed links and the secret proposal are refused.
 foreach bad in array array[
  '{"name":"","attending":true,"adults":1,"children":0,"dietary":"","message":""}',
  '{"name":"X","attending":true,"adults":0,"children":0,"dietary":"","message":""}',
  '{"name":"X","attending":false,"adults":1,"children":0,"dietary":"","message":""}',
  '{"name":"X","attending":true,"adults":1.5,"children":0,"dietary":"","message":""}',
  '{"name":"X","attending":true,"adults":21,"children":0,"dietary":"","message":""}',
  '{"name":"X","attending":true,"adults":1,"children":0,"dietary":"","message":"","iban":"IT00"}',
  '{"name":"X","attending":true,"adults":1,"children":0,"dietary":""}'] loop
  begin perform public.submit_event_rsvp(tok,null,h,bad::jsonb); raise exception 'RSVP_BAD_ACCEPTED %',bad; exception when sqlstate '22023' then null; end;
 end loop;
 begin perform public.submit_event_rsvp(tok2,null,h,'{"name":"X","attending":true,"adults":1,"children":0,"dietary":"","message":""}');
  raise exception 'RSVP_CEREMONY_ANSWER_MISSING_ACCEPTED'; exception when sqlstate '22023' then null; end;
 begin perform public.submit_event_rsvp(tok3,null,h,'{"name":"X","attending":true,"adults":1,"children":0,"dietary":"","message":""}');
  raise exception 'RSVP_PROPOSAL_OPEN'; exception when sqlstate '22023' then null; end;
 update public.event_rsvp_links set enabled=false where event_id=bday;
 begin perform public.submit_event_rsvp(tok,null,h,'{"name":"X","attending":true,"adults":1,"children":0,"dietary":"","message":""}');
  raise exception 'RSVP_CLOSED_LINK_OPEN'; exception when sqlstate '22023' then null; end;
 update public.event_rsvp_links set enabled=true, max_responses=2 where event_id=bday;
 begin perform public.submit_event_rsvp(tok,null,h,'{"name":"Dario","attending":true,"adults":1,"children":0,"dietary":"","message":""}');
  raise exception 'RSVP_LIMIT_IGNORED'; exception when sqlstate '22023' then null; end;

 -- Deleting the event removes link and replies.
 delete from public.events where id=bday;
 get diagnostics n = row_count;
 if exists(select 1 from public.event_rsvp_responses where event_id=bday) or exists(select 1 from public.event_rsvp_links where event_id=bday) then raise exception 'RSVP_CASCADE_MISSING';end if;
 raise notice 'event_rsvp: all checks passed';
end $$;
rollback;
