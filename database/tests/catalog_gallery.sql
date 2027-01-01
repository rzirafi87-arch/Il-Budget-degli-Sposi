-- Verifica di 20270101171000_catalog_gallery_media.sql (nessun dato lasciato).
begin;

insert into auth.users (id, email) values ('71000000-0000-4000-8000-000000000001', 'gallery-test@example.invalid');

-- Foto e video validi.
insert into public.catalog_gallery_media (entity_type, entity_id, owner_id, kind, object_path, mime_type, file_size)
values ('supplier', '71000000-0000-4000-8000-000000000002', '71000000-0000-4000-8000-000000000001', 'photo',
        'gallery/supplier/71000000-0000-4000-8000-000000000002/a.jpg', 'image/jpeg', 1000);
insert into public.catalog_gallery_media (entity_type, entity_id, owner_id, kind, video_provider, video_id)
values ('supplier', '71000000-0000-4000-8000-000000000002', '71000000-0000-4000-8000-000000000001', 'video', 'youtube', 'dQw4w9WgXcQ');

do $$
begin
  -- Una foto fuori dalla sua cartella viene rifiutata.
  begin
    insert into public.catalog_gallery_media (entity_type, entity_id, owner_id, kind, object_path, mime_type, file_size)
    values ('supplier', '71000000-0000-4000-8000-000000000002', '71000000-0000-4000-8000-000000000001', 'photo',
            'gallery/supplier/71000000-0000-4000-8000-000000000009/b.jpg', 'image/jpeg', 1000);
    raise exception 'photo outside its folder accepted';
  exception when check_violation then null;
  end;
  -- Un video con un id strano viene rifiutato.
  begin
    insert into public.catalog_gallery_media (entity_type, entity_id, owner_id, kind, video_provider, video_id)
    values ('supplier', '71000000-0000-4000-8000-000000000002', '71000000-0000-4000-8000-000000000001', 'video', 'youtube', 'x"><script>');
    raise exception 'bad video id accepted';
  exception when check_violation then null;
  end;
end $$;

-- Il server (service_role) inserisce davvero, trigger del tetto compreso.
set local role service_role;
insert into public.catalog_gallery_media (entity_type, entity_id, owner_id, kind, object_path, mime_type, file_size)
values ('supplier', '71000000-0000-4000-8000-000000000002', '71000000-0000-4000-8000-000000000001', 'photo',
        'gallery/supplier/71000000-0000-4000-8000-000000000002/service.jpg', 'image/jpeg', 1000);
reset role;

-- Un utente collegato (authenticated) non può scrivere direttamente.
set local role authenticated;
do $$
begin
  begin
    insert into public.catalog_gallery_media (entity_type, entity_id, owner_id, kind, video_provider, video_id)
    values ('supplier', '71000000-0000-4000-8000-000000000002', '71000000-0000-4000-8000-000000000001', 'video', 'youtube', 'abcdefghijk');
    raise exception 'authenticated insert accepted';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- Tetto video: 10 per scheda.
insert into public.catalog_gallery_media (entity_type, entity_id, owner_id, kind, video_provider, video_id)
select 'supplier', '71000000-0000-4000-8000-000000000002', '71000000-0000-4000-8000-000000000001', 'video', 'vimeo', (100000 + g)::text
from generate_series(1, 9) g;
do $$
begin
  begin
    insert into public.catalog_gallery_media (entity_type, entity_id, owner_id, kind, video_provider, video_id)
    values ('supplier', '71000000-0000-4000-8000-000000000002', '71000000-0000-4000-8000-000000000001', 'video', 'vimeo', '999999');
    raise exception 'video cap not enforced';
  exception when sqlstate '22023' then null;
  end;
  if has_table_privilege('anon', 'public.catalog_gallery_media', 'select')
     or has_table_privilege('authenticated', 'public.catalog_gallery_media', 'insert') then
    raise exception 'gallery table open to clients';
  end if;
end $$;

-- Cancellare l'utente toglie la sua galleria.
delete from auth.users where id = '71000000-0000-4000-8000-000000000001';
do $$
begin
  if exists (select 1 from public.catalog_gallery_media where owner_id = '71000000-0000-4000-8000-000000000001') then
    raise exception 'gallery rows survived account deletion';
  end if;
end $$;

rollback;
\echo 'catalog_gallery: OK'
