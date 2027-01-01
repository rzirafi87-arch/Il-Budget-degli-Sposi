-- Fix: since 20270101090000 no one could create an event.
--
-- The BEFORE INSERT trigger on public.events runs as the inserting role (service_role for the
-- server routes, authenticated for the browser). It calls private.currency_for_country(), on
-- which EXECUTE was revoked from every role except the owner, so every insert failed with
-- 42501 "permission denied for function currency_for_country" (HTTP 403 from the REST API).
--
-- The trigger function now runs as its owner (postgres). It only reads NEW.country and sets
-- NEW.currency, and keeps search_path = '', so no caller gains any other right.
-- Idempotent. Rollback: alter function private.events_currency_from_country() security invoker;

alter function private.events_currency_from_country() security definer;
alter function private.events_currency_from_country() set search_path = '';
revoke all on function private.events_currency_from_country() from public, anon, authenticated;
