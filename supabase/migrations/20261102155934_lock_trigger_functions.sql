-- functions that only triggers use cannot be called from outside
revoke execute on function public.appointments_guard(), public.children_guard(), public.handle_new_user(), public.members_guard(),
  public.set_family_from_child(), public.sync_daily_activity(), public.touch_updated_at() from authenticated, anon, public;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
