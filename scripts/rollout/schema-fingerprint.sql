-- Read-only fingerprint of the application schemas (public, private, storage buckets).
-- Same query runs on Production (read-only) and on the isolated rebuild; equal hashes mean equal structure.
with cols as (
  select 'col:' || table_schema || '.' || table_name || '.' || column_name || ':' || data_type || ':' || is_nullable || ':' || coalesce(column_default, '') as item
  from information_schema.columns where table_schema in ('public', 'private')
), funcs as (
  select 'fn:' || n.nspname || '.' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || '):' || md5(p.prosrc) || ':' || p.prosecdef || ':' || coalesce(array_to_string(p.proacl, ','), '') as item
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('public', 'private') and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
), pols as (
  select 'pol:' || schemaname || '.' || tablename || '.' || policyname || ':' || cmd || ':' || array_to_string(roles, ',') || ':' || md5(coalesce(qual, '') || '|' || coalesce(with_check, '')) as item
  from pg_policies where schemaname in ('public', 'private', 'storage')
), trg as (
  select 'trg:' || n.nspname || '.' || c.relname || '.' || t.tgname || ':' || md5(pg_get_triggerdef(t.oid)) as item
  from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace
  where not t.tgisinternal and n.nspname in ('public', 'private')
), idx as (
  select 'idx:' || schemaname || '.' || indexname || ':' || md5(indexdef) as item from pg_indexes where schemaname in ('public', 'private')
), grants as (
  select 'acl:' || n.nspname || '.' || c.relname || ':' || coalesce(array_to_string(c.relacl, ','), '') || ':' || c.relrowsecurity as item
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname in ('public', 'private') and c.relkind in ('r', 'v', 'm', 'p')
), buckets as (
  select 'bucket:' || id || ':' || public::text as item from storage.buckets
), allitems as (
  select item from cols union all select item from funcs union all select item from pols
  union all select item from trg union all select item from idx union all select item from grants union all select item from buckets
)
select split_part(item, ':', 1) as kind, count(*) as items, md5(string_agg(item, E'\n' order by item)) as hash
from allitems group by 1
union all
select 'ALL', count(*), md5(string_agg(item, E'\n' order by item)) from allitems
order by 1;
