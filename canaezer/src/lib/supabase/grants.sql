-- Autoriser les utilisateurs connectés à utiliser les tables
-- (les règles de sécurité RLS décident ensuite de ce que chacun voit)

grant usage on schema public to authenticated;

grant select, update on public.profiles to authenticated;

grant select, insert, delete on public.blocks to authenticated;

grant select, insert, delete on public.profile_photos to authenticated;

grant select, insert on public.contact_requests to authenticated;

grant select, insert on public.reports to authenticated;

-- Autoriser l'exécution des deux fonctions utilisées par les règles
grant execute on function public.my_gender() to authenticated;
grant execute on function public.is_blocked(uuid) to authenticated;