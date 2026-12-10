-- Offres et boosts inclus
create table public.plans (
  code text primary key,
  label text not null,
  days integer not null,
  price integer not null,
  credits integer not null default 0
);
insert into public.plans (code, label, days, price, credits) values
  ('15j', '15 jours', 15, 3000, 1),
  ('1m', '1 mois', 30, 5000, 3),
  ('3m', '3 mois', 90, 10000, 10),
  ('6m', '6 mois', 180, 15000, 25);

create table public.payments (
  reference text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_code text not null references public.plans(code),
  amount integer not null,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table public.subscriptions (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  ends_at timestamptz not null
);

create table public.boost_credits (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  credits integer not null default 0 check (credits >= 0)
);
create table public.boosts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  ends_at timestamptz not null
);
create index on public.boosts (user_id, ends_at desc);

alter table public.plans enable row level security;
alter table public.payments enable row level security;
alter table public.subscriptions enable row level security;
alter table public.boost_credits enable row level security;
alter table public.boosts enable row level security;

create policy "offres : lire" on public.plans for select to authenticated using (true);
grant select on public.plans to authenticated;
grant select, insert, update on public.payments to service_role;

-- Situation du membre : boosts restants et boost en cours (1 offert au départ)
create function public.my_boost_status()
returns table(credits integer, active_until timestamptz)
language plpgsql security definer set search_path to '' as $$
begin
  if auth.uid() is null then return; end if;
  insert into public.boost_credits (user_id, credits) values (auth.uid(), 1)
    on conflict (user_id) do nothing;
  return query
    select c.credits,
           (select max(b.ends_at) from public.boosts b
             where b.user_id = auth.uid() and b.ends_at > now())
    from public.boost_credits c where c.user_id = auth.uid();
end $$;

-- Lance un boost d'une heure
create function public.start_boost() returns text
language plpgsql security definer set search_path to '' as $$
declare me uuid := auth.uid();
begin
  if me is null then return 'forbidden'; end if;
  perform pg_advisory_xact_lock(hashtext('boost' || me::text));

  insert into public.boost_credits (user_id, credits) values (me, 1)
    on conflict (user_id) do nothing;

  if not exists (select 1 from public.profile_photos ph
                  where ph.user_id = me and ph.status = 'approved') then
    return 'no_photo';
  end if;
  if exists (select 1 from public.boosts b where b.user_id = me and b.ends_at > now()) then
    return 'active';
  end if;

  update public.boost_credits set credits = credits - 1
   where user_id = me and credits > 0;
  if not found then return 'no_credit'; end if;

  insert into public.boosts (user_id, ends_at) values (me, now() + interval '1 hour');
  return 'ok';
end $$;

-- Active Premium + boosts après un paiement confirmé (serveur uniquement)
create or replace function public.activate_payment(p_reference text) returns void
language plpgsql security definer set search_path to '' as $$
declare v_user uuid; v_plan text; v_days integer; v_credits integer;
begin
  update public.payments p set status = 'paid'
   where p.reference = p_reference and p.status = 'pending'
  returning p.user_id, p.plan_code into v_user, v_plan;
  if v_user is null then return; end if;

  select days, credits into v_days, v_credits from public.plans where code = v_plan;

  insert into public.subscriptions as s (user_id, ends_at)
  values (v_user, now() + make_interval(days => v_days))
  on conflict (user_id) do update
    set ends_at = greatest(s.ends_at, now()) + make_interval(days => v_days);

  insert into public.boost_credits as c (user_id, credits) values (v_user, v_credits)
  on conflict (user_id) do update set credits = c.credits + v_credits;

  update public.profiles set is_premium = true where id = v_user;
end $$;

-- Retire Premium quand l'abonnement est terminé
create function public.refresh_premium() returns void
language sql security definer set search_path to '' as $$
  update public.profiles p set is_premium = false
  where p.id = auth.uid() and p.is_premium
    and exists (select 1 from public.subscriptions s
                where s.user_id = p.id and s.ends_at < now())
$$;

revoke execute on function public.activate_payment(text) from public, anon, authenticated;
grant execute on function public.activate_payment(text) to service_role;
grant execute on function public.my_boost_status(), public.start_boost(),
  public.refresh_premium() to authenticated;

-- Les profils boostés passent en tête de la première page de Découvrir
create or replace function public.discover_profiles(p_min_age integer default 18, p_max_age integer default 90, p_country text default null, p_confession text default null, p_practice text default null, p_cursor_created timestamptz default null, p_cursor_id uuid default null, p_limit integer default 12)
returns table(id uuid, first_name text, age_years integer, country text, region text, residence_type text, origin_country text, confession text, practice_frequency text, marital_status text, profession text, verified boolean, is_premium boolean, blur_photos boolean, photo_path text, created_at timestamptz)
language plpgsql stable security definer set search_path to '' as $$
declare v_gender text;
begin
  select p.gender into v_gender from public.profiles p
   where p.id = auth.uid() and p.onboarding_completed;
  if v_gender is null then return; end if;

  return query
  select o.id, o.first_name, extract(year from age(current_date, o.birth_date))::int,
         o.country, o.region, o.residence_type, o.origin_country, o.confession,
         o.practice_frequency, o.marital_status, o.profession,
         o.verified, o.is_premium, o.blur_photos, public.first_photo(o.id), o.created_at
  from public.profiles o
  where o.onboarding_completed and not o.paused
    and o.gender <> v_gender and o.id <> auth.uid()
    and not public.is_blocked(o.id)
    and exists (select 1 from public.profile_photos ph2 where ph2.user_id = o.id and ph2.status = 'approved')
    and o.birth_date <= current_date - make_interval(years => greatest(p_min_age, 18))
    and o.birth_date > current_date - make_interval(years => least(p_max_age, 90) + 1)
    and (p_country is null or o.country = p_country)
    and (p_confession is null or o.confession = p_confession)
    and (p_practice is null or o.practice_frequency = p_practice)
    and (p_cursor_created is null or (o.created_at, o.id) < (p_cursor_created, p_cursor_id))
  order by
    case when p_cursor_created is null
          and exists (select 1 from public.boosts b where b.user_id = o.id and b.ends_at > now())
         then 0 else 1 end,
    o.created_at desc, o.id desc
  limit least(greatest(p_limit, 1), 30);
end $$;