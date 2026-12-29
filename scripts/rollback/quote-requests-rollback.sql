-- Rollback of 20261229120000_quote_requests.sql: removes saved quote requests.
drop trigger if exists quote_requests_limit on public.quote_requests;
drop table if exists public.quote_requests;
drop function if exists public.quote_requests_limit();
