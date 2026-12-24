-- Read-only metadata inventory for the dedicated PR100 project.
-- Confirm qrfvnvixmbqtezrzjpeu in the connection/dashboard before running.
-- This does not certify migration parity or functional readiness.

SELECT current_database() AS database_name, current_user AS actor,
       count(*) FILTER (WHERE n.nspname = 'public') AS public_tables,
       count(*) FILTER (WHERE n.nspname = 'private') AS private_tables
FROM pg_catalog.pg_class c
JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
WHERE c.relkind IN ('r', 'p') AND n.nspname IN ('public', 'private');

WITH required(name) AS (
  VALUES ('public.events'), ('public.event_members'), ('public.expenses'),
         ('public.guests'), ('public.saved_suppliers'), ('public.saved_locations'),
         ('public.event_private_catalog_records'), ('public.suppliers'),
         ('public.locations'), ('public.celebration_party_plans'),
         ('public.celebration_workspace_versions'),
         ('public.celebration_workspace_requests')
), resolved AS (
  SELECT name, to_regclass(name) AS object_id FROM required
)
SELECT r.name, r.object_id IS NOT NULL AS present,
       c.relrowsecurity AS rls_enabled,
       has_table_privilege('anon', c.oid, 'SELECT') AS anon_select,
       has_table_privilege('authenticated', c.oid, 'SELECT') AS authenticated_select,
       has_table_privilege('service_role', c.oid, 'SELECT') AS service_select
FROM resolved r
LEFT JOIN pg_catalog.pg_class c ON c.oid = r.object_id
ORDER BY r.name;

WITH required(signature) AS (
  VALUES ('public.save_celebration_party_plan(uuid,uuid,integer,jsonb)'),
         ('public.create_celebration_preview(uuid,uuid,text,text,text,jsonb)'),
         ('public.read_celebration_workspace(uuid,uuid)'),
         ('public.mutate_celebration_workspace(uuid,uuid,uuid,integer,jsonb)'),
         ('private.event_access_role_for_actor(uuid,uuid)')
), resolved AS (
  SELECT signature, to_regprocedure(signature) AS object_id FROM required
)
SELECT r.signature, r.object_id IS NOT NULL AS present,
       has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_execute,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated_execute,
       has_function_privilege('service_role', p.oid, 'EXECUTE') AS service_execute
FROM resolved r
LEFT JOIN pg_catalog.pg_proc p ON p.oid = r.object_id
ORDER BY r.signature;

-- Discover the existing ledger without guessing its name or reading statement payloads.
SELECT n.nspname AS schema_name, c.relname AS relation_name
FROM pg_catalog.pg_class c
JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
WHERE c.relkind IN ('r', 'p')
  AND n.nspname IN ('public', 'private', 'supabase_migrations')
  AND (n.nspname = 'supabase_migrations'
       OR c.relname ~* '(migration|baseline|bootstrap|pr100)')
ORDER BY n.nspname, c.relname;
