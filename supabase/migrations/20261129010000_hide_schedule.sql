-- Sections can be added before the program is worked out.
-- 1. A section's number can be left blank and filled in later.
-- 2. Each competition has a switch: show section numbers, sessions (days and
--    times) and item numbers to competitors, or keep them hidden until the
--    program is set. Organisers always see everything.

alter table public.sections alter column code drop not null;

alter table public.events add column schedule_public boolean not null default false;
-- Competitions that already exist keep showing their schedule.
update public.events set schedule_public = true;
