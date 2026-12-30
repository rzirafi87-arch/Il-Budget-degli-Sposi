-- Rollback of 20261230160000_catalog_showcase_photos.sql. Safe to run twice.
-- Removes the carousel photos table and reader. Storage forbids SQL deletes: empty and delete the
-- 'catalog-showcase' bucket with the Storage API or the dashboard (the files are only advertising photos).
drop function if exists public.catalog_showcase(text,text[],text,text,integer);
drop table if exists public.catalog_showcase_photos;
drop function if exists private.enforce_catalog_showcase_cap();
