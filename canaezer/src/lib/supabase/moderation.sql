-- =====================================================
-- 007 : modération, suspension, floutage sécurisé
-- =====================================================

-- 1. COLONNES ET INDEX ----------------------------------------
alter table public.profiles
  add column is_admin boolean not null default false,
  add column suspended boolean not null default false;

alter table public.profile_photos
  add column has_blur boolean not null default false,
  add column reject_reason text,
  add column reviewed_at timestamptz;

create index profile_photos_path_idx on public.profile_photos (storage_path);
create index profile_photos_pending_idx on public.profile_photos (created_at) where status = 'pending';
create unique index reports_open_once on public.reports (reporter_id, reported_id) where status = 'open';
create index reports_open_idx on public.reports (created_at) where status = 'open';

-- 2. GARDE-FOU : personne ne peut s'accorder un statut ---------
create or replace function public.profiles_guard()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();

  if new.birth_date is not null
     and new.birth_date > (current_date - interval '18 years') then
    raise exception 'Il faut avoir au moins 18 ans';
  end if;

  if tg_op = 'UPDATE' then
    if old.gender is not null and new.gender is distinct from old.gender then
      raise exception 'Le genre ne peut pas être modifié';
    end if;
    -- un utilisateur connecté ne peut modifier aucun de ces statuts
    if current_user in ('authenticated', 'anon') then
      new.verified := old.verified;
      new.is_premium := old.is_premium;
      new.is_admin := old.is_admin;
      new.suspended := old.suspended;
    end if;
  end if;

  return new;
end;
$$;

-- 3. FONCTIONS UTILES -------------------------------------------
create function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false)
$$;

create function public.is_connected(other uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.contact_requests r
    where r.status = 'accepted'
      and ((r.sender_id = auth.uid() and r.receiver_id = other)
        or (r.sender_id = other and r.receiver_id = auth.uid()))
  )
$$;

-- is_blocked couvre désormais aussi les profils suspendus
create or replace function public.is_blocked(other uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.blocks b
    where (b.blocker_id = auth.uid() and b.blocked_id = other)
       or (b.blocker_id = other and b.blocked_id = auth.uid())
  ) or exists (
    select 1 from public.profiles s
    where s.id in (auth.uid(), other) and s.suspended
  )
$$;

-- Quel fichier montrer à celui qui regarde ?
create function public.visible_path(p_owner uuid, p_path text, p_has_blur boolean)
returns text
language sql stable security definer set search_path = ''
as $$
  select case
    when p_owner = auth.uid() then p_path
    when not coalesce((select p.blur_photos from public.profiles p where p.id = p_owner), false) then p_path
    when public.is_connected(p_owner) then p_path
    when p_has_blur then regexp_replace(p_path, '\.webp$', '_blur.webp')
    else null
  end
$$;

create or replace function public.first_photo(u uuid)
returns text
language sql stable security definer set search_path = ''
as $$
  select public.visible_path(u, ph.storage_path, ph.has_blur)
  from public.profile_photos ph
  where ph.user_id = u and ph.status = 'approved'
  order by ph.position
  limit 1
$$;

-- Qui peut lire quel fichier dans le stockage ?
create or replace function public.can_view_photo(object_name text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.profile_photos ph
    where ph.status = 'approved'
      and (
        (ph.storage_path = object_name
          and (
            not coalesce((select p.blur_photos from public.profiles p where p.id = ph.user_id), false)
            or public.is_connected(ph.user_id)
          ))
        or (ph.has_blur
          and right(object_name, 10) = '_blur.webp'
          and ph.storage_path = regexp_replace(object_name, '_blur\.webp$', '.webp'))
      )
      and public.can_view_profile(ph.user_id)
  )
$$;

-- L'administrateur peut lire toutes les photos
create policy "photos storage : admin lit tout" on storage.objects
  for select to authenticated
  using (bucket_id = 'profile-photos' and public.is_admin());

-- 4. DÉCOUVERTE ET FICHE : photos adaptées à qui regarde ---------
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

create or replace function public.get_profile(target uuid)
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
    (select coalesce(array_agg(v.path order by v.pos), '{}')
       from (
         select ph.position as pos,
                public.visible_path(o.id, ph.storage_path, ph.has_blur) as path
         from public.profile_photos ph
         where ph.user_id = o.id and ph.status = 'approved'
       ) v
       where v.path is not null)
  from public.profiles o
  where o.id = target;
end;
$$;

-- 5. FONCTIONS D'ADMINISTRATION (réservées aux admins) -----------
create function public.admin_counts()
returns table (pending_photos int, open_reports int)
language sql stable security definer set search_path = ''
as $$
  select
    (select count(*)::int from public.profile_photos ph where ph.status = 'pending'),
    (select count(*)::int from public.reports r where r.status = 'open')
  where public.is_admin()
$$;

