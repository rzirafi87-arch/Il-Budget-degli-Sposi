-- Rollback of 20261230160000_catalog_showcase_photos.sql. Safe to run twice.
-- Removes the carousel photos table and reader. Files in the 'catalog-showcase' bucket must be
-- emptied from Storage first (dashboard or API); the bucket row is removed only when empty.
drop function if exists public.catalog_showcase(text,text[],text,text,integer);
drop table if exists public.catalog_showcase_photos;
drop function if exists private.enforce_catalog_showcase_cap();
delete from storage.buckets b where b.id = 'catalog-showcase'
  and not exists (select 1 from storage.objects o where o.bucket_id = b.id);
