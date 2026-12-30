-- Paid showcase carousel (Rocco, 30 December 2026): the photo carousel at the top of every catalog
-- page (location, churches, photographers, florists, ...) shows the photos uploaded by listings with an
-- ACTIVE paid subscription. Only listings in the zone of the search appear; a higher plan shows more
-- photos, so it passes more often. Every slide is labelled "In evidenza" by the page.
-- With no paid listing in the zone the page keeps its usual photos.
-- Additive only: one new table, one read function, one public Storage bucket. No existing row is touched.
-- All writes go through server routes with the service role.
-- Rollback: drop function public.catalog_showcase(text,text[],text,text,integer);
-- drop table public.catalog_showcase_photos; empty and delete the bucket 'catalog-showcase' with the Storage API.

create table if not exists public.catalog_showcase_photos (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('supplier','location','church')),
  entity_id uuid not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  object_path text not null unique,
  mime_type text not null check (mime_type in ('image/jpeg','image/png','image/webp')),
  file_size bigint not null check (file_size > 0 and file_size <= 5242880),
  caption text check (caption is null or length(btrim(caption)) between 1 and 80),
  sort_order smallint not null default 0 check (sort_order between 0 and 99),
  created_at timestamptz not null default now(),
  constraint catalog_showcase_photos_path_prefix check (object_path like entity_type || '/' || entity_id::text || '/%')
);

create index if not exists catalog_showcase_photos_entity_idx
  on public.catalog_showcase_photos(entity_type, entity_id, sort_order, created_at);
create index if not exists catalog_showcase_photos_owner_idx
  on public.catalog_showcase_photos(owner_id);

-- Hard cap per listing, enforced in the database so parallel uploads cannot exceed it.
-- The plan limit (Base 1, Premium 3, Premium Plus 5) is applied by the server route and by the reader.
create or replace function private.enforce_catalog_showcase_cap()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.entity_type || ':' || new.entity_id::text, 0));
  select count(*) into v_count from public.catalog_showcase_photos
    where entity_type = new.entity_type and entity_id = new.entity_id;
  if v_count >= 5 then
    raise exception 'SHOWCASE_PHOTO_LIMIT_REACHED' using errcode = '22023';
  end if;
  return new;
end;
$$;

drop trigger if exists catalog_showcase_photos_cap on public.catalog_showcase_photos;
create trigger catalog_showcase_photos_cap before insert on public.catalog_showcase_photos
  for each row execute function private.enforce_catalog_showcase_cap();

alter table public.catalog_showcase_photos enable row level security;
revoke all on table public.catalog_showcase_photos from public, anon, authenticated;
grant all on table public.catalog_showcase_photos to service_role;
revoke all on function private.enforce_catalog_showcase_cap() from public, anon, authenticated;

-- Photos of listings with an active paid plan, for one catalog page and one zone.
-- zone_rank: 2 = same province, 1 = same region, 0 = elsewhere (only returned when no zone is given).
create or replace function public.catalog_showcase(
  p_entity_type text,
  p_categories text[] default null,
  p_region text default null,
  p_province text default null,
  p_limit integer default 40
)
returns table (
  photo_id uuid,
  object_path text,
  caption text,
  entity_type text,
  entity_id uuid,
  name text,
  city text,
  province text,
  region text,
  website text,
  tier_rank integer,
  zone_rank integer,
  photo_rank integer
)
language sql
stable
security invoker
set search_path = public, pg_temp
as $$
  with listing as (
    select 'supplier'::text entity_type, s.id, s.name, s.category, s.city, s.province, s.region,
      coalesce(s.website, s.instagram_url, s.facebook_url) website, s.subscription_tier tier, s.subscription_expires_at expires
    from public.suppliers s where p_entity_type = 'supplier'
    union all
    select 'location', l.id, l.name, l.venue_type, l.city, l.province, l.region,
      coalesce(l.website, l.instagram_url, l.facebook_url), l.subscription_tier, l.subscription_expires_at
    from public.locations l where p_entity_type = 'location'
    union all
    select 'church', c.id, c.name, c.place_type, c.city, c.province, c.region,
      c.website, c.subscription_tier, c.subscription_expires_at
    from public.churches c where p_entity_type = 'church'
  ), paid as (
    select l.*,
      case l.tier when 'premium_plus' then 3 when 'premium' then 2 when 'base' then 1 else 0 end tier_rank,
      case
        when nullif(btrim(p_province), '') is not null and lower(l.province) = lower(btrim(p_province)) then 2
        when nullif(btrim(p_region), '') is not null and lower(l.region) = lower(btrim(p_region)) then 1
        else 0
      end zone_rank
    from listing l
    where l.expires > now() and l.tier in ('base','premium','premium_plus')
      and (p_categories is null or lower(l.category) = any (select lower(x) from unnest(p_categories) x))
  ), ranked as (
    select p.*, ph.id photo_id, ph.object_path, ph.caption,
      row_number() over (partition by ph.entity_id order by ph.sort_order, ph.created_at, ph.id)::integer photo_rank
    from paid p
    join public.catalog_showcase_photos ph on ph.entity_type = p.entity_type and ph.entity_id = p.id
    where (nullif(btrim(p_province), '') is null and nullif(btrim(p_region), '') is null) or p.zone_rank > 0
  )
  select r.photo_id, r.object_path, r.caption, r.entity_type, r.id, r.name, r.city, r.province, r.region,
    r.website, r.tier_rank, r.zone_rank, r.photo_rank
  from ranked r
  where r.photo_rank <= case r.tier_rank when 3 then 5 when 2 then 3 else 1 end
  order by r.zone_rank desc, r.tier_rank desc, r.photo_rank, r.id
  limit least(greatest(coalesce(p_limit, 40), 1), 60)
$$;

revoke all on function public.catalog_showcase(text,text[],text,text,integer) from public, anon, authenticated;
grant execute on function public.catalog_showcase(text,text[],text,text,integer) to service_role;

-- Showcase photos are advertising shown to everyone: a public bucket, written only by the server.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('catalog-showcase', 'catalog-showcase', true, 5242880, array['image/jpeg','image/png','image/webp']::text[])
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

comment on table public.catalog_showcase_photos is
  'Photos that listings with an active paid plan show in the catalog carousel (labelled "In evidenza"). Files in the public catalog-showcase bucket.';
comment on function public.catalog_showcase is
  'Showcase carousel: photos of active paid listings for a catalog page, limited to the zone when one is given. Plan limit per listing: Base 1, Premium 3, Premium Plus 5.';
