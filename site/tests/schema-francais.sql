-- Copie figée de schema.sql avant le passage aux noms anglais : point de départ des essais de migration
-- de `just sql`. Ne jamais l'exécuter sur le vrai projet, ni la modifier.

-- À coller dans Supabase : SQL Editor > New query > Run. Peut être relancé sans risque.
-- Un acheteur connecté dépose, retrouve et supprime ses demandes, et rien de celles des autres.
-- Un avis publié se relit sans compte, avec sa référence complète (fonction lire_avis).
-- Les membres de l'équipe (table membres) lisent tout, rédigent l'avis et suppriment.
-- Les admins (profils.is_admin) ont la roadmap, et rien de plus.

create table if not exists public.demandes (
  id            uuid primary key,
  cree_le       timestamptz not null default now(),
  type_bien     text not null check (type_bien in ('maison', 'appartement')),
  lieu          text check (char_length(lieu) <= 200),
  epoque        text not null check (char_length(epoque) <= 40),
  moment        text not null check (char_length(moment) <= 40),
  doutes        text[] not null check (cardinality(doutes) between 1 and 5),
  description   text check (char_length(description) <= 2000),
  photos        text[] not null check (cardinality(photos) between 1 and 12),
  email         text not null check (char_length(email) <= 200 and email like '%_@_%'),
  consentement  boolean not null check (consentement),
  -- Remplis par l'équipe :
  statut        text not null default 'nouvelle' check (statut in ('nouvelle', 'en cours', 'envoyée')),
  avis          text check (avis in ('rien d''urgent', 'expert recommandé', 'expert urgent')),
  commentaire   text
);

-- L'avis rédigé par l'expert. Visible de l'acheteur seulement si publie_le est rempli.
alter table public.demandes
  add column if not exists vu          text check (char_length(vu) <= 2000),
  add column if not exists inconnu     text check (char_length(inconnu) <= 2000),
  add column if not exists qui_appeler text check (char_length(qui_appeler) <= 2000),
  add column if not exists questions   text check (char_length(questions) <= 2000),
  add column if not exists publie_le   timestamptz;

alter table public.demandes drop constraint if exists avis_publie_complet;
alter table public.demandes add constraint avis_publie_complet check (
  publie_le is null or (
    avis is not null and coalesce(btrim(vu), '') <> '' and coalesce(btrim(inconnu), '') <> ''
    and (avis = 'rien d''urgent' or coalesce(btrim(qui_appeler), '') <> '')
  )
);

-- Le compte qui dépose. Une demande reçue avant les comptes n'en a pas : elle reste lisible par
-- l'équipe, et la colonne ne devient obligatoire qu'une fois ces demandes supprimées.
alter table public.demandes add column if not exists user_id uuid references auth.users (id) on delete cascade;
alter table public.demandes alter column user_id set default auth.uid();
create index if not exists demandes_user_id on public.demandes (user_id);
do $$ begin
  if not exists (select 1 from public.demandes where user_id is null) then
    alter table public.demandes alter column user_id set not null;
  end if;
end $$;

-- Au dépôt, la base fixe elle-même le compte et l'e-mail, et contrôle les photos et le nombre de demandes.
create or replace function public.preparer_demande() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.user_id := auth.uid();
  select u.email into new.email from auth.users u where u.id = new.user_id;
  if new.user_id is null or coalesce(new.email, '') = '' then
    raise exception 'compte_requis' using errcode = '42501';
  end if;
  if exists (select 1 from unnest(new.photos) p
             where p is null or p !~ ('^' || new.user_id || '/' || new.id || '/[0-9a-z-]{1,40}\.jpg$')) then
    raise exception 'photos_hors_dossier' using errcode = '23514';
  end if;
  -- Verrou par compte : des dépôts simultanés ne dépassent pas la limite. La demande elle-même n'est
  -- pas comptée : un second essai d'envoi reçoit « déjà enregistrée » (23505), pas « limite atteinte ».
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  if (select count(*) from public.demandes d where d.user_id = new.user_id and d.id <> new.id) >= 10 then
    raise exception 'limite_demandes' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.preparer_demande() from public, anon, authenticated;

drop trigger if exists preparer_demande on public.demandes;
create trigger preparer_demande before insert on public.demandes
  for each row execute function public.preparer_demande();

