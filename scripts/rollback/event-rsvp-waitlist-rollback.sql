-- Rollback of 20270101094217_event_rsvp_waitlist.sql. Run with psql (uses \ir). Safe to run twice.
-- Replies waiting at rollback time keep their guest rows with the note "Lista d'attesa" (no reply yet):
-- the organiser can confirm them by hand from the guest list.
drop function if exists public.admit_event_rsvp_waitlist(uuid, uuid);
-- Restores submit_event_rsvp without the waiting list (the original file only uses create-if-not-exists and create or replace).
\ir ../../supabase/migrations/20261229030000_event_rsvp_page.sql
drop function if exists public.event_rsvp_waitlist_position(uuid, uuid);
drop index if exists public.event_rsvp_responses_waitlist_idx;
alter table public.event_rsvp_responses drop column if exists waitlisted;
alter table public.event_rsvp_links drop constraint if exists event_rsvp_links_capacity_check;
alter table public.event_rsvp_links drop column if exists capacity;
