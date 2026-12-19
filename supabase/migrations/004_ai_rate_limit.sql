create table private.ai_feedback_requests (
  user_id uuid not null references auth.users(id) on delete cascade,
  requested_at timestamptz not null default now()
);
revoke all on private.ai_feedback_requests from public, anon, authenticated;
create index ai_feedback_requests_window_idx on private.ai_feedback_requests(user_id, requested_at desc);

create or replace function public.consume_ai_feedback_quota()
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := (select auth.uid());
  request_count integer;
begin
  if caller is null or not private.is_manager() then return false; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(caller::text, 0));
  delete from private.ai_feedback_requests where user_id = caller and requested_at < now() - interval '1 day';
  select count(*) into request_count from private.ai_feedback_requests
    where user_id = caller and requested_at > now() - interval '1 hour';
  if request_count >= 20 then return false; end if;
  insert into private.ai_feedback_requests(user_id) values (caller);
  return true;
end;
$$;
revoke all on function public.consume_ai_feedback_quota() from public, anon;
grant execute on function public.consume_ai_feedback_quota() to authenticated;
