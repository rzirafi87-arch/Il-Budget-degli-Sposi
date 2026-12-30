-- Likes on public guest photos (Rocco, 27 December 2026: "solo utenti registrati").
-- One like per registered user per photo, only while the photo is public. Prepared for the
-- Christmas 2027 contest: counts are tied to accounts, so they can be audited.
-- Additive only: one new table and one trigger. Access only through server routes.
-- Rollback: drop table public.event_photo_likes; drop function private.guard_event_photo_like();

create table if not exists public.event_photo_likes (
  photo_id uuid not null references public.event_photos(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (photo_id, user_id)
);

create index if not exists event_photo_likes_user_idx on public.event_photo_likes(user_id, created_at desc);

create or replace function private.guard_event_photo_like()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.event_photos p where p.id = new.photo_id and p.visibility = 'public') then
    raise exception using errcode = '22023', message = 'EVENT_PHOTO_NOT_PUBLIC';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_event_photo_like() from public, anon, authenticated, service_role;
drop trigger if exists event_photo_like_public_only on public.event_photo_likes;
create trigger event_photo_like_public_only before insert on public.event_photo_likes
for each row execute function private.guard_event_photo_like();

alter table public.event_photo_likes enable row level security;
revoke all on table public.event_photo_likes from public, anon, authenticated;
grant all on table public.event_photo_likes to service_role;

comment on table public.event_photo_likes is
  'One like per registered user per public guest photo. Served only by server routes.';
