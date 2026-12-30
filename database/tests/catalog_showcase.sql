-- Paid showcase carousel (20261230160000). Synthetic fixture only; rolled back at the end.
begin;
do $$
declare
  owner_plus uuid := '99302000-0000-4000-8000-000000000001';
  owner_base uuid := '99302000-0000-4000-8000-000000000002';
  plus uuid := '99302000-0000-4000-8000-000000000101';
  base uuid := '99302000-0000-4000-8000-000000000102';
  expired uuid := '99302000-0000-4000-8000-000000000103';
  milan uuid := '99302000-0000-4000-8000-000000000104';
  i integer; n integer;
begin
  -- Clients cannot read or write the table nor call the reader directly.
  if has_table_privilege('anon','public.catalog_showcase_photos','SELECT') or has_table_privilege('authenticated','public.catalog_showcase_photos','INSERT') then
    raise exception 'SHOWCASE_TABLE_OPEN'; end if;
  if has_function_privilege('anon','public.catalog_showcase(text,text[],text,text,integer)','EXECUTE')
   or has_function_privilege('authenticated','public.catalog_showcase(text,text[],text,text,integer)','EXECUTE') then
    raise exception 'SHOWCASE_FUNCTION_OPEN'; end if;
  if not exists (select 1 from storage.buckets where id = 'catalog-showcase' and public) then raise exception 'SHOWCASE_BUCKET_MISSING'; end if;

  insert into auth.users(id,email) values (owner_plus,'showcase-plus@example.invalid'),(owner_base,'showcase-base@example.invalid');
  insert into public.suppliers(id,name,category,region,province,city,country_code,source,external_id,verification_status,user_id,subscription_tier,subscription_expires_at) values
    (plus,'Foto Plus','photographer','Sicilia','AG','Agrigento','IT','manual','showcase-plus','TO_CHECK',owner_plus,'premium_plus',now()+interval '30 days'),
    (base,'Foto Base','photographer','Sicilia','PA','Palermo','IT','manual','showcase-base','TO_CHECK',owner_base,'base',now()+interval '30 days'),
    (expired,'Foto Scaduta','photographer','Sicilia','AG','Agrigento','IT','manual','showcase-expired','TO_CHECK',owner_base,'premium',now()-interval '1 day'),
    (milan,'Foto Milano','photographer','Lombardia','MI','Milano','IT','manual','showcase-milan','TO_CHECK',owner_base,'premium',now()+interval '30 days');

  for i in 1..5 loop
    insert into public.catalog_showcase_photos(entity_type,entity_id,owner_id,object_path,mime_type,file_size,sort_order)
    values ('supplier',plus,owner_plus,format('supplier/%s/p%s.jpg',plus,i),'image/jpeg',100,i);
  end loop;
  -- Sixth photo refused by the database cap.
  begin
    insert into public.catalog_showcase_photos(entity_type,entity_id,owner_id,object_path,mime_type,file_size)
    values ('supplier',plus,owner_plus,format('supplier/%s/p6.jpg',plus),'image/jpeg',100);
    raise exception 'SHOWCASE_CAP_NOT_ENFORCED';
  exception when invalid_parameter_value then null; end;
  -- A path outside the listing's folder is refused.
  begin
    insert into public.catalog_showcase_photos(entity_type,entity_id,owner_id,object_path,mime_type,file_size)
    values ('supplier',base,owner_base,'supplier/other/x.jpg','image/jpeg',100);
    raise exception 'SHOWCASE_PATH_NOT_CHECKED';
  exception when check_violation then null; end;
  -- Base has two photos stored (e.g. after a downgrade) but its plan shows only one.
  insert into public.catalog_showcase_photos(entity_type,entity_id,owner_id,object_path,mime_type,file_size,sort_order) values
    ('supplier',base,owner_base,format('supplier/%s/b1.jpg',base),'image/jpeg',100,0),
    ('supplier',base,owner_base,format('supplier/%s/b2.jpg',base),'image/jpeg',100,1),
    ('supplier',expired,owner_base,format('supplier/%s/e1.jpg',expired),'image/jpeg',100,0),
    ('supplier',milan,owner_base,format('supplier/%s/m1.jpg',milan),'image/jpeg',100,0);

  -- Zone Sicilia: Plus 5 + Base 1; expired and Milan are left out.
  select count(*) into n from public.catalog_showcase('supplier', array['photographer'], 'Sicilia', null, 40);
  if n <> 6 then raise exception 'SHOWCASE_REGION_COUNT %', n; end if;
  if exists (select 1 from public.catalog_showcase('supplier', array['photographer'], 'Sicilia', null, 40) where entity_id in (expired, milan)) then
    raise exception 'SHOWCASE_WRONG_LISTING'; end if;
  -- Province AG first, with zone_rank 2.
  if (select entity_id from public.catalog_showcase('supplier', array['Photographer'], 'sicilia', 'ag', 40) limit 1) <> plus then
    raise exception 'SHOWCASE_PROVINCE_ORDER'; end if;
  -- Another category: nothing.
  if exists (select 1 from public.catalog_showcase('supplier', array['florist'], 'Sicilia', null, 40)) then raise exception 'SHOWCASE_CATEGORY_LEAK'; end if;
  -- No zone given: the whole country (Plus 5 + Base 1 + Milan 1).
  select count(*) into n from public.catalog_showcase('supplier', array['photographer'], null, null, 40);
  if n <> 7 then raise exception 'SHOWCASE_NATIONAL_COUNT %', n; end if;
  -- Zone with no paid listing: nothing, the page keeps its own photos.
  if exists (select 1 from public.catalog_showcase('supplier', array['photographer'], 'Puglia', null, 40)) then raise exception 'SHOWCASE_EMPTY_ZONE'; end if;

  -- Deleting the owner removes the rows.
  delete from auth.users where id = owner_plus;
  if exists (select 1 from public.catalog_showcase_photos where owner_id = owner_plus) then raise exception 'SHOWCASE_OWNER_CASCADE'; end if;
end $$;
rollback;
