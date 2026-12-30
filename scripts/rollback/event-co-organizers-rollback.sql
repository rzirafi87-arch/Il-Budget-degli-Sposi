-- Rollback of 20261230120000_event_co_organizers.sql. Safe to run twice.
-- Co-organisers lose access: their memberships and invitations are removed.
-- Event data (budget, guests, expenses...) is not touched.
delete from public.event_members where role = 'organizer';
delete from public.event_invitations where role = 'organizer';
drop index if exists public.event_invitations_one_pending_organizer_email_idx;
alter table public.event_members drop constraint if exists event_members_role_check;
alter table public.event_members
  add constraint event_members_role_check check (role in ('owner', 'partner'));
alter table public.event_invitations drop constraint if exists event_invitations_role_check;
alter table public.event_invitations
  add constraint event_invitations_role_check check (role = 'partner');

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
      and m.role in ('owner', 'partner')
      and m.status = 'active'
  );
$$;

revoke all on function public.can_manage_event_location_supplier_links(uuid)
  from public, anon;
grant execute on function public.can_manage_event_location_supplier_links(uuid)
  to authenticated, service_role;

drop policy if exists event_members_owner_insert_partner on public.event_members;
create policy event_members_owner_insert_partner on public.event_members
for insert to authenticated with check (
  public.is_event_owner(event_id) and role = 'partner' and user_id <> (select auth.uid())
);
drop policy if exists event_members_owner_update_partner on public.event_members;
create policy event_members_owner_update_partner on public.event_members
for update to authenticated using (
  public.is_event_owner(event_id) and role = 'partner'
) with check (
  public.is_event_owner(event_id) and role = 'partner'
);
drop policy if exists event_members_owner_delete_partner on public.event_members;
create policy event_members_owner_delete_partner on public.event_members
for delete to authenticated using (
  public.is_event_owner(event_id) and role = 'partner'
);
drop policy if exists event_members_partner_leave on public.event_members;
create policy event_members_partner_leave on public.event_members
for update to authenticated using (
  user_id = (select auth.uid()) and role = 'partner' and status = 'active'
) with check (
  user_id = (select auth.uid()) and role = 'partner' and status = 'left'
);
drop policy if exists event_invitations_owner_insert on public.event_invitations;
create policy event_invitations_owner_insert on public.event_invitations
for insert to authenticated with check (
  public.is_event_owner(event_id)
  and invited_by = (select auth.uid())
  and role = 'partner'
  and status = 'pending'
);

create or replace function public.accept_event_invitation(p_token text, p_user_id uuid)
returns uuid language plpgsql security definer set search_path = public, auth, extensions as $$
declare v public.event_invitations%rowtype; v_email text;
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
  if exists(select 1 from public.event_members m where m.event_id=v.event_id and m.role='partner' and m.status='active' and m.user_id<>p_user_id)
    then raise exception 'PARTNER_ALREADY_ACTIVE'; end if;
  insert into public.event_members(event_id,user_id,role,status,accepted_at)
    values(v.event_id,p_user_id,'partner','active',now())
    on conflict(event_id,user_id) do update set
      role=case when event_members.role='owner' then 'owner' else 'partner' end,
      status='active', accepted_at=now(), updated_at=now();
  update public.event_invitations set status='accepted',accepted_at=now()
    where id=v.id and status='pending';
  if not found then raise exception 'INVITATION_NOT_PENDING'; end if;
  return v.event_id;
exception when unique_violation then raise exception 'PARTNER_ALREADY_ACTIVE';
end; $$;
revoke all on function public.accept_event_invitation(text,uuid) from public,anon,authenticated;
grant execute on function public.accept_event_invitation(text,uuid) to service_role;
