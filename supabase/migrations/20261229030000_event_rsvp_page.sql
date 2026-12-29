-- Event page with online RSVP (market study, Rocco 29 December 2026).
-- Each event can have one shareable link (sent on WhatsApp). Guests open it without an account,
-- see the public details of the event and reply; the reply lands in the event's guest list.
-- Additive only: two new tables and one new function. Existing guest rows are only updated when a
-- guest's reply matches exactly one unanswered guest with the same name.
-- All access goes through server routes with the service role; off in Production until
-- EVENT_RSVP_PUBLIC=1 is set.
-- Rollback: scripts/rollback/event-rsvp-rollback.sql (drops the function and the two tables;
-- guest rows created by replies stay in the guest list).

create table if not exists public.event_rsvp_links (
  event_id uuid primary key references public.events(id) on delete cascade,
  token text not null unique check (token ~ '^[A-Za-z0-9_-]{40,64}$'),
  enabled boolean not null default true,
  max_responses integer not null default 500 check (max_responses between 1 and 2000),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.event_rsvp_responses (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  edit_hash text not null check (edit_hash ~ '^[0-9a-f]{64}$'),
  name text not null check (length(btrim(name)) between 1 and 120),
  attending boolean not null,
  ceremony_attending boolean,
  adults integer not null check (adults between 0 and 20),
  children integer not null check (children between 0 and 20),
  dietary text not null default '' check (length(dietary) <= 300),
  message text not null default '' check (length(message) <= 500),
  guest_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists event_rsvp_responses_event_idx
  on public.event_rsvp_responses(event_id, updated_at desc, id);

alter table public.event_rsvp_links enable row level security;
alter table public.event_rsvp_responses enable row level security;
revoke all on table public.event_rsvp_links from public, anon, authenticated;
revoke all on table public.event_rsvp_responses from public, anon, authenticated;
grant all on table public.event_rsvp_links to service_role;
grant all on table public.event_rsvp_responses to service_role;

-- One reply = one row here + one guest row per person (the guest and their companions).
-- p_response/p_edit_hash let the same browser change its reply later; the hash of a random key
-- kept on the guest's device, never the key itself.
create or replace function public.submit_event_rsvp(p_token text, p_response uuid, p_edit_hash text, p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  link public.event_rsvp_links%rowtype;
  prior public.event_rsvp_responses%rowtype;
  etype text;
  ceremony boolean;
  v_name text;
  v_attending boolean;
  v_ceremony boolean;
  v_adults integer;
  v_children integer;
  v_dietary text;
  v_message text;
  main uuid;
  ids uuid[] := '{}';
  extra uuid;
  i integer;
  matches integer;
  rid uuid;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{40,64}$' then raise exception 'RSVP_LINK_CLOSED' using errcode = '22023'; end if;
  select * into link from public.event_rsvp_links where token = p_token for update;
  if not found or not link.enabled then raise exception 'RSVP_LINK_CLOSED' using errcode = '22023'; end if;
  select lower(event_type) into etype from public.events where id = link.event_id for update;
  if etype is null or etype = 'proposal' then raise exception 'RSVP_LINK_CLOSED' using errcode = '22023'; end if;
  ceremony := etype in ('graduation', 'communion', 'confirmation');

  if p_edit_hash is null or p_edit_hash !~ '^[0-9a-f]{64}$' or jsonb_typeof(p_payload) is distinct from 'object'
    or exists (select 1 from jsonb_object_keys(p_payload) k where k not in ('name','attending','ceremonyAttending','adults','children','dietary','message'))
    or not p_payload ?& array['name','attending','adults','children','dietary','message']
    or jsonb_typeof(p_payload->'name') is distinct from 'string'
    or jsonb_typeof(p_payload->'attending') is distinct from 'boolean'
    or jsonb_typeof(p_payload->'adults') is distinct from 'number'
    or jsonb_typeof(p_payload->'children') is distinct from 'number'
    or jsonb_typeof(p_payload->'dietary') is distinct from 'string'
    or jsonb_typeof(p_payload->'message') is distinct from 'string'
    or (p_payload ? 'ceremonyAttending' and jsonb_typeof(p_payload->'ceremonyAttending') not in ('boolean','null')) then
    raise exception 'INVALID_RSVP' using errcode = '22023';
  end if;
  v_name := btrim(regexp_replace(p_payload->>'name', '[[:cntrl:]]', '', 'g'));
  v_attending := (p_payload->>'attending')::boolean;
  v_ceremony := case when ceremony then (p_payload->>'ceremonyAttending')::boolean end;
  if (p_payload->>'adults')::numeric <> trunc((p_payload->>'adults')::numeric)
    or (p_payload->>'children')::numeric <> trunc((p_payload->>'children')::numeric) then
    raise exception 'INVALID_RSVP' using errcode = '22023';
  end if;
  v_adults := (p_payload->>'adults')::numeric;
  v_children := (p_payload->>'children')::numeric;
  -- Someone who is not coming has no meal: allergies are kept only for guests who attend.
  v_dietary := case when v_attending then btrim(regexp_replace(p_payload->>'dietary', '[[:cntrl:]]', ' ', 'g')) else '' end;
  v_message := btrim(regexp_replace(p_payload->>'message', '[[:cntrl:]]', ' ', 'g'));
  if length(v_name) not between 1 and 120 or length(v_dietary) > 300 or length(v_message) > 500
    or v_children not between 0 and 20
    or (v_attending and v_adults not between 1 and 20)
    or (not v_attending and (v_adults <> 0 or v_children <> 0))
    or (ceremony and v_ceremony is null) then
    raise exception 'INVALID_RSVP' using errcode = '22023';
  end if;

  if p_response is not null then
    select * into prior from public.event_rsvp_responses where id = p_response and event_id = link.event_id for update;
    if not found or prior.edit_hash <> p_edit_hash then raise exception 'RSVP_RESPONSE_UNAVAILABLE' using errcode = '42501'; end if;
    select g.id into main from public.guests g where g.event_id = link.event_id and g.id = prior.guest_ids[1];
    delete from public.guests g where g.event_id = link.event_id and g.id = any(prior.guest_ids[2:]);
    rid := prior.id;
  else
    if (select count(*) from public.event_rsvp_responses where event_id = link.event_id) >= link.max_responses then
      raise exception 'RSVP_LIMIT_REACHED' using errcode = '22023';
    end if;
    -- A guest already on the list (same name, no reply yet, not linked to another reply) is reused.
    select count(*), min(g.id::text)::uuid into matches, main from public.guests g
    where g.event_id = link.event_id and lower(btrim(g.name)) = lower(v_name) and not coalesce(g.rsvp_received, false)
      and not exists (select 1 from public.event_rsvp_responses r where r.event_id = link.event_id and g.id = any(r.guest_ids));
    if matches <> 1 then main := null; end if;
    rid := gen_random_uuid();
  end if;

  if main is null then
    main := gen_random_uuid();
    insert into public.guests(id, event_id, name, guest_type, rsvp_received, attending, allergies_intolerances, notes, ceremony_rsvp, menu_preferences)
    values (main, link.event_id, v_name, 'common', true, v_attending, v_dietary, '',
      case when ceremony then case when v_ceremony then 'yes' else 'no' end end,
      case when ceremony then array[case when v_attending then 'adult' else 'none' end] end);
  else
    update public.guests set rsvp_received = true, attending = v_attending, allergies_intolerances = v_dietary,
      name = case when p_response is not null then v_name else name end,
      ceremony_rsvp = case when ceremony then case when v_ceremony then 'yes' else 'no' end else ceremony_rsvp end,
      menu_preferences = case when ceremony then array[case when v_attending then 'adult' else 'none' end] else menu_preferences end
    where id = main and event_id = link.event_id;
  end if;
  ids := array[main];

  -- Companions: one guest row each, so the confirmed count and the meals stay right.
  for i in 1 .. greatest(v_adults - 1, 0) + case when v_attending then v_children else 0 end loop
    extra := gen_random_uuid();
    insert into public.guests(id, event_id, name, guest_type, rsvp_received, attending, allergies_intolerances, notes, ceremony_rsvp, menu_preferences)
    values (extra, link.event_id, left(v_name, 110) || ' +' || i, 'common', true, true, '', '',
      case when ceremony then case when v_ceremony then 'yes' else 'no' end end,
      case when ceremony then array[case when i > greatest(v_adults - 1, 0) then 'child' else 'adult' end] end);
    ids := ids || extra;
  end loop;

  insert into public.event_rsvp_responses(id, event_id, edit_hash, name, attending, ceremony_attending, adults, children, dietary, message, guest_ids)
  values (rid, link.event_id, p_edit_hash, v_name, v_attending, v_ceremony, v_adults, case when v_attending then v_children else 0 end, v_dietary, v_message, ids)
  on conflict (id) do update set name = excluded.name, attending = excluded.attending, ceremony_attending = excluded.ceremony_attending,
    adults = excluded.adults, children = excluded.children, dietary = excluded.dietary, message = excluded.message,
    guest_ids = excluded.guest_ids, updated_at = now();

  return jsonb_build_object('responseId', rid, 'attending', v_attending, 'adults', v_adults,
    'children', case when v_attending then v_children else 0 end, 'ceremonyAttending', v_ceremony);
end;
$$;

revoke all on function public.submit_event_rsvp(text, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.submit_event_rsvp(text, uuid, text, jsonb) to service_role;

comment on table public.event_rsvp_links is
  'One shareable RSVP link per event. The token is a capability: served only by server routes.';
comment on table public.event_rsvp_responses is
  'Online replies from guests; each reply owns the guest rows it created (guest_ids[1] is the person who replied).';
