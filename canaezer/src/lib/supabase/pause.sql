-- =====================================================
-- 008 : mode pause
-- =====================================================
alter table public.profiles add column paused boolean not null default false;

-- Un profil en pause n'apparaît plus dans Découvrir
create or replace function public.discover_profiles(
  p_min_age int default 18,
  p_max_age int default 90,
  p_country text default null,
  p_confession text default null,
  p_practice text default null,
  p_cursor_created timestamptz default null,
  p_cursor_id uuid default null,
  p_limit int default 12
)
returns table (
  id uuid, first_name text, age_years int, country text, region text,
  residence_type text, origin_country text, confession text,
  practice_frequency text, marital_status text, profession text,
  verified boolean, is_premium boolean, blur_photos boolean,
  photo_path text, created_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_gender text;
begin
  select p.gender into v_gender
  from public.profiles p
  where p.id = auth.uid() and p.onboarding_completed;

  if v_gender is null then
    return;
  end if;

  return query
  select
    o.id, o.first_name,
    extract(year from age(current_date, o.birth_date))::int,
    o.country, o.region, o.residence_type, o.origin_country, o.confession,
    o.practice_frequency, o.marital_status, o.profession,
    o.verified, o.is_premium, o.blur_photos,
    public.first_photo(o.id),
    o.created_at
  from public.profiles o
  where o.onboarding_completed
    and not o.paused
    and o.gender <> v_gender
    and o.id <> auth.uid()
    and not public.is_blocked(o.id)
    and exists (
      select 1 from public.profile_photos ph2
      where ph2.user_id = o.id and ph2.status = 'approved'
    )
    and o.birth_date <= current_date - make_interval(years => greatest(p_min_age, 18))
    and o.birth_date > current_date - make_interval(years => least(p_max_age, 90) + 1)
    and (p_country is null or o.country = p_country)
    and (p_confession is null or o.confession = p_confession)
    and (p_practice is null or o.practice_frequency = p_practice)
    and (p_cursor_created is null or (o.created_at, o.id) < (p_cursor_created, p_cursor_id))
  order by o.created_at desc, o.id desc
  limit least(greatest(p_limit, 1), 30);
end;
$$;