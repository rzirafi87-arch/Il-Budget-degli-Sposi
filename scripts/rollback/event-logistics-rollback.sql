-- Rollback of supabase/migrations/20270101160000_event_logistics.sql.
-- Deletes every saved shuttle plan and wedding schedule: export the table first if the data matters.
drop table if exists public.event_logistics;
