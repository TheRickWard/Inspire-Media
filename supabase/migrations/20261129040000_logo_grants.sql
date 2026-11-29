-- Fix: saving a company logo failed on the live site ("We couldn't save the
-- logo"). The website's server saves the logo with its own service account,
-- which newer Supabase projects don't give access to tables automatically.
-- Safe to run more than once.
grant select, update (logo_path) on public.organisations to service_role;
