-- Database rollback for the celebrations release (PR #107). NOT a migration: run by hand only
-- with the owner's explicit yes, after the code is rolled back to the previous deployment.
-- Removes what the nine release migrations added and restores the one function they replaced.
-- Data loss is limited to rows created by the new features: private celebration plans and
-- workspace versions/requests, eighteenth party plans and the ceremony reply column.
-- Expenses, guests and events written through the planner stay (they live in the canonical tables).
begin;
-- 20261215175000_celebration_workspace: triggers first, then tables and functions.
drop trigger if exists celebration_workspace_event on public.events;
do $$declare t text;begin
 foreach t in array array['expenses','guests','saved_suppliers','saved_locations','event_private_catalog_records'] loop
  execute format('drop trigger if exists celebration_workspace_change on public.%I',t);
 end loop;
end $$;
drop function if exists public.mutate_celebration_workspace(uuid,uuid,uuid,integer,jsonb);
drop function if exists public.read_celebration_workspace(uuid,uuid);
drop function if exists private.bump_celebration_workspace();
drop table if exists public.celebration_workspace_requests;
drop table if exists public.celebration_workspace_versions;
-- 20261215153635_celebration_preview_create and 20261129084925_celebration_party_plans.
drop function if exists public.create_celebration_preview(uuid,uuid,text,text,text,jsonb);
drop function if exists public.save_celebration_party_plan(uuid,uuid,integer,jsonb);
drop function if exists private.valid_celebration_party_plan(jsonb);
-- 20261227090000_celebration_event_details helpers.
drop function if exists private.valid_celebration_details(text,jsonb);
drop function if exists private.valid_celebration_day(jsonb);
drop function if exists private.valid_celebration_text(jsonb,integer,boolean);
drop function if exists private.valid_celebration_amount(jsonb);
drop table if exists public.celebration_party_plans;
-- 20261224090000_ceremony_guest_details.
alter table public.guests drop constraint if exists guests_ceremony_rsvp_check;
alter table public.guests drop column if exists ceremony_rsvp;
-- 20261125104656_eighteenth_partial_payments and 20261125102641_eighteenth_party_plan_revision.
drop function if exists public.record_eighteenth_payment(uuid,uuid,uuid,numeric,date,text);
drop function if exists public.save_eighteenth_party_plan(uuid,integer,jsonb);
drop table if exists public.eighteenth_party_plans;
-- 20261125100634_baptism_revision_parent_cascade_guard: restore the Production body (20261123131955).
create or replace function public.bump_baptism_revision()
returns trigger language plpgsql security definer set search_path='' as $$
declare eid uuid;
begin
 if TG_OP='UPDATE' and OLD.baptism_details is not null and (NEW.event_id<>OLD.event_id or NEW.baptism_details is null) then raise exception 'BAPTISM_ROW_IDENTITY_IMMUTABLE';end if;
 eid=case when TG_OP='DELETE' then OLD.event_id else NEW.event_id end;
 if (case when TG_OP='DELETE' then OLD.baptism_details else NEW.baptism_details end) is not null then
  perform 1 from public.events where id=eid for update;
  update public.baptism_family_plans set revision=revision+1,request_hash=null where event_id=eid;
 end if;
 return case when TG_OP='DELETE' then OLD else NEW end;
end $$;
revoke all on function public.bump_baptism_revision() from public,anon,authenticated;
-- The migration ledger rows must also go, or the next deploy will not re-apply a fixed version.
do $$begin
 if to_regclass('supabase_migrations.schema_migrations') is not null then
  delete from supabase_migrations.schema_migrations where version in
   ('20261125100634','20261125102641','20261125104656','20261129084925','20261215153635',
    '20261215175000','20261221090000','20261223190000','20261224090000');
 end if;
end $$;
commit;
