-- Rate limit for "Add team member" invites: at most 10 per manager per hour.
create table if not exists private.invite_requests (
  user_id uuid not null references auth.users(id) on delete cascade,
  requested_at timestamptz not null default now()
);
revoke all on private.invite_requests from public, anon, authenticated;
create index if not exists invite_requests_window_idx on private.invite_requests(user_id, requested_at desc);

create or replace function public.consume_invite_quota()
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := (select auth.uid());
  request_count integer;
begin
  if caller is null or not private.is_manager() then return false; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('invite:' || caller::text, 0));
  delete from private.invite_requests where user_id = caller and requested_at < now() - interval '1 day';
  select count(*) into request_count from private.invite_requests
    where user_id = caller and requested_at > now() - interval '1 hour';
  if request_count >= 10 then return false; end if;
  insert into private.invite_requests(user_id) values (caller);
  return true;
end;
$$;
revoke all on function public.consume_invite_quota() from public, anon;
grant execute on function public.consume_invite_quota() to authenticated;
