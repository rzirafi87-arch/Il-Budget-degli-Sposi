-- Rollback of supabase/migrations/20261230150000_honeymoon_plans.sql.
-- Deletes every saved honeymoon plan: export the table first if the data matters.
drop table if exists public.honeymoon_plans;
