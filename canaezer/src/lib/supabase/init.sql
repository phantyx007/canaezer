-- =====================================================
-- CanaEzer : schéma initial
-- =====================================================

-- 1. PROFILS --------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text,
  gender text check (gender in ('homme','femme')),
  birth_date date,
  marital_status text check (marital_status in ('celibataire','divorce','veuf')),
  profession text,
  education text check (education in ('bac','bac2','bac3','bac5','doctorat','autre')),
  height_cm smallint check (height_cm between 120 and 230),
  residence_type text check (residence_type in ('afrique','diaspora')),
  country text,
  region text,
  confession text check (confession in ('catholique','protestant','evangelique','pentecotiste','orthodoxe','adventiste','autre')),
  practice_frequency text check (practice_frequency in ('chaque_semaine','plusieurs_fois_mois','occasionnel','rarement')),
  marriage_values text[] not null default '{}',
  seeking_traits text[] not null default '{}',
  wants_children text check (wants_children in ('oui','non','indifferent','deja')),
  bio text check (char_length(bio) <= 1000),
  discovery_source text,
  blur_photos boolean not null default false,
  onboarding_step smallint not null default 1,
  onboarding_completed boolean not null default false,
  verified boolean not null default false,
  is_premium boolean not null default false,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. BLOCAGES -------------------------------------------------
create table public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

-- 3. FONCTIONS UTILES -----------------------------------------
create function public.my_gender()
returns text language sql stable security definer set search_path = ''
as $$ select gender from public.profiles where id = auth.uid() $$;

create function public.is_blocked(other uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.blocks b
    where (b.blocker_id = auth.uid() and b.blocked_id = other)
       or (b.blocker_id = other and b.blocked_id = auth.uid())
  )
$$;

-- Création automatique du profil à l'inscription
create function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Règles de protection des profils
create function public.profiles_guard()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();

  if new.birth_date is not null
     and new.birth_date > (current_date - interval '18 years') then
    raise exception 'Il faut avoir au moins 18 ans';
  end if;

  if tg_op = 'UPDATE' then
    -- le genre est définitif
    if old.gender is not null and new.gender is distinct from old.gender then
      raise exception 'Le genre ne peut pas être modifié';
    end if;
    -- un utilisateur ne peut pas se vérifier ni se donner le premium
    if auth.uid() is not null then
      new.verified := old.verified;
      new.is_premium := old.is_premium;
    end if;
  end if;

  return new;
end;
$$;

create trigger profiles_guard_trigger
  before insert or update on public.profiles
  for each row execute function public.profiles_guard();

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.profiles_guard() from public, anon, authenticated;

-- 4. PHOTOS ---------------------------------------------------
create table public.profile_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null,
  position smallint not null check (position between 1 and 10),
  created_at timestamptz not null default now(),
  unique (user_id, position)
);

-- 5. DEMANDES DE CONTACT --------------------------------------
create table public.contact_requests (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  unique (sender_id, receiver_id),
  check (sender_id <> receiver_id)
);

-- 6. SIGNALEMENTS ---------------------------------------------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (reason in ('faux_profil','harcelement','contenu_inapproprie','arnaque','autre')),
  details text check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open','reviewed','closed')),
  created_at timestamptz not null default now(),
  check (reporter_id <> reported_id)
);

-- 7. SÉCURITÉ (RLS) -------------------------------------------
alter table public.profiles enable row level security;
alter table public.blocks enable row level security;
alter table public.profile_photos enable row level security;
alter table public.contact_requests enable row level security;
alter table public.reports enable row level security;

-- Profils
create policy "profil : lire le sien" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy "profil : lire les profils du sexe opposé" on public.profiles
  for select to authenticated
  using (
    onboarding_completed
    and (select public.my_gender()) is not null
    and gender <> (select public.my_gender())
    and not public.is_blocked(id)
  );

create policy "profil : modifier le sien" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Blocages
create policy "blocages : voir les siens" on public.blocks
  for select to authenticated using (blocker_id = (select auth.uid()));
create policy "blocages : créer" on public.blocks
  for insert to authenticated with check (blocker_id = (select auth.uid()));
create policy "blocages : supprimer" on public.blocks
  for delete to authenticated using (blocker_id = (select auth.uid()));

-- Photos (visibles si le profil est visible)
create policy "photos : lecture" on public.profile_photos
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (select 1 from public.profiles p where p.id = user_id)
  );
create policy "photos : ajout" on public.profile_photos
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "photos : suppression" on public.profile_photos
  for delete to authenticated using (user_id = (select auth.uid()));

-- Demandes de contact
create policy "demandes : voir les siennes" on public.contact_requests
  for select to authenticated
  using (sender_id = (select auth.uid()) or receiver_id = (select auth.uid()));

create policy "demandes : envoyer" on public.contact_requests
  for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and status = 'pending'
    and not public.is_blocked(receiver_id)
  );

create policy "demandes : répondre" on public.contact_requests
  for update to authenticated
  using (receiver_id = (select auth.uid()))
  with check (receiver_id = (select auth.uid()) and status in ('accepted','declined'));

revoke update on public.contact_requests from authenticated;
grant update (status, responded_at) on public.contact_requests to authenticated;

-- Signalements
create policy "signalements : créer" on public.reports
  for insert to authenticated with check (reporter_id = (select auth.uid()));
create policy "signalements : voir les siens" on public.reports
  for select to authenticated using (reporter_id = (select auth.uid()));

-- 8. INDEX DE PERFORMANCE -------------------------------------
create index profiles_discovery_idx on public.profiles (gender, country, region) where onboarding_completed;
create index profiles_birth_date_idx on public.profiles (birth_date) where onboarding_completed;
create index profiles_confession_idx on public.profiles (confession) where onboarding_completed;
create index profiles_created_idx on public.profiles (created_at desc) where onboarding_completed;
create index contact_requests_receiver_idx on public.contact_requests (receiver_id, status);
create index contact_requests_sender_idx on public.contact_requests (sender_id, created_at desc);
create index blocks_blocked_idx on public.blocks (blocked_id);
create index reports_reported_idx on public.reports (reported_id);