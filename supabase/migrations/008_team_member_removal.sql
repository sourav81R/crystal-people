-- Remove team members without losing history.
-- A removed member keeps their profile and every review (records stay for audits),
-- but no longer appears on the team, cannot get new reviews or edits, and can be restored.

alter table public.team_members add column if not exists removed_at timestamptz;
create index if not exists team_members_active_idx on public.team_members (manager_id) where removed_at is null;

-- "Active manager of": like is_manager_of, but only while the person is still on the team.
-- (is_manager_of stays as-is so the manager can still read a removed person's history.)
create or replace function private.is_active_manager_of(target_employee uuid)
returns boolean language sql stable security definer
set search_path = '' as $$
  select exists (
    select 1 from public.team_members tm
    join public.profiles p on p.id = tm.manager_id
    where tm.manager_id = (select auth.uid())
      and tm.employee_id = target_employee
      and tm.removed_at is null
      and p.role = 'manager'
  );
$$;
revoke all on function private.is_active_manager_of(uuid) from public, anon;
grant execute on function private.is_active_manager_of(uuid) to authenticated;

-- New reviews and edits only for people still on the team.
drop policy if exists reviews_manager_insert on public.performance_reviews;
create policy reviews_manager_insert on public.performance_reviews for insert to authenticated
with check (manager_id = (select auth.uid()) and private.is_active_manager_of(employee_id));
drop policy if exists reviews_manager_update on public.performance_reviews;
create policy reviews_manager_update on public.performance_reviews for update to authenticated
using (manager_id = (select auth.uid()) and private.is_active_manager_of(employee_id))
with check (manager_id = (select auth.uid()) and private.is_active_manager_of(employee_id));

-- The one-click demo sign-in accounts. They can never be removed, so the shared demo keeps working.
create or replace function public.demo_account_ids()
returns setof uuid language sql stable security definer
set search_path = '' as $$
  select u.id from auth.users u where lower(u.email) in ('manager@crystal.example', 'employee02@crystal.example');
$$;
revoke all on function public.demo_account_ids() from public, anon;
grant execute on function public.demo_account_ids() to authenticated;

-- Remove (p_removed = true) or restore (false) people on the CALLER's own team.
-- Returns the ids that actually changed. Demo sign-in accounts are always skipped.
create or replace function public.set_team_members_removed(p_employee_ids uuid[], p_removed boolean)
returns setof uuid language sql volatile security definer
set search_path = '' as $$
  update public.team_members tm
     set removed_at = case when p_removed then now() else null end
   where tm.manager_id = (select auth.uid())
     and tm.employee_id = any (p_employee_ids)
     and (tm.removed_at is null) = p_removed
     and tm.employee_id not in (select public.demo_account_ids())
     and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'manager')
  returning tm.employee_id;
$$;
revoke all on function public.set_team_members_removed(uuid[], boolean) from public, anon;
grant execute on function public.set_team_members_removed(uuid[], boolean) to authenticated;
