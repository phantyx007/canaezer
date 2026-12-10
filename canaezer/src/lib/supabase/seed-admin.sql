-- À exécuter UNE FOIS, à la main, dans le SQL Editor de Supabase.
-- Ce n'est pas une migration : ça dépend de ton compte.
-- Remplace l'adresse par celle du compte à promouvoir administrateur.

update public.profiles
set is_admin = true
where id = (select id from auth.users where email = 'ton-adresse@exemple.com');

-- Pour retirer le rôle :
-- update public.profiles
-- set is_admin = false
-- where id = (select id from auth.users where email = 'ton-adresse@exemple.com');