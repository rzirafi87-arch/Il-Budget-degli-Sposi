-- Removes the exact copies of the legacy supplier seed (inserted up to 3 times in Oct-Nov 2025),
-- requested by the owner on 2 Jan 2027. Only rows with source='legacy', no owner, identical to an
-- earlier row in every field except ids, timestamps and counters, and not referenced anywhere are
-- deleted; the earliest row of each group stays. OpenStreetMap rows are never touched.
-- Production on 2 Jan 2027: 194 rows in 115 groups, none referenced. The rows were exported before
-- the change (project files: pulizia-fornitori/copie-fornitori-cancellate-2027-01-02.json).
-- Guard: fails if it would delete more than 194 rows. Applying it twice deletes nothing.
do $migration$
declare ids uuid[]; deleted integer;
begin
  with s as (
    select x.id, x.inserted_at,
      to_jsonb(x) - array['id','inserted_at','updated_at','created_at','last_verified_at',
        'profile_views','contact_clicks','website_clicks','last_view_at'] as k
    from public.suppliers x
    where x.source = 'legacy' and x.user_id is null
  ), g as (
    select id, row_number() over (partition by k order by inserted_at, id) as rn from s
  )
  select coalesce(array_agg(g.id), array[]::uuid[]) into ids
  from g
  where g.rn > 1
    and not exists (select 1 from public.saved_suppliers r where r.supplier_id = g.id)
    and not exists (select 1 from public.quote_requests r where r.supplier_id = g.id)
    and not exists (select 1 from public.subscription_transactions r where r.supplier_id = g.id)
    and not exists (select 1 from public.analytics_events r where r.supplier_id = g.id)
    and not exists (select 1 from public.supplier_locations r where r.supplier_id = g.id);

  if cardinality(ids) > 194 then
    raise exception 'remove_legacy_supplier_copies: % rows selected, expected at most 194', cardinality(ids);
  end if;

  delete from public.suppliers where id = any(ids);
  get diagnostics deleted = row_count;
  raise notice 'remove_legacy_supplier_copies: % rows deleted', deleted;
end
$migration$;
