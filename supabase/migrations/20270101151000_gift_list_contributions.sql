-- Collection (colletta) on a gift of the gift list, for the events that use the gift list page
-- (wedding, baptism, eighteenth). Each row is one person's share: name, amount and whether it
-- was already handed over. Informational only: the app never collects or sends money, and no
-- bank details, payment links or contacts are stored.
-- Rollback: scripts/rollback/gift-list-contributions-rollback.sql

create table if not exists public.gift_list_contributions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  gift_id uuid not null references public.gift_list_items(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 120 and name !~ '[\x01-\x1F\x7F]'),
  amount numeric(12,2) not null check (amount > 0 and amount <= 99999999.99),
  paid boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists gift_list_contributions_gift_idx
  on public.gift_list_contributions(event_id, gift_id, created_at, id);
create index if not exists gift_list_contributions_gift_fk_idx
  on public.gift_list_contributions(gift_id);

-- The gift must belong to the same event, and one gift holds at most 100 shares.
create or replace function private.gift_list_contribution_guard()
returns trigger language plpgsql set search_path='' as $$
begin
  if not exists (select 1 from public.gift_list_items g where g.id = new.gift_id and g.event_id = new.event_id) then
    raise exception 'GIFT_NOT_IN_EVENT' using errcode = '23503';
  end if;
  if tg_op = 'INSERT' and (select count(*) from public.gift_list_contributions c where c.gift_id = new.gift_id) >= 100 then
    raise exception 'GIFT_CONTRIBUTIONS_LIMIT' using errcode = '23514';
  end if;
  new.updated_at := now();
  return new;
end $$;
revoke all on function private.gift_list_contribution_guard() from public, anon, authenticated;

drop trigger if exists gift_list_contributions_guard on public.gift_list_contributions;
create trigger gift_list_contributions_guard
before insert or update on public.gift_list_contributions
for each row execute function private.gift_list_contribution_guard();

-- Reached only through the server API (service role), which checks access to the event.
alter table public.gift_list_contributions enable row level security;
revoke all on table public.gift_list_contributions from public, anon, authenticated;
grant all on table public.gift_list_contributions to service_role;

comment on table public.gift_list_contributions is
  'Informational shares of a group gift (colletta). No money movement, no payment data.';
