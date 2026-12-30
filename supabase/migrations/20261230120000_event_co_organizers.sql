-- More people on the same event: besides the single partner, the owner can invite
-- up to ten co-organisers ("organizer") who work on the event with their own account.
-- Additive and re-runnable: no existing row is changed. Rollback:
-- scripts/rollback/event-co-organizers-rollback.sql

-- 1. Allowed roles. Existing owner/partner rows stay valid.
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.event_members'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ~ '\mrole\M'
  loop
    execute format('alter table public.event_members drop constraint %I', c.conname);
  end loop;
  for c in
    select conname from pg_constraint
    where conrelid = 'public.event_invitations'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ~ '\mrole\M'
  loop
    execute format('alter table public.event_invitations drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.event_members
  add constraint event_members_role_check check (role in ('owner', 'partner', 'organizer'));
alter table public.event_invitations
  add constraint event_invitations_role_check check (role in ('partner', 'organizer'));

-- One pending invitation per address and event (the partner keeps its own rule).
create unique index if not exists event_invitations_one_pending_organizer_email_idx
  on public.event_invitations(event_id, invited_email_normalized)
  where role = 'organizer' and status = 'pending';

-- 2. Authorization: an active co-organiser can work on the event like the partner.
-- Owner-only operations (delete the event, invite or remove people) stay owner-only.
create or replace function private.event_access_role_for_actor(
  p_event_id uuid,
  p_actor_id uuid
)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when e.owner_id = p_actor_id then 'owner'
    when m.status = 'active' and m.role = 'owner' then 'owner'
    when m.status = 'active' and m.role = 'partner' then 'partner'
    when m.status = 'active' and m.role = 'organizer' then 'organizer'
    when m.id is not null then null
    when coalesce(a.email_normalized, '') <> '' and a.email_normalized in (
      lower(btrim(coalesce(e.bride_email, ''))),
      lower(btrim(coalesce(e.groom_email, '')))
    ) then 'legacy'
    else null
  end
  from public.events e
  left join public.event_members m
    on m.event_id = e.id and m.user_id = p_actor_id
  left join lateral (
    select lower(btrim(coalesce(u.email, ''))) as email_normalized
    from auth.users u
    where u.id = p_actor_id
  ) a on true
  where e.id = p_event_id
    and p_actor_id is not null
$$;
revoke all on function private.event_access_role_for_actor(uuid, uuid)
  from public, anon, authenticated, service_role;

create or replace function public.can_manage_event_location_supplier_links(p_event_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select exists (
    select 1
    from public.events e
    where e.id = p_event_id
      and e.owner_id = (select auth.uid())
  ) or exists (
    select 1
    from public.event_members m
    where m.event_id = p_event_id
      and m.user_id = (select auth.uid())
      and m.role in ('owner', 'partner', 'organizer')
      and m.status = 'active'
  );
$$;
revoke all on function public.can_manage_event_location_supplier_links(uuid) from public, anon;
grant execute on function public.can_manage_event_location_supplier_links(uuid) to authenticated, service_role;

-- 3. Row level security on memberships and invitations.
drop policy if exists event_members_owner_insert_partner on public.event_members;
create policy event_members_owner_insert_partner on public.event_members
for insert to authenticated with check (
  public.is_event_owner(event_id) and role in ('partner', 'organizer') and user_id <> (select auth.uid())
);
drop policy if exists event_members_owner_update_partner on public.event_members;
create policy event_members_owner_update_partner on public.event_members
for update to authenticated using (
  public.is_event_owner(event_id) and role in ('partner', 'organizer')
) with check (
  public.is_event_owner(event_id) and role in ('partner', 'organizer')
);
drop policy if exists event_members_owner_delete_partner on public.event_members;
create policy event_members_owner_delete_partner on public.event_members
for delete to authenticated using (
  public.is_event_owner(event_id) and role in ('partner', 'organizer')
);
drop policy if exists event_members_partner_leave on public.event_members;
create policy event_members_partner_leave on public.event_members
for update to authenticated using (
  user_id = (select auth.uid()) and role in ('partner', 'organizer') and status = 'active'
) with check (
  user_id = (select auth.uid()) and role in ('partner', 'organizer') and status = 'left'
);
drop policy if exists event_invitations_owner_insert on public.event_invitations;
create policy event_invitations_owner_insert on public.event_invitations
for insert to authenticated with check (
  public.is_event_owner(event_id)
  and invited_by = (select auth.uid())
  and role in ('partner', 'organizer')
  and status = 'pending'
);

-- 4. Acceptance: the invitation's role decides the membership. A partner stays a
-- partner, the owner stays the owner, and at most ten co-organisers are active.
create or replace function public.accept_event_invitation(p_token text, p_user_id uuid)
returns uuid language plpgsql security definer set search_path = public, auth, extensions as $$
declare v public.event_invitations%rowtype; v_email text; v_existing text;
begin
  if p_token is null or length(p_token) < 32 or p_user_id is null then raise exception 'INVITATION_INVALID'; end if;
  select lower(btrim(coalesce(email, ''))) into v_email from auth.users where id=p_user_id;
  if coalesce(v_email,'')='' then raise exception 'INVITATION_ACCOUNT_INVALID'; end if;
  select * into v from public.event_invitations where token_hash=encode(digest(p_token,'sha256'),'hex') for update;
  if not found then raise exception 'INVITATION_INVALID'; end if;
  if v.status <> 'pending' then raise exception 'INVITATION_NOT_PENDING'; end if;
  if v.expires_at <= now() then
    update public.event_invitations set status='expired' where id=v.id;
    raise exception 'INVITATION_EXPIRED';
  end if;
  if v.invited_email_normalized <> v_email then raise exception 'INVITATION_EMAIL_MISMATCH'; end if;
  if not exists(select 1 from public.events e join auth.users u on u.id=e.owner_id where e.id=v.event_id)
    then raise exception 'INVITATION_EVENT_INVALID'; end if;
  -- Serialize acceptances on the same event so the co-organiser limit holds.
  perform 1 from public.events where id=v.event_id for update;
  select role into v_existing from public.event_members
    where event_id=v.event_id and user_id=p_user_id and status='active';
  if v.role='partner' then
    if exists(select 1 from public.event_members m where m.event_id=v.event_id and m.role='partner' and m.status='active' and m.user_id<>p_user_id)
      then raise exception 'PARTNER_ALREADY_ACTIVE'; end if;
  else
    if v_existing is null and (select count(*) from public.event_members m
        where m.event_id=v.event_id and m.role='organizer' and m.status='active') >= 10
      then raise exception 'ORGANIZER_LIMIT_REACHED'; end if;
  end if;
  insert into public.event_members(event_id,user_id,role,status,accepted_at)
    values(v.event_id,p_user_id,v.role,'active',now())
    on conflict(event_id,user_id) do update set
      role=case
        when event_members.role='owner' then 'owner'
        when event_members.status='active' and event_members.role='partner' then 'partner'
        else excluded.role end,
      status='active', accepted_at=now(), updated_at=now();
  update public.event_invitations set status='accepted',accepted_at=now()
    where id=v.id and status='pending';
  if not found then raise exception 'INVITATION_NOT_PENDING'; end if;
  return v.event_id;
exception when unique_violation then raise exception 'PARTNER_ALREADY_ACTIVE';
end; $$;
revoke all on function public.accept_event_invitation(text,uuid) from public,anon,authenticated;
grant execute on function public.accept_event_invitation(text,uuid) to service_role;
