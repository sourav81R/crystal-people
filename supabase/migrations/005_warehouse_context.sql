-- Warehouse context for Crystal's floor teams, and a shared AI quota for both roles.

-- 1. Where people work and what they do. Read-only for users (no update grant).
alter table public.profiles
  add column if not exists job_title text check (job_title is null or length(trim(job_title)) between 1 and 80),
  add column if not exists site text check (site is null or length(trim(site)) between 1 and 80);

-- 2. One hourly AI quota for every signed-in profile.
--    Managers use it for the Review Copilot, employees for "Explain my feedback".
create or replace function public.consume_ai_quota()
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := (select auth.uid());
  request_count integer;
begin
  if caller is null or private.current_role() is null then return false; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(caller::text, 0));
  delete from private.ai_feedback_requests where user_id = caller and requested_at < now() - interval '1 day';
  select count(*) into request_count from private.ai_feedback_requests
    where user_id = caller and requested_at > now() - interval '1 hour';
  if request_count >= 30 then return false; end if;
  insert into private.ai_feedback_requests(user_id) values (caller);
  return true;
end;
$$;
revoke all on function public.consume_ai_quota() from public, anon;
grant execute on function public.consume_ai_quota() to authenticated;
