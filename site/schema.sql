-- À coller dans Supabase : SQL Editor > New query > Run. Peut être relancé sans risque.
-- Le public dépose, et relit un avis publié s'il en a la référence (fonction lire_avis).
-- Les membres de l'équipe (table membres) lisent, rédigent l'avis et suppriment.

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

-- Comptage anonyme : ni identifiant, ni cookie.
create table if not exists public.evenements (
  id       bigint generated always as identity primary key,
  cree_le  timestamptz not null default now(),
  nom      text not null check (nom in ('vue_accueil', 'clic_commencer', 'debut_formulaire', 'envoi'))
);

-- Comptes autorisés dans l'espace expert. Avoir un compte ne suffit pas, il faut être ici.
-- Après avoir créé le compte (Authentication > Users > Add user), exécuter à la main,
-- sans jamais l'enregistrer dans ce dépôt public :
--   insert into public.membres (user_id) select id from auth.users where email = 'ADRESSE';
create table if not exists public.membres (
  user_id  uuid primary key references auth.users (id) on delete cascade
);

alter table public.demandes   enable row level security;
alter table public.evenements enable row level security;
alter table public.membres    enable row level security;

-- Droits minimaux : insertion seule, et seulement sur les colonnes du formulaire.
revoke all on public.demandes, public.evenements, public.membres from anon, authenticated;
grant usage on schema public to anon;
grant insert (id, type_bien, lieu, epoque, moment, doutes, description, photos, email, consentement)
  on public.demandes to anon;
grant insert (nom) on public.evenements to anon;

drop policy if exists "depot public" on public.demandes;
create policy "depot public" on public.demandes for insert to anon
  with check (consentement and statut = 'nouvelle');

drop policy if exists "comptage public" on public.evenements;
create policy "comptage public" on public.evenements for insert to anon with check (true);

-- Photos : espace privé, JPEG de 5 Mo au plus.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "depot photos" on storage.objects;
create policy "depot photos" on storage.objects for insert to anon
  with check (bucket_id = 'photos' and name ~ '^[0-9a-f-]{36}/[0-9a-z-]{1,40}\.jpg$');

-- Espace expert. Un compte connecté ne voit de membres que sa propre ligne.
grant usage on schema public to authenticated;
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

-- Page de l'acheteur : l'avis d'une demande, par sa référence complète, et rien d'autre.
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
grant execute on function public.lire_avis(uuid) to anon;
