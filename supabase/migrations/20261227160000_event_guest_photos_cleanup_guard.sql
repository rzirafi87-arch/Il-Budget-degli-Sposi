-- Guest photos follow-up: an event can be deleted only after its photos are gone, so no
-- photo file stays in Storage after its celebration is removed. The delete API removes the
-- photos first (src/lib/eventPhotoCleanup.ts); this guard refuses the delete otherwise.
-- Same pattern as private.guard_event_document_cascade (20261017094232).
-- Rollback: drop trigger event_photo_cascade_guard on public.events;
--           drop function private.guard_event_photo_cascade();

create or replace function private.guard_event_photo_cascade()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.event_photos p where p.event_id = old.id)
    or exists (select 1 from storage.objects o where o.bucket_id = 'event-photos'
      and split_part(o.name, '/', 1) = old.id::text)
  then
    raise exception using errcode = '55000', message = 'EVENT_PHOTO_CLEANUP_REQUIRED';
  end if;
  return old;
end;
$$;
revoke all on function private.guard_event_photo_cascade() from public, anon, authenticated, service_role;
drop trigger if exists event_photo_cascade_guard on public.events;
create trigger event_photo_cascade_guard before delete on public.events
for each row execute function private.guard_event_photo_cascade();
