-- Quote requests to suppliers and venues (market study phase 6, Rocco 29 December 2026).
-- The organiser writes one request per supplier or venue from the catalogue. The app only SAVES it:
-- nothing is e-mailed or messaged by the app. The organiser sends it from their own e-mail,
-- WhatsApp or phone, and can note the price received to compare quotes.
-- A supplier or venue that has a profile linked to an account (suppliers.user_id / locations.user_id)
-- sees the requests addressed to it in its dashboard and can reply there.
-- Additive only: one new table. All access goes through server routes with the service role;
-- off in Production until QUOTE_REQUESTS_PUBLIC=1 is set.
-- Rollback: scripts/rollback/quote-requests-rollback.sql (drops the table).

create table if not exists public.quote_requests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  target_kind text not null check (target_kind in ('supplier', 'location')),
  supplier_id uuid references public.suppliers(id) on delete set null,
  location_id uuid references public.locations(id) on delete set null,
  target_name text not null check (length(btrim(target_name)) between 1 and 200),
  occasion text not null default '' check (length(occasion) <= 160),
  event_date date,
  city text not null default '' check (length(city) <= 120),
  guests integer check (guests between 1 and 5000),
  budget numeric(12,2) check (budget >= 0 and budget <= 10000000),
  message text not null check (length(btrim(message)) between 1 and 2000),
  contact_name text not null default '' check (length(contact_name) <= 120),
  contact_email text not null default '' check (length(contact_email) <= 254),
  contact_phone text not null default '' check (length(contact_phone) <= 40),
  status text not null default 'saved' check (status in ('saved', 'sent', 'answered', 'declined', 'chosen')),
  quoted_amount numeric(12,2) check (quoted_amount >= 0 and quoted_amount <= 10000000),
  notes text not null default '' check (length(notes) <= 2000),
  supplier_reply text not null default '' check (length(supplier_reply) <= 2000),
  replied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint quote_requests_target_check check (
    (target_kind = 'supplier' and location_id is null) or (target_kind = 'location' and supplier_id is null)
  )
);

create index if not exists quote_requests_event_idx on public.quote_requests(event_id, created_at desc);
create index if not exists quote_requests_supplier_idx on public.quote_requests(supplier_id) where supplier_id is not null;
create index if not exists quote_requests_location_idx on public.quote_requests(location_id) where location_id is not null;

alter table public.quote_requests enable row level security;
revoke all on table public.quote_requests from public, anon, authenticated;
grant all on table public.quote_requests to service_role;

-- At most 300 requests per event, so a single account cannot fill the table.
create or replace function public.quote_requests_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.quote_requests where event_id = new.event_id) >= 300 then
    raise exception 'QUOTE_REQUEST_LIMIT' using errcode = '54000';
  end if;
  return new;
end;
$$;

drop trigger if exists quote_requests_limit on public.quote_requests;
create trigger quote_requests_limit before insert on public.quote_requests
  for each row execute function public.quote_requests_limit();

revoke all on function public.quote_requests_limit() from public, anon, authenticated;