-- Comptage anonyme : ni identifiant, ni cookie.
create table if not exists public.evenements (
  id       bigint generated always as identity primary key,
  cree_le  timestamptz not null default now(),
  nom      text not null
);
alter table public.evenements drop constraint if exists evenements_nom_check;
alter table public.evenements add constraint evenements_nom_check
  check (nom in ('vue_accueil', 'clic_commencer', 'debut_formulaire', 'compte_cree', 'envoi'));

-- Comptes autorisés dans l'espace expert. Tout compte est acheteur ; l'expert est en plus ici.
-- Une fois son compte créé, exécuter à la main, sans jamais l'enregistrer dans ce dépôt public :
--   insert into public.membres (user_id) select id from auth.users where email = 'ADRESSE';
create table if not exists public.membres (
  user_id  uuid primary key references auth.users (id) on delete cascade
);

alter table public.demandes   enable row level security;
alter table public.evenements enable row level security;
alter table public.membres    enable row level security;

-- Droits minimaux : on repart de zéro. Les politiques du dépôt sans compte disparaissent.
revoke all on public.demandes, public.evenements, public.membres from anon, authenticated;
grant usage on schema public to anon, authenticated;
drop policy if exists "depot public" on public.demandes;
drop policy if exists "depot photos" on storage.objects;

-- Acheteur : dépôt pour soi, sur les seules colonnes du formulaire. Pas de lecture directe : elle
-- montrerait le brouillon de l'avis. Il passe par mes_demandes() et supprimer_demande().
grant insert (id, type_bien, lieu, epoque, moment, doutes, description, photos, consentement)
  on public.demandes to authenticated;
drop policy if exists "depot acheteur" on public.demandes;
create policy "depot acheteur" on public.demandes for insert to authenticated
  with check (user_id = (select auth.uid()) and consentement and statut = 'nouvelle');

grant insert (nom) on public.evenements to anon, authenticated;
drop policy if exists "comptage public" on public.evenements;
create policy "comptage public" on public.evenements for insert to anon, authenticated with check (true);

-- Photos : espace privé, JPEG de 5 Mo au plus.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Au plus 200 photos par compte (10 demandes de 12 photos, et de la marge pour les essais).
create or replace function public.place_pour_photo() returns boolean
language sql stable security definer set search_path = ''
as $$
  select count(*) < 200 from storage.objects o
  where o.bucket_id = 'photos' and split_part(o.name, '/', 1) = auth.uid()::text
$$;
revoke all on function public.place_pour_photo() from public, anon, authenticated;
grant execute on function public.place_pour_photo() to authenticated;

-- Acheteur : son seul dossier, <compte>/<demande>/<vue>.jpg.
drop policy if exists "depot photos acheteur" on storage.objects;
create policy "depot photos acheteur" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and public.place_pour_photo()
    and name ~ ('^' || (select auth.uid()) || '/[0-9a-f-]{36}/[0-9a-z-]{1,40}\.jpg$'));

drop policy if exists "lecture photos acheteur" on storage.objects;
create policy "lecture photos acheteur" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and split_part(name, '/', 1) = (select auth.uid())::text);

drop policy if exists "effacement photos acheteur" on storage.objects;
create policy "effacement photos acheteur" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and split_part(name, '/', 1) = (select auth.uid())::text);

-- Espace expert. Un compte connecté ne voit de membres que sa propre ligne. Les droits ci-dessous
-- sont donnés à tout compte, et les politiques les réservent aux membres.
grant select on public.membres, public.demandes, public.evenements to authenticated;
grant update (statut, avis, vu, inconnu, qui_appeler, questions, publie_le) on public.demandes to authenticated;
grant delete on public.demandes to authenticated;

drop policy if exists "sa propre ligne" on public.membres;
create policy "sa propre ligne" on public.membres for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "lecture membres" on public.demandes;
create policy "lecture membres" on public.demandes for select to authenticated
  using (exists (select 1 from public.membres m where m.user_id = (select auth.uid())));

drop policy if exists "avis membres" on public.demandes;
create policy "avis membres" on public.demandes for update to authenticated
  using (exists (select 1 from public.membres m where m.user_id = (select auth.uid())))
  with check (exists (select 1 from public.membres m where m.user_id = (select auth.uid())));

