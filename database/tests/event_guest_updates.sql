-- Messages to guests and date poll (20261230150000). Synthetic fixture only; rolled back at the end.
begin;
insert into auth.users(id,email) values ('99263000-0000-4000-8000-000000000002','updates-owner@example.invalid');
do $$
declare owner uuid:='99263000-0000-4000-8000-000000000002';
 bday uuid:=gen_random_uuid(); prop uuid:=gen_random_uuid(); other uuid:=gen_random_uuid();
 tok text:=repeat('d',43); tok2 text:=repeat('e',43); tok3 text:=repeat('f',43);
 h text:=repeat('3',64); h2 text:=repeat('4',64);
 opts jsonb:='[{"id":"opt00001","date":"2027-05-01","time":"18:00"},{"id":"opt00002","date":"2027-05-08","time":""}]';
 r jsonb; r2 jsonb; guests_before integer;
begin
 insert into public.events(id,owner_id,name,event_type) values (bday,owner,'Synthetic birthday','birthday'),(prop,owner,'Synthetic proposal','proposal'),(other,owner,'Synthetic other','birthday');
 insert into public.event_rsvp_links(event_id,token) values (bday,tok),(prop,tok2),(other,tok3);
 select count(*) into guests_before from public.guests;

 -- Clients never reach the tables or the function directly.
 if has_function_privilege('anon','public.submit_event_date_vote(text,uuid,text,text,jsonb)','EXECUTE')
  or has_function_privilege('authenticated','public.submit_event_date_vote(text,uuid,text,text,jsonb)','EXECUTE')
  or has_table_privilege('anon','public.event_announcements','SELECT')
  or has_table_privilege('authenticated','public.event_announcements','SELECT')
  or has_table_privilege('anon','public.event_date_polls','SELECT')
  or has_table_privilege('authenticated','public.event_date_poll_votes','SELECT') then raise exception 'UPDATES_PRIVILEGES_OPEN';end if;

 -- Messages: text required, at most 1000 characters.
 insert into public.event_announcements(event_id,body,created_by) values (bday,'Si parte alle 18 dal parcheggio',owner);
 begin insert into public.event_announcements(event_id,body) values (bday,'   '); raise exception 'EMPTY_MESSAGE_ACCEPTED'; exception when check_violation then null; end;
 begin insert into public.event_announcements(event_id,body) values (bday,repeat('x',1001)); raise exception 'LONG_MESSAGE_ACCEPTED'; exception when check_violation then null; end;

 -- Poll options are checked: 2 to 8, distinct ids, real shapes.
 begin insert into public.event_date_polls(event_id,options) values (bday,'[{"id":"opt00001","date":"2027-05-01","time":""}]'); raise exception 'ONE_OPTION_ACCEPTED'; exception when check_violation then null; end;
 begin insert into public.event_date_polls(event_id,options) values (bday,'[{"id":"opt00001","date":"2027-05-01","time":""},{"id":"opt00001","date":"2027-05-02","time":""}]'); raise exception 'DUPLICATE_OPTION_ACCEPTED'; exception when check_violation then null; end;
 begin insert into public.event_date_polls(event_id,options) values (bday,'[{"id":"opt00001","date":"2027-05-01","time":"25:00"},{"id":"opt00002","date":"2027-05-02","time":""}]'); raise exception 'BAD_TIME_ACCEPTED'; exception when check_violation then null; end;
 begin insert into public.event_date_polls(event_id,options) values (bday,'[{"id":"opt00001","date":"2027-05-01","time":"","x":1},{"id":"opt00002","date":"2027-05-02","time":""}]'); raise exception 'EXTRA_KEY_ACCEPTED'; exception when check_violation then null; end;
 insert into public.event_date_polls(event_id,options,created_by) values (bday,opts,owner),(prop,opts,owner);

 -- A guest votes; the same device changes the vote; nothing is duplicated.
 r:=public.submit_event_date_vote(tok,null,h,' Bruno ','{"opt00001":"yes","opt00002":"maybe"}');
 r2:=public.submit_event_date_vote(tok,(r->>'voteId')::uuid,h,'Bruno Neri','{"opt00001":"no","opt00002":"yes"}');
 if (r2->>'voteId')<>(r->>'voteId') or (select count(*) from public.event_date_poll_votes where event_id=bday)<>1 then raise exception 'VOTE_EDIT_DUPLICATED';end if;
 if (select name||answers::text from public.event_date_poll_votes where event_id=bday)<>'Bruno Neri{"opt00001": "no", "opt00002": "yes"}' then raise exception 'VOTE_EDIT_WRONG';end if;
 -- Another device cannot change it.
 begin perform public.submit_event_date_vote(tok,(r->>'voteId')::uuid,h2,'X','{"opt00001":"yes"}'); raise exception 'FOREIGN_VOTE_EDIT_ACCEPTED'; exception when sqlstate '42501' then null; end;
 -- A vote id from another event is not reachable.
 insert into public.event_date_polls(event_id,options) values (other,opts);
 begin perform public.submit_event_date_vote(tok3,(r->>'voteId')::uuid,h,'X','{"opt00001":"yes"}'); raise exception 'CROSS_EVENT_VOTE_ACCEPTED'; exception when sqlstate '42501' then null; end;

 -- Unknown options, wrong answers, empty names and empty votes are refused.
 begin perform public.submit_event_date_vote(tok,null,h2,'Carla','{"nope0000":"yes"}'); raise exception 'UNKNOWN_OPTION_ACCEPTED'; exception when sqlstate '22023' then null; end;
 begin perform public.submit_event_date_vote(tok,null,h2,'Carla','{"opt00001":"forse"}'); raise exception 'BAD_ANSWER_ACCEPTED'; exception when sqlstate '22023' then null; end;
 begin perform public.submit_event_date_vote(tok,null,h2,'  ','{"opt00001":"yes"}'); raise exception 'EMPTY_NAME_ACCEPTED'; exception when sqlstate '22023' then null; end;
 begin perform public.submit_event_date_vote(tok,null,h2,'Carla','{}'); raise exception 'EMPTY_VOTE_ACCEPTED'; exception when sqlstate '22023' then null; end;
 begin perform public.submit_event_date_vote(tok,null,'zz','Carla','{"opt00001":"yes"}'); raise exception 'BAD_HASH_ACCEPTED'; exception when sqlstate '22023' then null; end;

 -- Closed poll, closed link, proposal (secret) and unknown token are refused.
 update public.event_date_polls set open=false, chosen_option='opt00002' where event_id=bday;
 begin perform public.submit_event_date_vote(tok,null,h2,'Carla','{"opt00001":"yes"}'); raise exception 'CLOSED_POLL_ACCEPTED'; exception when sqlstate '22023' then null; end;
 update public.event_date_polls set open=true, chosen_option=null where event_id=bday;
 update public.event_rsvp_links set enabled=false where event_id=bday;
 begin perform public.submit_event_date_vote(tok,null,h2,'Carla','{"opt00001":"yes"}'); raise exception 'CLOSED_LINK_ACCEPTED'; exception when sqlstate '22023' then null; end;
 update public.event_rsvp_links set enabled=true where event_id=bday;
 begin perform public.submit_event_date_vote(tok2,null,h2,'Carla','{"opt00001":"yes"}'); raise exception 'PROPOSAL_VOTE_ACCEPTED'; exception when sqlstate '22023' then null; end;
 begin perform public.submit_event_date_vote(repeat('z',43),null,h2,'Carla','{"opt00001":"yes"}'); raise exception 'UNKNOWN_TOKEN_ACCEPTED'; exception when sqlstate '22023' then null; end;

 -- Votes and guests are separate: voting never adds people to the guest list.
 if (select count(*) from public.guests)<>guests_before then raise exception 'VOTE_TOUCHED_GUESTS';end if;
 -- Deleting the poll removes its votes; deleting the event removes everything.
 delete from public.event_date_polls where event_id=bday;
 if exists (select 1 from public.event_date_poll_votes where event_id=bday) then raise exception 'VOTES_LEFT_AFTER_POLL_DELETE';end if;
 delete from public.events where id=bday;
 if exists (select 1 from public.event_announcements where event_id=bday) then raise exception 'MESSAGES_LEFT_AFTER_EVENT_DELETE';end if;
 raise notice 'PASS_EVENT_GUEST_UPDATES';
end $$;
rollback;
