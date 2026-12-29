-- Rollback of 20261229030000_event_rsvp_page.sql. Safe to run twice.
-- Guest rows created by online replies stay in the guest list (they are ordinary guests).
drop function if exists public.submit_event_rsvp(text, uuid, text, jsonb);
drop table if exists public.event_rsvp_responses;
drop table if exists public.event_rsvp_links;
