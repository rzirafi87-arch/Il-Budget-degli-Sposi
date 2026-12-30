-- Rollback of 20261230150000_event_guest_updates.sql. Safe to run twice.
-- Removes the messages to guests and the date polls (with their votes). Guests and RSVP replies stay.
drop function if exists public.submit_event_date_vote(text, uuid, text, text, jsonb);
drop table if exists public.event_date_poll_votes;
drop table if exists public.event_date_polls;
drop table if exists public.event_announcements;
drop function if exists public.event_date_poll_options_valid(jsonb);
