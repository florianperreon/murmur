-- À coller dans Supabase : SQL Editor > New query > Run. Peut être relancé sans risque.
-- Le public peut seulement déposer. Lecture : uniquement depuis le tableau de bord Supabase.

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

-- Comptage anonyme : ni identifiant, ni cookie.
create table if not exists public.evenements (
  id       bigint generated always as identity primary key,
  cree_le  timestamptz not null default now(),
  nom      text not null check (nom in ('vue_accueil', 'clic_commencer', 'debut_formulaire', 'envoi'))
);

alter table public.demandes   enable row level security;
alter table public.evenements enable row level security;

-- Droits minimaux : insertion seule, et seulement sur les colonnes du formulaire.
revoke all on public.demandes, public.evenements from anon, authenticated;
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
