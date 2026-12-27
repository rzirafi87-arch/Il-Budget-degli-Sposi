-- Guest photos (Rocco, 27 December 2026): each event gets a private link where guests upload
-- their photos without an account. Photos start PRIVATE (only the event's owners see them);
-- the owners may later mark a photo PUBLIC (prepared for likes; nothing is shown publicly yet).
-- Additive only: two new tables and one new private Storage bucket. No existing row is touched.
-- All access goes through server routes with the service role; the app stays off in Production
-- until GUEST_PHOTOS_PUBLIC=1 is set.
-- Rollback: drop table public.event_photos, public.event_photo_links; delete the bucket
-- 'event-photos' after emptying it.

create table if not exists public.event_photo_links (
  event_id uuid primary key references public.events(id) on delete cascade,
  token text not null unique check (token ~ '^[A-Za-z0-9_-]{40,64}$'),
  enabled boolean not null default true,
  max_photos integer not null default 200 check (max_photos between 1 and 1000),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.event_photos (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  object_path text not null unique,
  uploader_name text check (uploader_name is null or length(btrim(uploader_name)) between 1 and 60),
  mime_type text not null check (mime_type in ('image/jpeg','image/png','image/webp')),
  file_size bigint not null check (file_size > 0 and file_size <= 5242880),
  visibility text not null default 'private' check (visibility in ('private','public')),
  created_at timestamptz not null default now(),
  constraint event_photos_object_path_event_prefix check (object_path like event_id::text || '/%')
);

create index if not exists event_photos_event_created_idx
  on public.event_photos(event_id, created_at desc, id);

-- Per-event cap, enforced in the database so parallel uploads cannot exceed it.
create or replace function private.enforce_event_photo_cap()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_max integer;
  v_count integer;
begin
  select max_photos into v_max from public.event_photo_links where event_id = new.event_id for update;
  if v_max is null then
    raise exception 'EVENT_PHOTO_LINK_MISSING' using errcode = '22023';
  end if;
  select count(*) into v_count from public.event_photos where event_id = new.event_id;
  if v_count >= v_max then
    raise exception 'EVENT_PHOTO_LIMIT_REACHED' using errcode = '22023';
  end if;
  return new;
end;
$$;

drop trigger if exists event_photos_cap on public.event_photos;
create trigger event_photos_cap before insert on public.event_photos
  for each row execute function private.enforce_event_photo_cap();

alter table public.event_photo_links enable row level security;
alter table public.event_photos enable row level security;

-- No direct client access: tokens and photo paths are served only by the server routes.
revoke all on table public.event_photo_links from public, anon, authenticated;
revoke all on table public.event_photos from public, anon, authenticated;
grant all on table public.event_photo_links to service_role;
grant all on table public.event_photos to service_role;
revoke all on function private.enforce_event_photo_cap() from public, anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-photos', 'event-photos', false, 5242880, array['image/jpeg','image/png','image/webp']::text[])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

comment on table public.event_photo_links is
  'One private guest-upload link per event. The token is a capability: served only by server routes.';
comment on table public.event_photos is
  'Guest photos for an event. Binary content lives in the private event-photos bucket; private by default.';
