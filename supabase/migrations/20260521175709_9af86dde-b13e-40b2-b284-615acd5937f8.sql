-- Trigger functions: never called directly via API
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.update_updated_at_column() from public, anon, authenticated;

-- has_role: only needed by RLS policies (runs as definer); deny direct API calls
revoke execute on function public.has_role(uuid, public.app_role) from public, anon, authenticated;