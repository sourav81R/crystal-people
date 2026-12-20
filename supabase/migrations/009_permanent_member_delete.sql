-- Permanently delete people who were already removed from the caller's team.
-- Safety rules (all enforced here, not only in the UI):
--   * only the signed-in manager's OWN team,
--   * only people already in the Removed list (removed_at is set),
--   * only employee accounts, never the demo sign-in accounts.
-- In one transaction it deletes their reviews (AI insights cascade) and their profile
-- (team membership cascades). The server then deletes their sign-in account and photo.
create or replace function public.delete_removed_team_members(p_employee_ids uuid[])
returns setof uuid language plpgsql volatile security definer
set search_path = '' as $$
declare
  v_ids uuid[];
begin
  if not exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'manager') then
    return;
  end if;

  select coalesce(array_agg(tm.employee_id), '{}') into v_ids
    from public.team_members tm
    join public.profiles e on e.id = tm.employee_id
   where tm.manager_id = (select auth.uid())
     and tm.employee_id = any (p_employee_ids)
     and tm.removed_at is not null
     and e.role = 'employee'
     and tm.employee_id not in (select public.demo_account_ids());

  if cardinality(v_ids) = 0 then
    return;
  end if;

  delete from public.performance_reviews where employee_id = any (v_ids);
  delete from public.profiles where id = any (v_ids);

  return query select unnest(v_ids);
end;
$$;
revoke all on function public.delete_removed_team_members(uuid[]) from public, anon;
grant execute on function public.delete_removed_team_members(uuid[]) to authenticated;
