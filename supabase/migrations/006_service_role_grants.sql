-- Server-side seed/admin access. Newer Supabase projects no longer grant table
-- privileges to API roles by default; service_role bypasses RLS but still needs grants.
-- The service-role key is used only by the local seed script and is never deployed.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
