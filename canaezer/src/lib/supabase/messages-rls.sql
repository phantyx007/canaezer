alter table public.messages enable row level security;

drop policy if exists "messages : lire (participants)" on public.messages;
create policy "messages : lire (participants)" on public.messages
  for select to authenticated
  using (public.is_participant(request_id));

drop policy if exists "messages : envoyer (participants)" on public.messages;
create policy "messages : envoyer (participants)" on public.messages
  for insert to authenticated
  with check (sender_id = auth.uid() and public.is_participant(request_id));

grant select, insert on public.messages to authenticated;