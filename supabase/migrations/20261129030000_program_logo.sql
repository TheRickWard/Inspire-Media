-- Company logo for each organisation, shown at the top left of every page of
-- the printable program. Logos are public images (they're printed on the
-- program), kept at logos/<organisation id>/<random>.<ext>. Uploads go
-- through the website's server, which checks the person is an owner.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

alter table public.organisations add column logo_path text;

-- The logo for a competition's organiser, for anyone who can see the
-- competition (published, or one they organise). Visitors can't read the
-- organisations table itself.
create function public.event_logo_path(ev uuid)
returns text
language sql
stable
security definer set search_path = ''
as $$
  select o.logo_path
  from public.events e
  join public.organisations o on o.id = e.organisation_id
  where e.id = ev
    and (e.status = 'published' or public.can_manage_event(ev));
$$;

revoke execute on function public.event_logo_path(uuid) from public;
grant execute on function public.event_logo_path(uuid) to anon, authenticated;
