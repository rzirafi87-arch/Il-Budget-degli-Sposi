revoke execute on function public.can_access_event(uuid) from public, anon;
grant execute on function public.can_access_event(uuid) to authenticated, service_role;