create function public.admin_pending_photos(p_limit int default 20)
returns table (
  photo_id uuid, user_id uuid, storage_path text, pos smallint,
  created_at timestamptz, first_name text, gender text, age_years int,
  country text, region text, profession text
)
language sql stable security definer set search_path = ''
as $$
  select
    ph.id, ph.user_id, ph.storage_path, ph.position, ph.created_at,
    p.first_name, p.gender,
    case when p.birth_date is null then null
         else extract(year from age(current_date, p.birth_date))::int end,
    p.country, p.region, p.profession
  from public.profile_photos ph
  join public.profiles p on p.id = ph.user_id
  where public.is_admin() and ph.status = 'pending'
  order by ph.created_at asc
  limit least(greatest(p_limit, 1), 50)
$$;

create function public.admin_review_photo(p_photo uuid, p_approve boolean, p_reason text default null)
returns text
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then return 'forbidden'; end if;

  update public.profile_photos ph
     set status = case when p_approve then 'approved' else 'rejected' end,
         reject_reason = case when p_approve then null
                              else nullif(btrim(coalesce(p_reason, '')), '') end,
         reviewed_at = now()
   where ph.id = p_photo and ph.status = 'pending';

  if not found then return 'invalid'; end if;
  return 'ok';
end;
$$;

create function public.admin_open_reports()
returns table (
  report_id uuid, reason text, details text, created_at timestamptz,
  reporter_name text, reported_id uuid, reported_name text,
  reported_age int, reported_place text, reported_photo text,
  reported_count int
)
language sql stable security definer set search_path = ''
as $$
  select
    r.id, r.reason, r.details, r.created_at,
    rp.first_name, rd.id, rd.first_name,
    case when rd.birth_date is null then null
         else extract(year from age(current_date, rd.birth_date))::int end,
    concat_ws(', ', rd.region, rd.country),
    (select ph.storage_path from public.profile_photos ph
      where ph.user_id = rd.id order by ph.position limit 1),
    (select count(*)::int from public.reports x where x.reported_id = rd.id)
  from public.reports r
  join public.profiles rp on rp.id = r.reporter_id
  join public.profiles rd on rd.id = r.reported_id
  where public.is_admin() and r.status = 'open'
  order by r.created_at asc
  limit 100
$$;

create function public.admin_resolve_report(p_report uuid, p_suspend boolean)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_reported uuid;
begin
  if not public.is_admin() then return 'forbidden'; end if;

  update public.reports r
     set status = 'closed'
   where r.id = p_report and r.status = 'open'
  returning r.reported_id into v_reported;

  if v_reported is null then return 'invalid'; end if;

  if p_suspend and v_reported <> auth.uid() then
    update public.profiles p set suspended = true where p.id = v_reported;
    update public.reports r2 set status = 'closed'
     where r2.reported_id = v_reported and r2.status = 'open';
  end if;

  return 'ok';
end;
$$;

create function public.admin_suspended_users()
returns table (user_id uuid, first_name text, country text, region text)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.first_name, p.country, p.region
  from public.profiles p
  where public.is_admin() and p.suspended
  order by p.updated_at desc
  limit 100
$$;

create function public.admin_set_suspended(p_user uuid, p_value boolean)
returns text
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then return 'forbidden'; end if;
  if p_user = auth.uid() then return 'invalid'; end if;

  update public.profiles p set suspended = p_value where p.id = p_user;
  if not found then return 'invalid'; end if;
  return 'ok';
end;
$$;

-- 6. LISTE DES PERSONNES BLOQUÉES ---------------------------------
create function public.my_blocks()
returns table (blocked_id uuid, first_name text, blocked_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select b.blocked_id, p.first_name, b.created_at
  from public.blocks b
  join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = auth.uid()
  order by b.created_at desc
$$;

-- 7. DROITS D'EXÉCUTION ----------------------------------------------
revoke execute on function public.is_connected(uuid) from public, anon, authenticated;
revoke execute on function public.visible_path(uuid, text, boolean) from public, anon, authenticated;

revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.admin_counts() from public, anon;
revoke execute on function public.admin_pending_photos(int) from public, anon;
revoke execute on function public.admin_review_photo(uuid, boolean, text) from public, anon;
revoke execute on function public.admin_open_reports() from public, anon;
revoke execute on function public.admin_resolve_report(uuid, boolean) from public, anon;
revoke execute on function public.admin_suspended_users() from public, anon;
revoke execute on function public.admin_set_suspended(uuid, boolean) from public, anon;
revoke execute on function public.my_blocks() from public, anon;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_counts() to authenticated;
grant execute on function public.admin_pending_photos(int) to authenticated;
grant execute on function public.admin_review_photo(uuid, boolean, text) to authenticated;
grant execute on function public.admin_open_reports() to authenticated;
grant execute on function public.admin_resolve_report(uuid, boolean) to authenticated;
grant execute on function public.admin_suspended_users() to authenticated;
grant execute on function public.admin_set_suspended(uuid, boolean) to authenticated;
grant execute on function public.my_blocks() to authenticated;