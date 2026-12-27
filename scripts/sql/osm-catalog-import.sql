-- Loads the OpenStreetMap datasets (data/osm-20261227) from private.osm_import_raw into the catalog.
-- Insert-only: existing rows are never changed (on conflict do nothing).
-- OSM rows are capped below VERIFIED: open data is "PROBABLE" or "TO_CHECK" until someone checks it.
-- Run only on the preview database unless Rocco explicitly approves Production.
create or replace function pg_temp.osm_province(value text) returns text language sql immutable as $$
  select coalesce(trim(regexp_replace(coalesce(value, ''),
    '^(provincia autonoma di |provincia di |provincia del |provincia della |provincia dell''|città metropolitana di |libero consorzio comunale di |provincia regionale di )', '', 'i')), '')
$$;
create or replace function pg_temp.osm_score(r jsonb) returns smallint language sql immutable as $$
  select least(75, 30 + 15 + 10
    + case when coalesce(r->>'address_line', '') <> '' and coalesce(r->>'city', '') <> '' then 10 else 0 end
    + case when r->>'latitude' is not null and r->>'longitude' is not null then 10 else 0 end
    + case when coalesce(r->>'phone', r->>'website', '') <> '' then 5 else 0 end)::smallint
$$;

insert into public.churches(name, region, province, city, address_line, postal_code, country_code, latitude, longitude, phone, email, website,
  place_type, religion, denomination, subtype, church_type, source, source_url, external_id, last_verified_at, confidence_score, verification_status)
select r->>'name', r->>'region', pg_temp.osm_province(r->>'province'), r->>'city', r->>'address_line', r->>'postal_code', 'IT',
  (r->>'latitude')::numeric(9,6), (r->>'longitude')::numeric(9,6), r->>'phone', lower(r->>'email'), r->>'website',
  r->>'place_type', r->>'religion', r->>'denomination', r->>'subtype', r->>'denomination', 'openstreetmap', r->>'source_url', r->>'external_id',
  (r->>'last_verified_at')::timestamptz, pg_temp.osm_score(r), case when pg_temp.osm_score(r) >= 55 then 'PROBABLE' else 'TO_CHECK' end
from private.osm_import_raw, jsonb_array_elements(payload->'records') r
where entity = 'church' and coalesce(r->>'subtype', '') not in ('wayside_shrine', 'wayside_cross') and coalesce(trim(r->>'name'), '') <> '' and coalesce(trim(r->>'city'), '') <> '' and public.normalize_catalog_text(r->>'name') is not null
on conflict do nothing;

insert into public.locations(name, region, province, city, address_line, postal_code, country_code, latitude, longitude, phone, email, website,
  venue_type, location_type, subtype, capacity_max, source, source_url, external_id, last_verified_at, confidence_score, verification_status)
select r->>'name', r->>'region', pg_temp.osm_province(r->>'province'), r->>'city', r->>'address_line', r->>'postal_code', 'IT',
  (r->>'latitude')::numeric(9,6), (r->>'longitude')::numeric(9,6), r->>'phone', lower(r->>'email'), r->>'website',
  r->>'venue_type', r->>'venue_type', r->>'subtype', (r->>'capacity_max')::int, 'openstreetmap', r->>'source_url', r->>'external_id',
  (r->>'last_verified_at')::timestamptz, pg_temp.osm_score(r), case when pg_temp.osm_score(r) >= 55 then 'PROBABLE' else 'TO_CHECK' end
from private.osm_import_raw, jsonb_array_elements(payload->'records') r
where entity = 'location' and coalesce(trim(r->>'name'), '') <> '' and coalesce(trim(r->>'city'), '') <> '' and public.normalize_catalog_text(r->>'name') is not null
on conflict do nothing;

insert into public.suppliers(name, region, province, city, address_line, postal_code, country_code, latitude, longitude, phone, email, website,
  category, subcategory, source, source_url, external_id, last_verified_at, confidence_score, verification_status)
select r->>'name', r->>'region', pg_temp.osm_province(r->>'province'), r->>'city', r->>'address_line', r->>'postal_code', 'it',
  (r->>'latitude')::numeric(9,6), (r->>'longitude')::numeric(9,6), r->>'phone', lower(r->>'email'), r->>'website',
  r->>'category', r->>'subcategory', 'openstreetmap', r->>'source_url', r->>'external_id',
  (r->>'last_verified_at')::timestamptz, pg_temp.osm_score(r), case when pg_temp.osm_score(r) >= 55 then 'PROBABLE' else 'TO_CHECK' end
from private.osm_import_raw, jsonb_array_elements(payload->'records') r
where entity = 'supplier' and coalesce(trim(r->>'name'), '') <> '' and coalesce(trim(r->>'city'), '') <> '' and public.normalize_catalog_text(r->>'name') is not null
on conflict do nothing;
