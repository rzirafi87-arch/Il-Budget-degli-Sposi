-- Messages to all guests and a poll to choose the date (market study phases 3 and 4, 30 December 2026).
-- Both live on the guest page of the event (the RSVP link of 20261229030000): the organiser writes a
-- message once and every guest with the link sees it; the organiser proposes up to 8 dates and guests
-- answer yes / maybe / no without an account. The app never sends anything to anyone: sharing on
-- WhatsApp is done by the organiser from their own phone.
-- Additive only: three new tables and one new function, no existing row is touched.
-- All access goes through server routes with the service role; off in Production until
-- EVENT_GUEST_UPDATES_PUBLIC=1 is set.
-- Rollback: scripts/rollback/event-guest-updates-rollback.sql (drops the function and the three tables).

create table if not exists public.event_announcements (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  body text not null check (length(btrim(body)) between 1 and 1000),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists event_announcements_event_idx
  on public.event_announcements(event_id, created_at desc, id);

-- Options: [{ "id": "a1b2c3d4", "date": "2027-05-01", "time": "18:00" or "" }], 2 to 8 distinct ids.
create or replace function public.event_date_poll_options_valid(p_options jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(p_options) = 'array'
    and jsonb_array_length(p_options) between 2 and 8
    and not exists (
      select 1 from jsonb_array_elements(p_options) o
      where jsonb_typeof(o) <> 'object'
        or exists (select 1 from jsonb_object_keys(o) k where k not in ('id', 'date', 'time'))
        or jsonb_typeof(o->'id') is distinct from 'string' or (o->>'id') !~ '^[a-z0-9]{8,16}$'
        or jsonb_typeof(o->'date') is distinct from 'string' or (o->>'date') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        or jsonb_typeof(o->'time') is distinct from 'string' or (o->>'time') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$|^$'
    )
    and (select count(distinct o->>'id') from jsonb_array_elements(p_options) o) = jsonb_array_length(p_options);
$$;

create table if not exists public.event_date_polls (
  event_id uuid primary key references public.events(id) on delete cascade,
  options jsonb not null check (public.event_date_poll_options_valid(options)),
  open boolean not null default true,
  chosen_option text check (chosen_option is null or chosen_option ~ '^[a-z0-9]{8,16}$'),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.event_date_poll_votes (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.event_date_polls(event_id) on delete cascade,
  edit_hash text not null check (edit_hash ~ '^[0-9a-f]{64}$'),
  name text not null check (length(btrim(name)) between 1 and 120),
  answers jsonb not null check (jsonb_typeof(answers) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists event_date_poll_votes_event_idx
  on public.event_date_poll_votes(event_id, updated_at desc, id);

alter table public.event_announcements enable row level security;
alter table public.event_date_polls enable row level security;
alter table public.event_date_poll_votes enable row level security;
revoke all on table public.event_announcements from public, anon, authenticated;
revoke all on table public.event_date_polls from public, anon, authenticated;
revoke all on table public.event_date_poll_votes from public, anon, authenticated;
grant all on table public.event_announcements to service_role;
grant all on table public.event_date_polls to service_role;
grant all on table public.event_date_poll_votes to service_role;
revoke all on function public.event_date_poll_options_valid(jsonb) from public, anon, authenticated;
grant execute on function public.event_date_poll_options_valid(jsonb) to service_role;

-- A guest's vote, new or changed from the same device (only the hash of the device key is stored).
create or replace function public.submit_event_date_vote(p_token text, p_vote uuid, p_edit_hash text, p_name text, p_answers jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  link public.event_rsvp_links%rowtype;
  poll public.event_date_polls%rowtype;
  prior public.event_date_poll_votes%rowtype;
  etype text;
  v_name text;
  vid uuid;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{40,64}$' then raise exception 'RSVP_LINK_CLOSED' using errcode = '22023'; end if;
  select * into link from public.event_rsvp_links where token = p_token;
  if not found or not link.enabled then raise exception 'RSVP_LINK_CLOSED' using errcode = '22023'; end if;
  select lower(event_type) into etype from public.events where id = link.event_id;
  if etype is null or etype = 'proposal' then raise exception 'RSVP_LINK_CLOSED' using errcode = '22023'; end if;
  select * into poll from public.event_date_polls where event_id = link.event_id for update;
  if not found or not poll.open then raise exception 'DATE_POLL_CLOSED' using errcode = '22023'; end if;

  v_name := btrim(regexp_replace(coalesce(p_name, ''), '[[:cntrl:]]', '', 'g'));
  if p_edit_hash is null or p_edit_hash !~ '^[0-9a-f]{64}$' or length(v_name) not between 1 and 120
    or jsonb_typeof(p_answers) is distinct from 'object'
    or not exists (select 1 from jsonb_object_keys(p_answers))
    or exists (
      select 1 from jsonb_each(p_answers) a
      where a.value not in ('"yes"'::jsonb, '"maybe"'::jsonb, '"no"'::jsonb)
        or not exists (select 1 from jsonb_array_elements(poll.options) o where o->>'id' = a.key)
    ) then
    raise exception 'INVALID_VOTE' using errcode = '22023';
  end if;

  if p_vote is not null then
    select * into prior from public.event_date_poll_votes where id = p_vote and event_id = link.event_id for update;
    if not found or prior.edit_hash <> p_edit_hash then raise exception 'DATE_VOTE_UNAVAILABLE' using errcode = '42501'; end if;
    update public.event_date_poll_votes set name = v_name, answers = p_answers, updated_at = now() where id = p_vote;
    vid := p_vote;
  else
    if (select count(*) from public.event_date_poll_votes where event_id = link.event_id) >= 500 then
      raise exception 'DATE_POLL_LIMIT_REACHED' using errcode = '22023';
    end if;
    insert into public.event_date_poll_votes(event_id, edit_hash, name, answers)
    values (link.event_id, p_edit_hash, v_name, p_answers) returning id into vid;
  end if;
  return jsonb_build_object('voteId', vid);
end;
$$;

revoke all on function public.submit_event_date_vote(text, uuid, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.submit_event_date_vote(text, uuid, text, text, jsonb) to service_role;

comment on table public.event_announcements is
  'Messages from the organisers shown to every guest on the event page. Nothing is sent by the app.';
comment on table public.event_date_polls is
  'Proposed dates for an event; guests answer from the event page. chosen_option is set when the organiser closes it.';
comment on table public.event_date_poll_votes is
  'Guest answers to the date poll (yes/maybe/no per option), editable only from the device that holds the key.';
