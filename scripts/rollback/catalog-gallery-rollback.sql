-- Rollback di 20270101100000_catalog_gallery_media.sql.
-- Prima togliere i file 'gallery/' dal bucket catalog-showcase con le API Storage.
drop table if exists public.catalog_gallery_media;
drop function if exists private.enforce_catalog_gallery_cap();
