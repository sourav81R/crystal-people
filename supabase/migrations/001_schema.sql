create extension if not exists pgcrypto;

create type public.profile_role as enum ('manager', 'employee');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (length(trim(full_name)) between 1 and 120),
  role public.profile_role not null,
  department text,
  avatar_path text,
  created_at timestamptz not null default now()
);

create table public.team_members (
  manager_id uuid not null references public.profiles(id) on delete cascade,
  employee_id uuid not null unique references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (manager_id, employee_id),
  check (manager_id <> employee_id)
);

create table public.performance_reviews (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null,
  manager_id uuid not null,
  review_month date not null check (extract(day from review_month) = 1),
  output_quality smallint not null check (output_quality between 1 and 5),
  attendance smallint not null check (attendance between 1 and 5),
  teamwork smallint not null check (teamwork between 1 and 5),
  comment text not null check (length(trim(comment)) between 1 and 2000),
  overall_score numeric(3,2) generated always as
    (round((output_quality + attendance + teamwork)::numeric / 3, 2)) stored,
  revision integer not null default 1 check (revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (employee_id, review_month),
  foreign key (manager_id) references public.profiles(id) on delete restrict,
  foreign key (employee_id) references public.profiles(id) on delete restrict,
  foreign key (manager_id, employee_id)
    references public.team_members(manager_id, employee_id) on delete restrict
);
create index performance_reviews_manager_month_idx on public.performance_reviews(manager_id, review_month desc);
create index performance_reviews_employee_month_idx on public.performance_reviews(employee_id, review_month desc);

create or replace function public.bump_review_revision()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.output_quality, new.attendance, new.teamwork, new.comment)
     is distinct from (old.output_quality, old.attendance, old.teamwork, old.comment) then
    new.revision := old.revision + 1;
    new.updated_at := now();
  end if;
  return new;
end;
$$;
create trigger performance_reviews_bump_revision before update on public.performance_reviews
for each row execute function public.bump_review_revision();

create table public.ai_insights (
  review_id uuid primary key references public.performance_reviews(id) on delete cascade,
  review_revision integer not null,
  strengths jsonb not null default '[]'::jsonb check (jsonb_typeof(strengths) = 'array'),
  improvement_areas jsonb not null default '[]'::jsonb check (jsonb_typeof(improvement_areas) = 'array'),
  action_plan jsonb not null default '[]'::jsonb check (jsonb_typeof(action_plan) = 'array'),
  model text not null,
  generated_at timestamptz not null default now(),
  approved_at timestamptz
);

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create or replace function private.is_manager_of(target_employee uuid)
returns boolean language sql stable security definer
set search_path = '' as $$
  select exists (
    select 1 from public.team_members tm
    join public.profiles p on p.id = tm.manager_id
    where tm.manager_id = (select auth.uid())
      and tm.employee_id = target_employee and p.role = 'manager'
  );
$$;
create or replace function private.is_manager()
returns boolean language sql stable security definer
set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'manager');
$$;
create or replace function private.current_role()
returns public.profile_role language sql stable security definer
set search_path = '' as $$
  select p.role from public.profiles p where p.id = (select auth.uid());
$$;
revoke all on function private.is_manager_of(uuid), private.is_manager(), private.current_role() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_manager_of(uuid), private.is_manager(), private.current_role() to authenticated;

create or replace function private.can_read_avatar(folder text)
returns boolean language sql stable security definer
set search_path = '' as $$
  select folder = (select auth.uid())::text or
    case when folder ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then private.is_manager_of(folder::uuid) else false end;
$$;
create or replace function private.check_avatar_owner()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.avatar_path is not null and new.avatar_path !~* ('^' || (select auth.uid())::text || '/[0-9a-f-]+[.](jpg|png|webp)$') then
    raise exception 'Avatar path must belong to the signed-in user';
  end if;
  return new;
end;
$$;
revoke all on function private.can_read_avatar(text), private.check_avatar_owner() from public, anon;
grant execute on function private.can_read_avatar(text) to authenticated;
create trigger profiles_avatar_owner before update of avatar_path on public.profiles
for each row execute function private.check_avatar_owner();
