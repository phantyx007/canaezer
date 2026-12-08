grant select, insert, delete on table public.favorites to authenticated;

create function public.my_stats()
returns table(visitors integer, favorites integer, requests integer)
language sql stable security definer set search_path to '' as $$
  select
    (select count(distinct v.viewer_id)::int from public.profile_views v
      where v.target_id = auth.uid()
        and v.viewed_at >= now() - interval '7 days'),
    (select count(*)::int from public.favorites f
      where f.target_id = auth.uid()
        and f.created_at >= now() - interval '7 days'),
    (select count(*)::int from public.contact_requests r
      where r.receiver_id = auth.uid()
        and r.created_at >= now() - interval '7 days')
$$;

grant execute on function public.my_stats() to authenticated;