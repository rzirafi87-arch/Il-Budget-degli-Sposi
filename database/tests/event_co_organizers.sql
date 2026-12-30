-- Co-organisers on the same event (20261230120000). Synthetic fixture only; rolled back at the end.
begin;
do $$
declare
  owner uuid := '99301000-0000-4000-8000-000000000001';
  partner uuid := '99301000-0000-4000-8000-000000000002';
  org1 uuid := '99301000-0000-4000-8000-000000000003';
  org2 uuid := '99301000-0000-4000-8000-000000000004';
  stranger uuid := '99301000-0000-4000-8000-000000000005';
  ev uuid := '99301000-0000-4000-8000-000000000101';
  other uuid := '99301000-0000-4000-8000-000000000102';
  i integer; tok text; got uuid;
  function_tok text;
begin
  insert into auth.users(id,email) values
    (owner,'coorg-owner@example.invalid'),(partner,'coorg-partner@example.invalid'),
    (org1,'coorg-one@example.invalid'),(org2,'coorg-two@example.invalid'),(stranger,'coorg-stranger@example.invalid');
  insert into public.events(id,owner_id,name,event_type) values (ev,owner,'Synthetic party','birthday'),(other,owner,'Other party','birthday');

  -- Clients still cannot accept invitations themselves.
  if has_function_privilege('authenticated','public.accept_event_invitation(text,uuid)','EXECUTE')
   or has_function_privilege('anon','public.accept_event_invitation(text,uuid)','EXECUTE') then raise exception 'COORG_ACCEPT_OPEN'; end if;

  -- Partner and two co-organisers can all be pending at the same time.
  insert into public.event_invitations(event_id,invited_by,invited_email_normalized,role,token_hash,expires_at) values
    (ev,owner,'coorg-partner@example.invalid','partner',encode(extensions.digest(repeat('p',40),'sha256'),'hex'),now()+interval '7 days'),
    (ev,owner,'coorg-one@example.invalid','organizer',encode(extensions.digest(repeat('a',40),'sha256'),'hex'),now()+interval '7 days'),
    (ev,owner,'coorg-two@example.invalid','organizer',encode(extensions.digest(repeat('b',40),'sha256'),'hex'),now()+interval '7 days');

  -- The same address cannot have two pending co-organiser invitations on one event.
  begin
    insert into public.event_invitations(event_id,invited_by,invited_email_normalized,role,token_hash,expires_at)
      values (ev,owner,'coorg-one@example.invalid','organizer',encode(extensions.digest(repeat('z',40),'sha256'),'hex'),now()+interval '7 days');
    raise exception 'COORG_DUPLICATE_PENDING_ACCEPTED';
  exception when unique_violation then null; end;

  -- Unknown roles are still refused.
  begin
    insert into public.event_members(event_id,user_id,role) values (ev,stranger,'admin');
    raise exception 'COORG_UNKNOWN_ROLE_ACCEPTED';
  exception when check_violation then null; end;

  -- Wrong account cannot use somebody else's invitation.
  begin perform public.accept_event_invitation(repeat('a',40),org2); raise exception 'COORG_WRONG_EMAIL_ACCEPTED';
  exception when others then if sqlerrm not like '%INVITATION_EMAIL_MISMATCH%' then raise; end if; end;

  got := public.accept_event_invitation(repeat('p',40),partner);
  if got <> ev then raise exception 'COORG_PARTNER_EVENT_WRONG'; end if;
  got := public.accept_event_invitation(repeat('a',40),org1);
  got := public.accept_event_invitation(repeat('b',40),org2);
  if got <> ev then raise exception 'COORG_EVENT_WRONG'; end if;

  if private.event_access_role_for_actor(ev,partner) is distinct from 'partner' then raise exception 'COORG_PARTNER_ROLE_WRONG'; end if;
  if private.event_access_role_for_actor(ev,org1) is distinct from 'organizer' then raise exception 'COORG_ORGANIZER_ROLE_WRONG'; end if;
  if private.event_access_role_for_actor(ev,org2) is distinct from 'organizer' then raise exception 'COORG_SECOND_ORGANIZER_ROLE_WRONG'; end if;
  if private.event_access_role_for_actor(other,org1) is not null then raise exception 'COORG_SCOPE_LEAK'; end if;
  if private.event_access_role_for_actor(ev,stranger) is not null then raise exception 'COORG_STRANGER_ALLOWED'; end if;

  -- A co-organiser works on the event but is never the owner.
  perform set_config('request.jwt.claims', json_build_object('sub',org1,'role','authenticated')::text, true);
  if not public.can_access_event(ev) then raise exception 'COORG_CANNOT_ACCESS'; end if;
  if public.is_event_owner(ev) then raise exception 'COORG_BECAME_OWNER'; end if;
  if not public.can_manage_event_location_supplier_links(ev) then raise exception 'COORG_LINKS_DENIED'; end if;
  perform set_config('request.jwt.claims', '', true);

  -- A second partner is still refused.
  insert into public.event_invitations(event_id,invited_by,invited_email_normalized,role,token_hash,expires_at)
    values (ev,owner,'coorg-stranger@example.invalid','partner',encode(extensions.digest(repeat('s',40),'sha256'),'hex'),now()+interval '7 days');
  begin perform public.accept_event_invitation(repeat('s',40),stranger); raise exception 'COORG_SECOND_PARTNER_ACCEPTED';
  exception when others then if sqlerrm not like '%PARTNER_ALREADY_ACTIVE%' then raise; end if; end;
  update public.event_invitations set status='revoked' where event_id=ev and invited_email_normalized='coorg-stranger@example.invalid';

  -- An active partner who accepts a co-organiser invitation keeps the partner role.
  insert into public.event_invitations(event_id,invited_by,invited_email_normalized,role,token_hash,expires_at)
    values (ev,owner,'coorg-partner@example.invalid','organizer',encode(extensions.digest(repeat('q',40),'sha256'),'hex'),now()+interval '7 days');
  perform public.accept_event_invitation(repeat('q',40),partner);
  if (select role from public.event_members where event_id=ev and user_id=partner) <> 'partner' then raise exception 'COORG_PARTNER_DOWNGRADED'; end if;

  -- Removing a co-organiser closes access immediately and blocks the email fallback.
  update public.event_members set status='revoked' where event_id=ev and user_id=org2;
  if private.event_access_role_for_actor(ev,org2) is not null then raise exception 'COORG_REVOKED_ALLOWED'; end if;

  -- At most ten active co-organisers.
  for i in 1..9 loop
    insert into auth.users(id,email) values (('99301000-0000-4000-8000-0000000002'||lpad(i::text,2,'0'))::uuid, 'coorg-extra-'||i||'@example.invalid');
    tok := repeat(chr(100+i),40);
    insert into public.event_invitations(event_id,invited_by,invited_email_normalized,role,token_hash,expires_at)
      values (ev,owner,'coorg-extra-'||i||'@example.invalid','organizer',encode(extensions.digest(tok,'sha256'),'hex'),now()+interval '7 days');
    perform public.accept_event_invitation(tok,('99301000-0000-4000-8000-0000000002'||lpad(i::text,2,'0'))::uuid);
  end loop;
  if (select count(*) from public.event_members where event_id=ev and role='organizer' and status='active') <> 10 then raise exception 'COORG_COUNT_WRONG'; end if;
  -- The revoked co-organiser cannot come back over the limit.
  function_tok := repeat('y',40);
  insert into public.event_invitations(event_id,invited_by,invited_email_normalized,role,token_hash,expires_at)
    values (ev,owner,'coorg-two@example.invalid','organizer',encode(extensions.digest(function_tok,'sha256'),'hex'),now()+interval '7 days');
  begin perform public.accept_event_invitation(function_tok,org2); raise exception 'COORG_LIMIT_IGNORED';
  exception when others then if sqlerrm not like '%ORGANIZER_LIMIT_REACHED%' then raise; end if; end;
  if private.event_access_role_for_actor(ev,org2) is not null then raise exception 'COORG_LIMIT_GAVE_ACCESS'; end if;

  raise notice 'event co-organisers: all checks passed';
end $$;
rollback;
