-- Group and troupe sections need at least 4 dancers.
-- Sections already have "dancers per entry" limits, but a studio entry (studio
-- name only, no dancer details) skipped them. Now a studio entry in a section
-- with dancer limits says how many are dancing, and that number is checked.
-- Existing group/troupe sections still allowing 1 dancer are set to at least 4.

alter table public.order_items add column dancer_count integer check (dancer_count > 0);

update public.sections set min_dancers = 4
where min_dancers < 4 and (name ~* '\m(group|troupe)s?\M');

drop function public.add_to_cart(uuid, uuid[], text);

-- Add an entry to the caller's cart for an event. Checks entry dates, and for
-- named dancers: ownership, numbers of dancers and age limits. A studio entry
-- (studio name, no dancers) gives the number of dancers instead.
create function public.add_to_cart(sec uuid, p_dancer_ids uuid[], p_studio_name text, p_dancer_count integer default null)
returns uuid
language plpgsql
security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_section public.sections%rowtype;
  v_event public.events%rowtype;
  v_order uuid;
  v_count integer;
  v_age_date date;
  v_bad text;
  v_item uuid;
  v_studio text := coalesce(trim(p_studio_name), '');
  v_group integer;
begin
  if v_user is null then
    raise exception 'Please sign in first';
  end if;

  select * into v_section from public.sections where id = sec;
  if v_section.id is null then
    raise exception 'That section no longer exists';
  end if;
  select * into v_event from public.events where id = v_section.event_id;

  if not public.entries_are_open(v_event.id) then
    raise exception 'Entries for this event are not open';
  end if;

  v_count := coalesce(cardinality(p_dancer_ids), 0);
  if v_count = 0 and v_studio = '' then
    raise exception 'Please choose at least one dancer, or enter a studio name';
  end if;
  if v_count > 0 and v_studio <> '' then
    raise exception 'Choose dancers or a studio name, not both';
  end if;

  if v_count > 0 then
    if (select count(*) from public.dancers where id = any (p_dancer_ids) and owner_id = v_user) <> v_count then
      raise exception 'You can only enter your own dancers';
    end if;
    if v_count < v_section.min_dancers then
      raise exception 'This section needs at least % dancers', v_section.min_dancers;
    end if;
    if v_section.max_dancers is not null and v_count > v_section.max_dancers then
      raise exception 'This section allows at most % dancers', v_section.max_dancers;
    end if;

    v_age_date := coalesce(v_event.age_as_at, v_event.starts_on);
    select string_agg(d.full_name || ' (' || public.age_on(d.date_of_birth, v_age_date) || ')', ', ')
    into v_bad
    from public.dancers d
    where d.id = any (p_dancer_ids)
      and (
        (v_section.min_age is not null and public.age_on(d.date_of_birth, v_age_date) < v_section.min_age)
        or (v_section.max_age is not null and public.age_on(d.date_of_birth, v_age_date) > v_section.max_age)
      );
    if v_bad is not null then
      raise exception 'Outside the age group for this section: %', v_bad;
    end if;
  end if;

  -- A studio entry doesn't name its dancers, so for group sections (or any
  -- section with dancer limits) it says how many are dancing.
  if v_count = 0 then
    if v_section.min_dancers > 1 or v_section.max_dancers is not null then
      if p_dancer_count is null or p_dancer_count < 1 then
        raise exception 'Please enter how many dancers are in this entry';
      end if;
      if p_dancer_count < v_section.min_dancers then
        raise exception 'This section needs at least % dancers', v_section.min_dancers;
      end if;
      if v_section.max_dancers is not null and p_dancer_count > v_section.max_dancers then
        raise exception 'This section allows at most % dancers', v_section.max_dancers;
      end if;
    end if;
    v_group := case when p_dancer_count > 0 then p_dancer_count end;
  else
    v_group := v_count;
  end if;

  select id into v_order from public.orders
  where user_id = v_user and event_id = v_event.id and status = 'open';
  if v_order is null then
    insert into public.orders (user_id, event_id) values (v_user, v_event.id) returning id into v_order;
  end if;

  insert into public.order_items (order_id, section_id, dancer_ids, studio_name, fee_cents, dancer_count)
  values (v_order, sec, coalesce(p_dancer_ids, '{}'), v_studio, v_section.entry_fee_cents, v_group)
  returning id into v_item;

  update public.orders set total_cents = (select coalesce(sum(fee_cents), 0) from public.order_items where order_id = v_order)
  where id = v_order;

  return v_item;
end;
$$;

revoke execute on function public.add_to_cart(uuid, uuid[], text, integer) from public, anon;
grant execute on function public.add_to_cart(uuid, uuid[], text, integer) to authenticated;
