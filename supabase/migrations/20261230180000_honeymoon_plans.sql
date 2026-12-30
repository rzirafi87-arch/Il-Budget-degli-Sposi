-- Honeymoon planner (Matrimonio > Viaggio di nozze): one saved plan per event.
-- The plan is a JSON document (trip settings, stops, costs, document checklist)
-- validated by the API (src/features/honeymoon/model.ts). It stores no payment,
-- IBAN or guest money data: guest contributions stay in gift_list_items.
-- Additive and re-runnable: no existing table, column or row is changed.
-- Rollback: scripts/rollback/honeymoon-plans-rollback.sql

create table if not exists public.honeymoon_plans (
  event_id uuid primary key references public.events(id) on delete cascade,
  plan jsonb not null default '{}'::jsonb
    check (jsonb_typeof(plan) = 'object' and octet_length(plan::text) <= 60000),
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists update_honeymoon_plans_updated_at on public.honeymoon_plans;
create trigger update_honeymoon_plans_updated_at
before update on public.honeymoon_plans
for each row execute function public.update_updated_at_column();

alter table public.honeymoon_plans enable row level security;

drop policy if exists honeymoon_plans_select_event on public.honeymoon_plans;
create policy honeymoon_plans_select_event
  on public.honeymoon_plans for select to authenticated
  using (public.can_access_event(event_id));

drop policy if exists honeymoon_plans_insert_event on public.honeymoon_plans;
create policy honeymoon_plans_insert_event
  on public.honeymoon_plans for insert to authenticated
  with check (public.can_access_event(event_id) and updated_by = (select auth.uid()));

drop policy if exists honeymoon_plans_update_event on public.honeymoon_plans;
create policy honeymoon_plans_update_event
  on public.honeymoon_plans for update to authenticated
  using (public.can_access_event(event_id))
  with check (public.can_access_event(event_id) and updated_by = (select auth.uid()));

drop policy if exists honeymoon_plans_delete_event on public.honeymoon_plans;
create policy honeymoon_plans_delete_event
  on public.honeymoon_plans for delete to authenticated
  using (public.can_access_event(event_id));

revoke all on table public.honeymoon_plans from public, anon;
grant select, insert, update, delete on table public.honeymoon_plans to authenticated;
grant all on table public.honeymoon_plans to service_role;

comment on table public.honeymoon_plans is
  'Event-scoped honeymoon plan (stops, costs, documents). No money movement.';
