-- Galleria delle schede a pagamento (Rocco, 1 gennaio 2027): dal pannello il fornitore (o la location,
-- o il luogo di culto) aggiunge foto e video della propria attività; più alto il piano, più foto e video.
-- Foto: file nel bucket pubblico 'catalog-showcase' sotto 'gallery/'. Video: solo link YouTube/Vimeo
-- (nessun file video salvato). Limiti per piano applicati dal server:
-- Base 5 foto / 1 video, Premium 10 / 3, Premium Plus 40 / 10. Il database fissa il tetto massimo.
-- Solo aggiunte: una tabella nuova, nessuna riga esistente toccata. Scritture solo dal server (service role).
-- Rollback: scripts/rollback/catalog-gallery-rollback.sql (i file 'gallery/' vanno tolti con le API Storage).

create table if not exists public.catalog_gallery_media (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('supplier','location','church')),
  entity_id uuid not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('photo','video')),
  object_path text unique,
  mime_type text check (mime_type is null or mime_type in ('image/jpeg','image/png','image/webp')),
  file_size bigint check (file_size is null or (file_size > 0 and file_size <= 5242880)),
  video_provider text check (video_provider is null or video_provider in ('youtube','vimeo')),
  video_id text check (video_id is null or video_id ~ '^[A-Za-z0-9_-]{6,20}$'),
  caption text check (caption is null or length(btrim(caption)) between 1 and 80),
  sort_order smallint not null default 0 check (sort_order between 0 and 99),
  created_at timestamptz not null default now(),
  constraint catalog_gallery_media_shape check (
    (kind = 'photo' and object_path is not null and mime_type is not null and file_size is not null
      and video_provider is null and video_id is null
      and object_path like 'gallery/' || entity_type || '/' || entity_id::text || '/%')
    or
    (kind = 'video' and object_path is null and mime_type is null and file_size is null
      and video_provider is not null and video_id is not null)
  )
);

create index if not exists catalog_gallery_media_entity_idx
  on public.catalog_gallery_media(entity_type, entity_id, kind, sort_order, created_at);
create index if not exists catalog_gallery_media_owner_idx
  on public.catalog_gallery_media(owner_id);

create or replace function private.enforce_catalog_gallery_cap()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('gallery:' || new.entity_type || ':' || new.entity_id::text, 0));
  select count(*) into v_count from public.catalog_gallery_media
    where entity_type = new.entity_type and entity_id = new.entity_id and kind = new.kind;
  if v_count >= (case new.kind when 'photo' then 40 else 10 end) then
    raise exception 'GALLERY_LIMIT_REACHED' using errcode = '22023';
  end if;
  return new;
end;
$$;

drop trigger if exists catalog_gallery_media_cap on public.catalog_gallery_media;
create trigger catalog_gallery_media_cap before insert on public.catalog_gallery_media
  for each row execute function private.enforce_catalog_gallery_cap();

alter table public.catalog_gallery_media enable row level security;
revoke all on table public.catalog_gallery_media from public, anon, authenticated;
grant all on table public.catalog_gallery_media to service_role;
revoke all on function private.enforce_catalog_gallery_cap() from public, anon, authenticated;

comment on table public.catalog_gallery_media is
  'Gallery of a paid listing: photos (public catalog-showcase bucket, gallery/ prefix) and YouTube/Vimeo video links. Plan limits applied by the server.';
