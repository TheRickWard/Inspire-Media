-- Saving a sponsor logo updates a section with the server (service_role) login.
-- The sections check (session belongs to this competition) reads event_sessions,
-- which service_role couldn't read on the live database, so the save failed
-- for sections that have a session.
grant select on public.event_sessions to service_role;
