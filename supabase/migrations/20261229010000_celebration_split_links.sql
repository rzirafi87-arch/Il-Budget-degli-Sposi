-- Group link for shared expenses (Rocco, 29 December 2026: "invito di gruppo"). The organiser
-- creates one link per celebration; friends who open it see and update only the shared expenses
-- (plan details "split"), without an account, like a shared expense list. Saving goes through the
-- server routes with the service role and public.save_celebration_party_plan, so the existing
-- validator and revision checks apply. No payments go through the app.
-- Additive only: one new table. No existing row is touched.
-- Rollback: drop table public.celebration_split_links.

create table if not exists public.celebration_split_links (
  event_id uuid primary key references public.events(id) on delete cascade,
  token text not null unique check (token ~ '^[A-Za-z0-9_-]{40,64}$'),
  enabled boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.celebration_split_links enable row level security;
-- No direct client access: the token is a capability served only by the server routes.
revoke all on table public.celebration_split_links from public, anon, authenticated;
grant all on table public.celebration_split_links to service_role;

comment on table public.celebration_split_links is
  'One shared-expenses link per celebration. The token is a capability: served only by server routes.';
