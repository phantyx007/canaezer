-- =====================================================
-- 006 : demandes de contact (quota) + messagerie
-- =====================================================

-- 1. Message d'introduction sur les demandes
alter table public.contact_requests
  add column message text check (char_length(message) <= 300);

-- Une seule demande possible entre deux personnes, quel que soit le sens
create unique index contact_requests_pair_idx
  on public.contact_requests (least(sender_id, receiver_id), greatest(sender_id, receiver_id));

-- 2. Les écritures passent désormais par des fonctions sécurisées
drop policy if exists "demandes : envoyer" on public.contact_requests;
drop policy if exists "demandes : répondre" on public.contact_requests;
revoke insert, update on public.contact_requests from authenticated;

-- 3. Messages
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.contact_requests(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index messages_conv_idx on public.messages (request_id, created_at desc);
create index messages_unread_idx on public.messages (request_id) where read_at is null;

alter table public.messages enable row level security;

-- 4. Fonctions utilitaires
create function public.first_photo(u uuid)
returns text language sql stable security definer set search_path = ''
as $$
  select ph.storage_path from public.profile_photos ph
  where ph.user_id = u and ph.status = 'approved'
  order by ph.position limit 1
$$;

create function public.is_participant(p_request uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.contact_requests r
    where r.id = p_request and r.status = 'accepted'
      and (r.sender_id = auth.uid() or r.receiver_id = auth.uid())
      and not public.is_blocked(
        case when r.sender_id = auth.uid() then r.receiver_id else r.sender_id end
      )
  )
$$;

-- 5. Règles de sécurité des messages
create policy "messages : lire" on public.messages
  for select to authenticated
  using (public.is_participant(request_id));

create policy "messages : écrire" on public.messages
  for insert to authenticated
  with check (sender_id = (select auth.uid()) and public.is_participant(request_id));

grant select, insert on public.messages to authenticated;

-- 6. Envoyer une demande (quota, photo validée, doublons)
create function public.send_contact_request(p_target uuid, p_message text default null)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  v_premium boolean;
  v_used int;
  v_msg text := nullif(btrim(coalesce(p_message, '')), '');
  v_existing record;
begin
  if me is null then return 'forbidden'; end if;

  -- évite qu'un utilisateur dépasse son quota avec des envois simultanés
  perform pg_advisory_xact_lock(hashtext(me::text));

  if v_msg is not null and char_length(v_msg) > 300 then return 'invalid'; end if;

  select p.is_premium into v_premium
  from public.profiles p
  where p.id = me and p.onboarding_completed;
  if v_premium is null then return 'forbidden'; end if;

  if not exists (
    select 1 from public.profile_photos ph
    where ph.user_id = me and ph.status = 'approved'
  ) then
    return 'no_photo';
  end if;

  if not public.can_view_profile(p_target) then return 'forbidden'; end if;

  select r.sender_id, r.status into v_existing
  from public.contact_requests r
  where (r.sender_id = me and r.receiver_id = p_target)
     or (r.sender_id = p_target and r.receiver_id = me)
  limit 1;

  if found then
    if v_existing.status = 'accepted' then return 'connected'; end if;
    if v_existing.sender_id = p_target and v_existing.status = 'pending' then
      return 'incoming';
    end if;
    return 'exists';
  end if;

  if not v_premium then
    select count(*) into v_used
    from public.contact_requests r
    where r.sender_id = me
      and r.created_at >= (date_trunc('day', now() at time zone 'utc') at time zone 'utc');
    if v_used >= 5 then return 'quota'; end if;
  end if;

  insert into public.contact_requests (sender_id, receiver_id, message)
  values (me, p_target, v_msg);

  return 'ok';
end;
$$;

-- 7. Quota du jour (-1 = illimité)
create function public.quota_status()
returns table (daily_limit int, used_today int)
language sql stable security definer set search_path = ''
as $$
  select
    case when p.is_premium then -1 else 5 end,
    (select count(*)::int from public.contact_requests r
      where r.sender_id = p.id
        and r.created_at >= (date_trunc('day', now() at time zone 'utc') at time zone 'utc'))
  from public.profiles p
  where p.id = auth.uid()
$$;

-- 8. Répondre à une demande
create function public.respond_contact_request(p_request uuid, p_accept boolean)
returns text
language plpgsql security definer set search_path = ''
as $$
begin
  update public.contact_requests r
     set status = case when p_accept then 'accepted' else 'declined' end,
         responded_at = now()
   where r.id = p_request
     and r.receiver_id = auth.uid()
     and r.status = 'pending'
     and not public.is_blocked(r.sender_id);

  if not found then return 'invalid'; end if;
  return 'ok';
end;
$$;

-- 9. Listes de demandes (reçues en attente / envoyées)
create function public.my_requests(p_box text)
returns table (
  request_id uuid, status text, message text, created_at timestamptz,
  other_id uuid, first_name text, age_years int, country text, region text,
  confession text, verified boolean, is_premium boolean, blur_photos boolean,
  photo_path text
)
language sql stable security definer set search_path = ''
as $$
  select
    r.id, r.status, r.message, r.created_at,
    o.id, o.first_name,
    extract(year from age(current_date, o.birth_date))::int,
    o.country, o.region, o.confession, o.verified, o.is_premium, o.blur_photos,
    public.first_photo(o.id)
  from public.contact_requests r
  join public.profiles o
    on o.id = case when p_box = 'received' then r.sender_id else r.receiver_id end
  where case
          when p_box = 'received'
            then (r.receiver_id = auth.uid() and r.status = 'pending')
          else r.sender_id = auth.uid()
        end
    and not public.is_blocked(o.id)
  order by r.created_at desc
  limit 100
$$;

-- 10. Liste des conversations
create function public.my_conversations()
returns table (
  request_id uuid, other_id uuid, first_name text, age_years int,
  verified boolean, blur_photos boolean, photo_path text,
  last_body text, last_at timestamptz, last_from_me boolean, unread_count int
)
language sql stable security definer set search_path = ''
as $$
  select
    r.id, o.id, o.first_name,
    extract(year from age(current_date, o.birth_date))::int,
    o.verified, o.blur_photos, public.first_photo(o.id),
    lm.body,
    coalesce(lm.created_at, r.responded_at),
    (lm.sender_id = auth.uid()),
    (select count(*)::int from public.messages m
      where m.request_id = r.id and m.sender_id <> auth.uid() and m.read_at is null)
  from public.contact_requests r
  join public.profiles o
    on o.id = case when r.sender_id = auth.uid() then r.receiver_id else r.sender_id end
  left join lateral (
    select m.body, m.created_at, m.sender_id
    from public.messages m
    where m.request_id = r.id
    order by m.created_at desc
    limit 1
  ) lm on true
  where r.status = 'accepted'
    and (r.sender_id = auth.uid() or r.receiver_id = auth.uid())
    and not public.is_blocked(o.id)
  order by coalesce(lm.created_at, r.responded_at) desc nulls last
  limit 100
$$;

-- 11. En-tête d'une conversation
create function public.get_conversation(p_request uuid)
returns table (
  other_id uuid, first_name text, age_years int,
  verified boolean, blur_photos boolean, photo_path text
)
language sql stable security definer set search_path = ''
as $$
  select
    o.id, o.first_name,
    extract(year from age(current_date, o.birth_date))::int,
    o.verified, o.blur_photos, public.first_photo(o.id)
  from public.contact_requests r
  join public.profiles o
    on o.id = case when r.sender_id = auth.uid() then r.receiver_id else r.sender_id end
  where r.id = p_request
    and r.status = 'accepted'
    and (r.sender_id = auth.uid() or r.receiver_id = auth.uid())
    and not public.is_blocked(o.id)
$$;

-- 12. Marquer les messages reçus comme lus
create function public.mark_conversation_read(p_request uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_participant(p_request) then return; end if;
  update public.messages m
     set read_at = now()
   where m.request_id = p_request
     and m.sender_id <> auth.uid()
     and m.read_at is null;
end;
$$;

-- 13. Pastilles de notification
create function public.unread_counts()
returns table (pending_requests int, unread_messages int)
language sql stable security definer set search_path = ''
as $$
  select
    (select count(*)::int from public.contact_requests r
      where r.receiver_id = auth.uid() and r.status = 'pending'
        and not public.is_blocked(r.sender_id)),
    (select count(*)::int from public.messages m
      join public.contact_requests r on r.id = m.request_id
      where r.status = 'accepted'
        and (r.sender_id = auth.uid() or r.receiver_id = auth.uid())
        and m.sender_id <> auth.uid()
        and m.read_at is null
        and not public.is_blocked(m.sender_id))
$$;

-- 14. Droits d'exécution : uniquement les utilisateurs connectés
revoke execute on function public.first_photo(uuid) from public, anon, authenticated;
revoke execute on function public.is_participant(uuid) from public, anon;
revoke execute on function public.send_contact_request(uuid, text) from public, anon;
revoke execute on function public.quota_status() from public, anon;
revoke execute on function public.respond_contact_request(uuid, boolean) from public, anon;
revoke execute on function public.my_requests(text) from public, anon;
revoke execute on function public.my_conversations() from public, anon;
revoke execute on function public.get_conversation(uuid) from public, anon;
revoke execute on function public.mark_conversation_read(uuid) from public, anon;
revoke execute on function public.unread_counts() from public, anon;

grant execute on function public.is_participant(uuid) to authenticated;
grant execute on function public.send_contact_request(uuid, text) to authenticated;
grant execute on function public.quota_status() to authenticated;
grant execute on function public.respond_contact_request(uuid, boolean) to authenticated;
grant execute on function public.my_requests(text) to authenticated;
grant execute on function public.my_conversations() to authenticated;
grant execute on function public.get_conversation(uuid) to authenticated;
grant execute on function public.mark_conversation_read(uuid) to authenticated;
grant execute on function public.unread_counts() to authenticated;

-- 15. Temps réel
alter publication supabase_realtime add table public.messages;