-- Waiting list for the event page (Rocco, 1 January 2027: "Lista d'attesa per gli invitati").
-- The organiser may set how many people the event can take. Once the confirmed people fill the
-- seats, a new "yes" goes on a waiting list in arrival order; its guest rows stay in the guest list
-- as "no reply yet" with the note "Lista d'attesa", so counts, tables and meals stay right.
-- Nobody is moved automatically and the app sends no message: the organiser lets people in with one
-- tap and tells them (WhatsApp/phone); the guest also sees the change on the event page.
-- Additive: two nullable/defaulted columns, one replaced function (same signature and behaviour
-- when no capacity is set) and two new functions. Rollback: scripts/rollback/event-rsvp-waitlist-rollback.sql.

alter table public.event_rsvp_links add column if not exists capacity integer;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'event_rsvp_links_capacity_check') then
    alter table public.event_rsvp_links add constraint event_rsvp_links_capacity_check check (capacity is null or capacity between 1 and 5000);
  end if;
end $$;
alter table public.event_rsvp_responses add column if not exists waitlisted boolean not null default false;
create index if not exists event_rsvp_responses_waitlist_idx
  on public.event_rsvp_responses(event_id, created_at, id) where waitlisted;

-- 1 = first in line. Null when the reply is not waiting.
create or replace function public.event_rsvp_waitlist_position(p_event_id uuid, p_response uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case when me.waitlisted and me.attending then (
    select count(*)::integer from public.event_rsvp_responses r
    where r.event_id = p_event_id and r.waitlisted and r.attending and (r.created_at, r.id) <= (me.created_at, me.id)
  ) end
  from public.event_rsvp_responses me where me.id = p_response and me.event_id = p_event_id;
$$;

revoke all on function public.event_rsvp_waitlist_position(uuid, uuid) from public, anon, authenticated;
grant execute on function public.event_rsvp_waitlist_position(uuid, uuid) to service_role;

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
  -- Waiting list (1 Jan 2027): a reply that does not fit the seats waits, in arrival order.
  wait_note constant text := 'Lista d''attesa';
  v_wait boolean := false;
  taken integer;
  v_position integer;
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

  -- Seats: only confirmed replies count. A confirmed reply keeps its place while its new size fits;
  -- a new or waiting reply also waits while someone who answered earlier is still waiting.
  if v_attending and link.capacity is not null then
    select coalesce(sum(r.adults + r.children), 0) into taken from public.event_rsvp_responses r
    where r.event_id = link.event_id and r.attending and not r.waitlisted and r.id <> rid;
    v_wait := taken + v_adults + v_children > link.capacity;
    if not v_wait and not (p_response is not null and prior.attending and not prior.waitlisted) then
      v_wait := exists (select 1 from public.event_rsvp_responses r
        where r.event_id = link.event_id and r.attending and r.waitlisted and r.id <> rid
          and (p_response is null or (r.created_at, r.id) < (prior.created_at, prior.id)));
    end if;
  end if;

  if main is null then
    main := gen_random_uuid();
    insert into public.guests(id, event_id, name, guest_type, rsvp_received, attending, allergies_intolerances, notes, ceremony_rsvp, menu_preferences)
    values (main, link.event_id, v_name, 'common', not v_wait, v_attending and not v_wait, v_dietary, case when v_wait then wait_note else '' end,
      case when ceremony then case when v_ceremony then 'yes' else 'no' end end,
      case when ceremony then array[case when v_attending then 'adult' else 'none' end] end);
  else
    update public.guests set rsvp_received = not v_wait, attending = v_attending and not v_wait, allergies_intolerances = v_dietary,
      notes = case when v_wait and coalesce(notes, '') = '' then wait_note when not v_wait and notes = wait_note then '' else notes end,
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
    values (extra, link.event_id, left(v_name, 110) || ' +' || i, 'common', not v_wait, not v_wait, '', case when v_wait then wait_note else '' end,
      case when ceremony then case when v_ceremony then 'yes' else 'no' end end,
      case when ceremony then array[case when i > greatest(v_adults - 1, 0) then 'child' else 'adult' end] end);
    ids := ids || extra;
  end loop;

  insert into public.event_rsvp_responses(id, event_id, edit_hash, name, attending, ceremony_attending, adults, children, dietary, message, guest_ids, waitlisted, created_at)
  -- clock_timestamp: the arrival order must hold even for replies saved in the same transaction.
  values (rid, link.event_id, p_edit_hash, v_name, v_attending, v_ceremony, v_adults, case when v_attending then v_children else 0 end, v_dietary, v_message, ids, v_wait, clock_timestamp())
  on conflict (id) do update set name = excluded.name, attending = excluded.attending, ceremony_attending = excluded.ceremony_attending,
    adults = excluded.adults, children = excluded.children, dietary = excluded.dietary, message = excluded.message,
    guest_ids = excluded.guest_ids, waitlisted = excluded.waitlisted, updated_at = now();

  if v_wait then v_position := public.event_rsvp_waitlist_position(link.event_id, rid); end if;

  return jsonb_build_object('responseId', rid, 'attending', v_attending, 'adults', v_adults,
    'children', case when v_attending then v_children else 0 end, 'ceremonyAttending', v_ceremony,
    'waitlisted', v_wait, 'position', v_position);
end;
$$;

revoke all on function public.submit_event_rsvp(text, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.submit_event_rsvp(text, uuid, text, jsonb) to service_role;

-- The organiser lets a waiting reply in (even beyond the seats: their choice). Guest rows become confirmed.
create or replace function public.admit_event_rsvp_waitlist(p_event_id uuid, p_response uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  wait_note constant text := 'Lista d''attesa';
  reply public.event_rsvp_responses%rowtype;
begin
  -- Same lock as submit_event_rsvp, so a reply and an admission never cross.
  perform 1 from public.event_rsvp_links where event_id = p_event_id for update;
  select * into reply from public.event_rsvp_responses where id = p_response and event_id = p_event_id for update;
  if not found or not reply.waitlisted or not reply.attending then
    raise exception 'RSVP_NOT_WAITING' using errcode = '22023';
  end if;
  update public.event_rsvp_responses set waitlisted = false, updated_at = now() where id = reply.id;
  update public.guests set rsvp_received = true, attending = true,
    notes = case when notes = wait_note then '' else notes end
  where event_id = p_event_id and id = any(reply.guest_ids);
  return jsonb_build_object('responseId', reply.id, 'waitlisted', false);
end;
$$;

revoke all on function public.admit_event_rsvp_waitlist(uuid, uuid) from public, anon, authenticated;
grant execute on function public.admit_event_rsvp_waitlist(uuid, uuid) to service_role;

comment on column public.event_rsvp_links.capacity is
  'Seats (people) for online replies; null = no limit. Beyond it new replies wait.';
comment on column public.event_rsvp_responses.waitlisted is
  'True while the reply waits for a seat; the organiser admits it.';
