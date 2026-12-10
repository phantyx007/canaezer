create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete cascade,
  kind text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique (user_id, actor_id, kind)
);
alter table public.notifications enable row level security;

create function public.notify_favorite() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  insert into public.notifications (user_id, actor_id, kind)
  values (new.target_id, new.user_id, 'favorite')
  on conflict (user_id, actor_id, kind) do nothing;
  return new;
end $$;
create trigger on_favorite after insert on public.favorites
  for each row execute function public.notify_favorite();

create function public.notify_request() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.notifications (user_id, actor_id, kind)
    values (new.receiver_id, new.sender_id, 'request')
    on conflict (user_id, actor_id, kind) do nothing;
  elsif new.status = 'accepted' and old.status <> 'accepted' then
    insert into public.notifications (user_id, actor_id, kind)
    values (new.sender_id, new.receiver_id, 'accepted')
    on conflict (user_id, actor_id, kind) do nothing;
  end if;
  return new;
end $$;
create trigger on_request after insert or update on public.contact_requests
  for each row execute function public.notify_request();

create function public.my_notifications()
returns table(id uuid, kind text, actor_id uuid, actor_name text,
  created_at timestamptz, is_read boolean)
language sql stable security definer set search_path to '' as $$
  select n.id, n.kind, n.actor_id, p.first_name, n.created_at, n.read_at is not null
  from public.notifications n
  join public.profiles p on p.id = n.actor_id
  where n.user_id = auth.uid() and not public.is_blocked(n.actor_id)
  order by n.created_at desc limit 50
$$;

create function public.read_notifications() returns void
language sql security definer set search_path to '' as $$
  update public.notifications set read_at = now()
  where user_id = auth.uid() and read_at is null
$$;

grant execute on function public.my_notifications(), public.read_notifications() to authenticated;