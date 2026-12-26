-- Deterministic description of the app schemas, used to prove the rollback returns to the
-- Production schema. Prints one sorted line per object; compare two outputs with diff.
select line from (
 select 'table '||table_schema||'.'||table_name||'.'||column_name||' '||data_type||' '||is_nullable||' '||coalesce(column_default,'') as line
 from information_schema.columns where table_schema in ('public','private')
 union all
 select 'function '||n.nspname||'.'||p.proname||'('||pg_get_function_identity_arguments(p.oid)||') '||md5(p.prosrc)||' '||p.prosecdef||' '||coalesce(array_to_string(p.proacl,','),'')
 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','private')
 union all
 select 'constraint '||conrelid::regclass||' '||conname||' '||pg_get_constraintdef(oid)
 from pg_constraint where connamespace in ('public'::regnamespace,'private'::regnamespace)
 union all
 select 'trigger '||tgrelid::regclass||' '||tgname||' '||pg_get_triggerdef(oid)
 from pg_trigger where not tgisinternal and tgrelid::regclass::text not like 'auth.%' and tgrelid::regclass::text not like 'storage.%'
 union all
 select 'policy '||schemaname||'.'||tablename||' '||policyname||' '||cmd||' '||coalesce(qual,'')||' '||coalesce(with_check,'')
 from pg_policies where schemaname in ('public','private')
 union all
 select 'grant '||table_schema||'.'||table_name||' '||grantee||' '||privilege_type
 from information_schema.role_table_grants where table_schema in ('public','private')
 union all
 select 'index '||schemaname||'.'||indexname||' '||indexdef from pg_indexes where schemaname in ('public','private')
) x order by line;
