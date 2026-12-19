alter table public.profiles enable row level security;
alter table public.team_members enable row level security;
alter table public.performance_reviews enable row level security;
alter table public.ai_insights enable row level security;

revoke all on public.profiles, public.team_members, public.performance_reviews, public.ai_insights from anon, authenticated;
grant select on public.profiles, public.team_members, public.performance_reviews, public.ai_insights to authenticated;
grant update (full_name, avatar_path) on public.profiles to authenticated;
grant insert (employee_id, manager_id, review_month, output_quality, attendance, teamwork, comment)
  on public.performance_reviews to authenticated;
grant update (output_quality, attendance, teamwork, comment) on public.performance_reviews to authenticated;
grant insert (review_id, review_revision, strengths, improvement_areas, action_plan, model)
  on public.ai_insights to authenticated;
grant update (review_revision, strengths, improvement_areas, action_plan, model, approved_at)
  on public.ai_insights to authenticated;

create policy profiles_read_scope on public.profiles for select to authenticated
using (id = (select auth.uid()) or private.is_manager_of(id));
create policy profiles_update_self on public.profiles for update to authenticated
using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy team_read_scope on public.team_members for select to authenticated
using (manager_id = (select auth.uid()) or employee_id = (select auth.uid()));

create policy reviews_read_scope on public.performance_reviews for select to authenticated
using (employee_id = (select auth.uid()) or manager_id = (select auth.uid()));
create policy reviews_manager_insert on public.performance_reviews for insert to authenticated
with check (manager_id = (select auth.uid()) and private.is_manager_of(employee_id));
create policy reviews_manager_update on public.performance_reviews for update to authenticated
using (manager_id = (select auth.uid()) and private.is_manager_of(employee_id))
with check (manager_id = (select auth.uid()) and private.is_manager_of(employee_id));

create policy insights_read_scope on public.ai_insights for select to authenticated
using (
  exists (select 1 from public.performance_reviews r where r.id = review_id
    and ((r.employee_id = (select auth.uid()) and approved_at is not null and r.revision = review_revision)
      or (r.manager_id = (select auth.uid()))))
);
create policy insights_manager_insert on public.ai_insights for insert to authenticated
with check (exists (select 1 from public.performance_reviews r where r.id = review_id
  and r.manager_id = (select auth.uid()) and r.revision = review_revision));
create policy insights_manager_update on public.ai_insights for update to authenticated
using (exists (select 1 from public.performance_reviews r where r.id = review_id
  and r.manager_id = (select auth.uid()) and r.revision = review_revision))
with check (exists (select 1 from public.performance_reviews r where r.id = review_id
  and r.manager_id = (select auth.uid()) and r.revision = review_revision));
