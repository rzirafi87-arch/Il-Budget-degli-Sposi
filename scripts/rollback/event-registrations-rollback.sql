-- Rollback of 20261230140000_organized_events_days_volunteers_registrations.sql. Safe to run twice.
-- Drops the registration functions and tables (sign-ups are lost), then restores the previous
-- details validator. Plans that already contain "days" or "volunteers" must have them removed
-- first, or the next save of that plan is rejected.
begin;
drop function if exists public.set_event_registration_checkin(text, uuid, text, boolean);
drop function if exists public.submit_event_registration(text, jsonb);
drop function if exists private.event_registration_days(uuid);
drop table if exists public.event_registrations;
drop table if exists public.event_registration_links;
commit;
\ir ../../supabase/migrations/20261229090000_organized_events_income.sql
