-- Wedding logistics (Rocco, 1 January 2027: "Bus e navette, scadenziario del matrimonio").
-- One row per event with two JSON documents, each validated by its API before saving:
--   shuttles:  guest buses and shuttles (runs, stops with times, seats, who rides where),
--              see src/features/logistics/shuttles.ts and /api/my/logistics/shuttles
--   deadlines: the wedding schedule (items done, own deadlines, rite, diocese),
--              see src/features/logistics/deadlines.ts and /api/my/logistics/deadlines
-- It stores no payment data: transport costs go to the wedding budget as ordinary expenses.
-- Additive and re-runnable: no existing table, column or row is changed.
-- Rollback: scripts/rollback/event-logistics-rollback.sql

create table if not exists public.event_logistics (
  event_id uuid primary key references public.events(id) on delete cascade,
  shuttles jsonb not null default '{}'::jsonb
    check (jsonb_typeof(shuttles) = 'object' and octet_length(shuttles::text) <= 120000),
  deadlines jsonb not null default '{}'::jsonb
    check (jsonb_typeof(deadlines) = 'object' and octet_length(deadlines::text) <= 60000),
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists update_event_logistics_updated_at on public.event_logistics;
create trigger update_event_logistics_updated_at
before update on public.event_logistics
for each row execute function public.update_updated_at_column();

alter table public.event_logistics enable row level security;

drop policy if exists event_logistics_select_event on public.event_logistics;
create policy event_logistics_select_event
  on public.event_logistics for select to authenticated
  using (public.can_access_event(event_id));

drop policy if exists event_logistics_insert_event on public.event_logistics;
create policy event_logistics_insert_event
  on public.event_logistics for insert to authenticated
  with check (public.can_access_event(event_id) and updated_by = (select auth.uid()));

drop policy if exists event_logistics_update_event on public.event_logistics;
create policy event_logistics_update_event
  on public.event_logistics for update to authenticated
  using (public.can_access_event(event_id))
  with check (public.can_access_event(event_id) and updated_by = (select auth.uid()));

drop policy if exists event_logistics_delete_event on public.event_logistics;
create policy event_logistics_delete_event
  on public.event_logistics for delete to authenticated
  using (public.can_access_event(event_id));

revoke all on table public.event_logistics from public, anon;
grant select, insert, update, delete on table public.event_logistics to authenticated;
grant all on table public.event_logistics to service_role;

comment on table public.event_logistics is
  'Event-scoped wedding logistics: guest shuttles and the deadline schedule. No money movement.';
