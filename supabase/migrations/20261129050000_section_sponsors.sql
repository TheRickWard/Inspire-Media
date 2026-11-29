-- Section sponsors: "Brought to you by" a sponsor's name and/or logo,
-- printed at the bottom right of that section on the printable program.
-- Both are optional; sections without a sponsor print nothing extra.
-- Sponsor logos sit in the public "logos" bucket at sponsors/<section id>/<random>.<ext>.

alter table public.sections
  add column sponsor_name text not null default '' check (length(sponsor_name) <= 200),
  add column sponsor_logo_path text;

-- The website's server saves the logo with its own service account.
grant select, update (sponsor_logo_path) on public.sections to service_role;