drop policy if exists "effacement membres" on public.demandes;
create policy "effacement membres" on public.demandes for delete to authenticated
  using (exists (select 1 from public.membres m where m.user_id = (select auth.uid())));

drop policy if exists "comptage membres" on public.evenements;
create policy "comptage membres" on public.evenements for select to authenticated
  using (exists (select 1 from public.membres m where m.user_id = (select auth.uid())));

-- Lecture nécessaire aux adresses signées ; lecture et suppression à l'effacement.
drop policy if exists "lecture photos membres" on storage.objects;
create policy "lecture photos membres" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and exists (select 1 from public.membres m where m.user_id = (select auth.uid())));

drop policy if exists "effacement photos membres" on storage.objects;
create policy "effacement photos membres" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and exists (select 1 from public.membres m where m.user_id = (select auth.uid())));

-- Photos d'aucune demande, vieilles de plus d'un jour (envoi abandonné, photo remplacée, compte
-- supprimé). Droits de l'appelant ; rien pour un non-membre.
create or replace function public.photos_sans_demande() returns setof text
language sql stable security invoker set search_path = ''
as $$
  select o.name from storage.objects o
  where o.bucket_id = 'photos' and o.created_at < now() - interval '1 day'
    and exists (select 1 from public.membres m where m.user_id = auth.uid())
    and not exists (select 1 from public.demandes d where o.name = any (d.photos))
  order by o.name limit 500
$$;
revoke all on function public.photos_sans_demande() from public, anon, authenticated;
grant execute on function public.photos_sans_demande() to authenticated;

-- Compte de l'acheteur : ses demandes, l'avis seulement s'il est publié, jamais le commentaire interne.
create or replace function public.mes_demandes()
returns table (id uuid, cree_le timestamptz, type_bien text, lieu text, doutes text[], photos text[],
               avis text, publie_le timestamptz)
language sql stable security definer set search_path = ''
as $$
  select d.id, d.cree_le, d.type_bien, d.lieu, d.doutes, d.photos,
         case when d.publie_le is not null then d.avis end, d.publie_le
  from public.demandes d where d.user_id = auth.uid() order by d.cree_le desc
$$;
revoke all on function public.mes_demandes() from public, anon, authenticated;
grant execute on function public.mes_demandes() to authenticated;

-- Vrai si une demande de l'appelant a été supprimée. Les photos se suppriment avant, par Storage.
create or replace function public.supprimer_demande(ref uuid) returns boolean
language sql volatile security definer set search_path = ''
as $$
  with efface as (delete from public.demandes d where d.id = ref and d.user_id = auth.uid() returning 1)
  select exists (select 1 from efface)
$$;
revoke all on function public.supprimer_demande(uuid) from public, anon, authenticated;
grant execute on function public.supprimer_demande(uuid) to authenticated;

-- Page de l'avis : l'avis d'une demande, par sa référence complète, et rien d'autre.
-- Avant publication, seuls doutes et type_bien sont remplis.
create or replace function public.lire_avis(ref uuid)
returns table (avis text, vu text, inconnu text, qui_appeler text, questions text,
               publie_le timestamptz, doutes text[], type_bien text)
language sql stable security definer set search_path = ''
as $$
  select p.avis, p.vu, p.inconnu, p.qui_appeler, p.questions, p.publie_le, d.doutes, d.type_bien
  from public.demandes d
  left join public.demandes p on p.id = d.id and p.publie_le is not null
  where d.id = ref
$$;
revoke all on function public.lire_avis(uuid) from public, anon, authenticated;
grant execute on function public.lire_avis(uuid) to anon, authenticated;

-- ROADMAP, pour les admins seulement.

-- Une ligne par compte. is_admin ne se change que dans le tableau de bord Supabase (Table Editor >
-- profils) : aucun compte connecté n'a le droit d'écrire ici. Un compte lit sa seule ligne.
create table if not exists public.profils (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  is_admin  boolean not null default false
);
alter table public.profils enable row level security;
revoke all on public.profils from anon, authenticated;
grant select on public.profils to authenticated;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'profils'
                 and policyname = 'son propre profil') then
    create policy "son propre profil" on public.profils for select to authenticated
      using (user_id = (select auth.uid()));
  end if;
end $$;

