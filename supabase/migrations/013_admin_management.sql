-- ============================================================================
-- SobatQuran Admin v1 — server-authorized admin management (ADDITIVE)
-- File: supabase/migrations/013_admin_management.sql
--
-- Why this migration is required:
--   * RLS on public.profiles only allowed a user to read/update their own row,
--     so /admin/users could not list real users.
--   * public.prevent_role_escalation() blocked every role change unless the
--     JWT role was `service_role`. The app intentionally does not use a
--     service_role key in the client, so role changes need a narrow
--     SECURITY DEFINER RPC that re-checks admin privileges server-side.
--
-- This file does NOT touch Day-1/Day-2 tables beyond the two additive
-- policies/helpers below and never deletes user progress, attempts, XP or
-- answers.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. Let admins read all profiles (needed by /admin/users).
--    Own-row policy from 001 remains in place; policies are OR'ed.
-- ----------------------------------------------------------------------------
drop policy if exists "Admins can view all profiles" on public.profiles;
create policy "Admins can view all profiles" on public.profiles for select
  to authenticated using (public.is_admin());

-- ----------------------------------------------------------------------------
-- 2. Allow role changes only when they are performed inside the trusted
--    SECURITY DEFINER RPC below (transaction-local flag). Direct client
--    updates still fail the original `service_role` guard.
-- ----------------------------------------------------------------------------
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if current_setting('request.jwt.claim.role', true) is distinct from 'service_role'
       and current_setting('app.allow_role_change', true) is distinct from 'on' then
      raise exception 'Role cannot be changed by user';
    end if;
  end if;
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. Server-authorized role mutation.
--    - Caller must be an authenticated admin (public.is_admin()).
--    - Caller may not change their own role (Admin v1 rule).
--    - Role is whitelisted to member|admin.
--    - Runs as definer so profiles RLS cannot be bypassed from the client,
--      while the trigger above still guards every other UPDATE path.
-- ----------------------------------------------------------------------------
create or replace function public.admin_set_user_role(
  p_user_id uuid,
  p_role text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_user_id is null then
    raise exception 'user id required' using errcode = '22023';
  end if;

  if p_role is null or p_role not in ('member', 'admin') then
    raise exception 'invalid role' using errcode = '22023';
  end if;

  if p_user_id = auth.uid() then
    raise exception 'cannot change own role' using errcode = '42501';
  end if;

  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'user not found' using errcode = 'P0002';
  end if;

  -- Transaction-local allow flag consumed by public.prevent_role_escalation().
  perform set_config('app.allow_role_change', 'on', true);

  update public.profiles
  set role = p_role
  where id = p_user_id;
end;
$$;

revoke all on function public.admin_set_user_role(uuid, text) from public, anon;
grant execute on function public.admin_set_user_role(uuid, text) to authenticated;

commit;
