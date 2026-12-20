-- Optional 10-digit Indian mobile on a profile, stored with the country code (+919876543210).
-- Who can read it is unchanged: the person themselves and their own manager
-- (profiles_read_scope). Each person can change only their own number
-- (profiles_update_self); managers set it once when they add someone.
alter table public.profiles add column if not exists mobile text;

alter table public.profiles drop constraint if exists profiles_mobile_format;
alter table public.profiles add constraint profiles_mobile_format
  check (mobile is null or mobile ~ '^\+91[6-9][0-9]{9}$');

grant update (mobile) on public.profiles to authenticated;
