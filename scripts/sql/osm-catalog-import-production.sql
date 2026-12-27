-- Production load of the OpenStreetMap catalog (data/osm-20261227, commit 40a9afa), as Rocco asked on 27 Dec 2026:
-- name only, nobody verified. Category/type and comune/province/region are kept so the rows can be searched;
-- address, postal code, coordinates, phone, email and website are left empty for the business to add.
-- Insert-only (on conflict do nothing); every row is source='openstreetmap', verification_status='TO_CHECK',
-- confidence_score=30, verified=false. Undo: delete from <table> where source='openstreetmap' and created_at >= <load time>.
-- Needs extensions.http for the duration of the load; the caller creates and drops it.
-- :sha, :church_md5, :location_md5, :supplier_md5 are substituted by the caller.
do $load$
declare
  base text := 'https://raw.githubusercontent.com/rzirafi87-arch/il-budget-degli-sposi/40a9afa489ee45efd314d4697f51ffa1e5d1e08f/data/osm-20261227/';
  ch jsonb; lo jsonb; su jsonb; body text;
  n_ch int; n_lo int; n_su int;
begin
  select content into body from extensions.http_get(base || 'church-italy-osm.json');
  if md5(body) <> '9a2015382c291f7005aa4c9b6c289d30' then raise exception 'church hash mismatch'; end if;
  ch := body::jsonb -> 'records';
  select content into body from extensions.http_get(base || 'location-italy-osm.json');
  if md5(body) <> 'effcf5cafc67b046cf7e7dd8844f6f9f' then raise exception 'location hash mismatch'; end if;
  lo := body::jsonb -> 'records';
  select content into body from extensions.http_get(base || 'supplier-italy-osm.json');
  if md5(body) <> 'b6b88dbc4228c0bb559d23fd0229377a' then raise exception 'supplier hash mismatch'; end if;
  su := body::jsonb -> 'records';

  insert into public.churches(name, region, province, city, country_code, place_type, religion, denomination, subtype, church_type,
    source, source_url, external_id, source_updated_at, confidence_score, verification_status, verified)
  select trim(r->>'name'), r->>'region',
    trim(regexp_replace(coalesce(r->>'province', ''), '^(provincia autonoma di |provincia di |provincia del |provincia della |provincia dell''|città metropolitana di |libero consorzio comunale di |provincia regionale di )', '', 'i')),
    r->>'city', 'IT', r->>'place_type', r->>'religion', r->>'denomination', r->>'subtype', r->>'denomination',
    'openstreetmap', r->>'source_url', r->>'external_id', (r->>'last_verified_at')::timestamptz, 30, 'TO_CHECK', false
  from jsonb_array_elements(ch) r
  where coalesce(r->>'subtype', '') not in ('wayside_shrine', 'wayside_cross') and coalesce(trim(r->>'name'), '') <> ''
    and coalesce(trim(r->>'city'), '') <> '' and public.normalize_catalog_text(r->>'name') is not null
  on conflict do nothing;
  get diagnostics n_ch = row_count;

  insert into public.locations(name, region, province, city, country_code, venue_type, location_type, subtype,
    source, source_url, external_id, source_updated_at, confidence_score, verification_status, verified)
  select trim(r->>'name'), r->>'region',
    trim(regexp_replace(coalesce(r->>'province', ''), '^(provincia autonoma di |provincia di |provincia del |provincia della |provincia dell''|città metropolitana di |libero consorzio comunale di |provincia regionale di )', '', 'i')),
    r->>'city', 'IT', r->>'venue_type', r->>'venue_type', r->>'subtype',
    'openstreetmap', r->>'source_url', r->>'external_id', (r->>'last_verified_at')::timestamptz, 30, 'TO_CHECK', false
  from jsonb_array_elements(lo) r
  where coalesce(trim(r->>'name'), '') <> '' and coalesce(trim(r->>'city'), '') <> '' and public.normalize_catalog_text(r->>'name') is not null
  on conflict do nothing;
  get diagnostics n_lo = row_count;

  insert into public.suppliers(name, region, province, city, country_code, category, subcategory,
    source, source_url, external_id, source_updated_at, confidence_score, verification_status, verified)
  select trim(r->>'name'), r->>'region',
    trim(regexp_replace(coalesce(r->>'province', ''), '^(provincia autonoma di |provincia di |provincia del |provincia della |provincia dell''|città metropolitana di |libero consorzio comunale di |provincia regionale di )', '', 'i')),
    r->>'city', 'it', r->>'category', r->>'subcategory',
    'openstreetmap', r->>'source_url', r->>'external_id', (r->>'last_verified_at')::timestamptz, 30, 'TO_CHECK', false
  from jsonb_array_elements(su) r
  where coalesce(trim(r->>'name'), '') <> '' and coalesce(trim(r->>'city'), '') <> '' and public.normalize_catalog_text(r->>'name') is not null
  on conflict do nothing;
  get diagnostics n_su = row_count;

  raise notice 'OSM_LOADED churches=% locations=% suppliers=%', n_ch, n_lo, n_su;
end $load$;
