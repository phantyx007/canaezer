-- Espace privé pour les photos de profil
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'profile-photos', 'profile-photos', false, 2097152,
  array['image/webp','image/jpeg','image/png']
)
on conflict (id) do nothing;

-- Chaque utilisateur gère uniquement son propre dossier
create policy "photos storage : lire les siennes" on storage.objects
  for select to authenticated
  using (bucket_id = 'profile-photos'
         and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "photos storage : ajouter" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'profile-photos'
              and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "photos storage : remplacer" on storage.objects
  for update to authenticated
  using (bucket_id = 'profile-photos'
         and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "photos storage : supprimer" on storage.objects
  for delete to authenticated
  using (bucket_id = 'profile-photos'
         and (storage.foldername(name))[1] = (select auth.uid())::text);