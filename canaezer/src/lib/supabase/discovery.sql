-- =====================================================
-- 005 : photos validées + découverte sécurisée
-- =====================================================

-- 1. Statut des photos
alter table public.profile_photos
  add column status text not null default 'pending'
  check (status in ('pending','approved','rejected'));

-- Un utilisateur ne peut ajouter qu'une photo "en attente"
drop policy if exists "photos : ajout" on public.profile_photos;
create policy "photos : ajout" on public.profile_photos
  for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending');

-- Les photos des autres ne se lisent plus directement dans la table
drop policy if exists "photos : lecture" on public.profile_photos;
create policy "photos : lire les siennes" on public.profile_photos
  for select to authenticated
  using (user_id = (select auth.uid()));

-- 2. Les profils des autres ne se lisent plus directement
drop policy if exists "profil : lire les profils du sexe opposé" on public.profiles;

-- 3. Qui a le droit de voir quel profil ?
create function public.can_view_profile(target uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles me, public.profiles o
    where me.id = auth.uid()
      and o.id = target
      and me.onboarding_completed and o.onboarding_completed
      and me.gender is not null and o.gender is not null
      and o.gender <> me.gender
      and o.id <> me.id
      and not public.is_blocked(o.id)
      and exists (
        select 1 from public.profile_photos ph
        where ph.user_id = o.id and ph.status = 'approved'
      )
  )
$$;

create function public.can_view_photo(object_name text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profile_photos ph
    where ph.storage_path = object_name
      and ph.status = 'approved'
      and public.can_view_profile(ph.user_id)
  )
$$;

-- Les photos validées d'un profil visible peuvent être lues
create policy "photos storage : lire les photos validées" on storage.objects
  for select to authenticated
  using (bucket_id = 'profile-photos' and public.can_view_photo(name));

-- 4. Liste de découverte (filtres + pagination par curseur)
create function public.discover_profiles(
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
    (select ph.storage_path from public.profile_photos ph
      where ph.user_id = o.id and ph.status = 'approved'
      order by ph.position limit 1),
    o.created_at
  from public.profiles o
  where o.onboarding_completed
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

-- 5. Fiche complète d'un profil
create function public.get_profile(target uuid)
returns table (
  id uuid, first_name text, age_years int, height_cm smallint, country text,
  region text, residence_type text, origin_country text, confession text,
  practice_frequency text, marital_status text, education text,
  profession text, wants_children text, marriage_values text[],
  seeking_traits text[], bio text, verified boolean, is_premium boolean,
  blur_photos boolean, photo_paths text[]
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.can_view_profile(target) then
    return;
  end if;

  return query
  select
    o.id, o.first_name,
    extract(year from age(current_date, o.birth_date))::int,
    o.height_cm, o.country, o.region, o.residence_type, o.origin_country,
    o.confession, o.practice_frequency, o.marital_status, o.education,
    o.profession, o.wants_children, o.marriage_values, o.seeking_traits,
    o.bio, o.verified, o.is_premium, o.blur_photos,
    (select coalesce(array_agg(ph.storage_path order by ph.position), '{}')
       from public.profile_photos ph
       where ph.user_id = o.id and ph.status = 'approved')
  from public.profiles o
  where o.id = target;
end;
$$;

-- 6. Droits d'exécution : uniquement les utilisateurs connectés
revoke execute on function public.can_view_profile(uuid) from public, anon;
revoke execute on function public.can_view_photo(text) from public, anon;
revoke execute on function public.discover_profiles(int, int, text, text, text, timestamptz, uuid, int) from public, anon;
revoke execute on function public.get_profile(uuid) from public, anon;

grant execute on function public.can_view_profile(uuid) to authenticated;
grant execute on function public.can_view_photo(text) to authenticated;
grant execute on function public.discover_profiles(int, int, text, text, text, timestamptz, uuid, int) to authenticated;
grant execute on function public.get_profile(uuid) to authenticated;

-- 7. Index de performance
create index profile_photos_approved_idx on public.profile_photos (user_id, position) where status = 'approved';
create index profiles_feed_idx on public.profiles (created_at desc, id desc) where onboarding_completed;