-- À l'inscription. Rien n'est lu du client, et une erreur ici n'empêche jamais de créer le compte :
-- le profil manquant est ajouté en relançant ce fichier.
create or replace function public.creer_profil() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profils (user_id) values (new.id) on conflict do nothing;
  return null;
exception when others then
  raise warning 'profil_non_cree : %', sqlerrm;
  return null;
end $$;
revoke all on function public.creer_profil() from public, anon, authenticated;
create or replace trigger creer_profil after insert on auth.users
  for each row execute function public.creer_profil();

insert into public.profils (user_id) select u.id from auth.users u on conflict do nothing;

create or replace function public.est_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profils p where p.user_id = auth.uid() and p.is_admin)
$$;
revoke all on function public.est_admin() from public, anon, authenticated;
grant execute on function public.est_admin() to authenticated;

-- Personnes à qui affecter une carte. Rien pour un non-admin.
create or replace function public.admins()
returns table (user_id uuid, email text)
language sql stable security definer set search_path = ''
as $$
  select u.id, u.email::text
  from public.profils p join auth.users u on u.id = p.user_id
  where p.is_admin and public.est_admin()
  order by u.email
$$;
revoke all on function public.admins() from public, anon, authenticated;
grant execute on function public.admins() to authenticated;

-- Position : plus petite = plus prioritaire. Infini et NaN sont refusés, ils cassent le tri.
create table if not exists public.taches (
  id            uuid primary key default gen_random_uuid(),
  titre         text not null check (char_length(titre) <= 120 and titre ~ '\S'),
  description   text check (char_length(description) <= 4000),
  colonne       text not null default 'backlog' check (colonne in ('backlog', 'pret', 'en_cours', 'termine')),
  position      double precision not null check (position > '-infinity' and position < 'infinity'),
  assigne_a     uuid references auth.users (id) on delete set null,
  -- Écrits par le coordinateur seul, hors du site :
  agent         text check (agent in ('w1', 'w2', 'w3')),
  compte_rendu  text check (char_length(compte_rendu) <= 4000),
  -- Écrits par la base :
  cree_par      uuid default auth.uid() references auth.users (id) on delete set null,
  cree_le       timestamptz not null default now(),
  maj_le        timestamptz not null default now(),
  terminee_le   timestamptz
);
alter table public.taches enable row level security;
revoke all on public.taches from anon, authenticated;
grant select, delete on public.taches to authenticated;
grant insert (titre, description, colonne, position, assigne_a),
      update (titre, description, colonne, position, assigne_a) on public.taches to authenticated;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'taches'
                 and policyname = 'roadmap admins') then
    create policy "roadmap admins" on public.taches for all to authenticated
      using ((select public.est_admin())) with check ((select public.est_admin()));
  end if;
end $$;

create or replace function public.dater_tache() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.maj_le := now();
  if new.colonne is distinct from 'termine' then
    new.terminee_le := null;
  elsif tg_op = 'INSERT' or old.colonne <> 'termine' then
    new.terminee_le := now();
  else
    new.terminee_le := old.terminee_le;
  end if;
  return new;
end $$;
revoke all on function public.dater_tache() from public, anon, authenticated;
create or replace trigger dater_tache before insert or update on public.taches
  for each row execute function public.dater_tache();

-- Après l'écriture, donc après le contrôle des droits : un non-admin ne peut pas s'en servir pour
-- savoir qui est admin. Une carte déjà affectée à un ancien admin reste modifiable.
create or replace function public.controler_tache() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.assigne_a is not null and (tg_op = 'INSERT' or new.assigne_a is distinct from old.assigne_a)
     and not exists (select 1 from public.profils p where p.user_id = new.assigne_a and p.is_admin) then
    raise exception 'assigne_non_admin' using errcode = '23514';
  end if;
  if tg_op = 'INSERT' then
    -- Verrou : des créations simultanées ne dépassent pas la limite.
    perform pg_advisory_xact_lock(hashtextextended('public.taches', 0));
    if (select count(*) from public.taches) > 500 then
      raise exception 'limite_taches' using errcode = 'P0001';
    end if;
  end if;
  return null;
end $$;
revoke all on function public.controler_tache() from public, anon, authenticated;
create or replace trigger controler_tache after insert or update on public.taches
  for each row execute function public.controler_tache();
