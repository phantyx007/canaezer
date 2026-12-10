create table public.profile_views (
  viewer_id uuid not null references public.profiles(id) on delete cascade,
  target_id uuid not null references public.profiles(id) on delete cascade,
  day date not null default current_date,
  viewed_at timestamptz not null default now(),
  primary key (viewer_id, target_id, day)
);
create index on public.profile_views (target_id, viewed_at desc);
alter table public.profile_views enable row level security;

create function public.record_view(p_target uuid)
returns void
language sql security definer set search_path to '' as $$
  insert into public.profile_views (viewer_id, target_id)
  select auth.uid(), p_target
  where public.can_view_profile(p_target)
  on conflict (viewer_id, target_id, day) do update set viewed_at = now()
$$;

-- Liste complète : réservée aux membres Premium
create function public.my_visitors()
returns table(id uuid, first_name text, age_years integer, country text, region text,
  confession text, profession text, verified boolean, is_premium boolean, photo_path text)
language sql stable security definer set search_path to '' as $$
  select o.id, o.first_name, extract(year from age(current_date, o.birth_date))::int,
         o.country, o.region, o.confession, o.profession, o.verified, o.is_premium, public.first_photo(o.id)
  from (select viewer_id, max(viewed_at) as last_view from public.profile_views
        where target_id = auth.uid() group by viewer_id) v
  join public.profiles o on o.id = v.viewer_id
  where public.can_view_profile(o.id)
    and (select p.is_premium from public.profiles p where p.id = auth.uid())
  order by v.last_view desc limit 100
$$;

-- Nombre de visiteurs : visible par tous
create function public.my_visitor_count() returns integer
language sql stable security definer set search_path to '' as $$
  select count(distinct v.viewer_id)::int
  from public.profile_views v
  join public.profiles o on o.id = v.viewer_id
  where v.target_id = auth.uid() and public.can_view_profile(o.id)
$$;

-- Graphique des 7 derniers jours
create function public.my_week_visits()
returns table(day date, total integer)
language sql stable security definer set search_path to '' as $$
  select d::date,
    (select count(*)::int from public.profile_views v
      where v.target_id = auth.uid() and v.day = d::date)
  from generate_series(current_date - 6, current_date, interval '1 day') d
  order by d
$$;

grant execute on function public.record_view(uuid), public.my_visitors(),
  public.my_visitor_count(), public.my_week_visits() to authenticated;