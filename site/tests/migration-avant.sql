-- Remplit une base aux anciens noms, et garde une copie de ses lignes pour migration-apres.sql.
\set ON_ERROR_STOP on
set client_min_messages = warning;
\o /dev/null
select to_regclass('public.taches') is not null as roadmap \gset
\set A 'aaaaaaaa-0000-4000-8000-0000000000a1'
\set M 'cccccccc-0000-4000-8000-0000000000c1'
insert into auth.users values (:'A', 'a@migration.example'), (:'M', 'm@migration.example');
insert into public.membres values (:'M');
insert into public.evenements (nom) values ('vue_accueil'), ('compte_cree'), ('envoi');
insert into storage.objects values ('photos', :'A' || '/d0000000-0000-4000-8000-000000000001/ensemble.jpg', '2026-11-01');
-- Une demande neuve, un brouillon avec commentaire interne, un avis publié.
select set_config('request.jwt.claim.sub', :'A', false);
insert into public.demandes (id, type_bien, lieu, epoque, moment, doutes, description, photos, consentement)
select i, 'maison', 'Commune fictive', 'Avant 1949', 'Avant la visite', '{fissures,humidite}', 'd', array[:'A' || '/' || i || '/ensemble.jpg'], true
from unnest(array['d0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000003']::uuid[]) i;
select set_config('request.jwt.claim.sub', '', false);
update public.demandes set cree_le = '2026-11-02 10:00', statut = 'en cours', avis = 'expert urgent', vu = 'v', commentaire = 'INTERNE' where id::text like '%2';
update public.demandes set cree_le = '2026-11-03 10:00', statut = 'envoyée', avis = 'rien d''urgent', vu = 'v', inconnu = 'i', qui_appeler = 'q', questions = 'x',
  publie_le = '2026-11-04 10:00' where id::text like '%3';
\if :roadmap
update public.profils set is_admin = true where user_id = :'A';
insert into public.taches (titre, description, colonne, position, assigne_a, agent, compte_rendu, cree_par)
select 'carte ' || c, 'd', c, 1.5, :'A', a, 'r', :'A' from unnest(array['backlog', 'pret', 'en_cours', 'termine'], array['w1', 'w2', 'w3', null]) v(c, a);
alter table public.taches disable trigger user;
update public.taches set maj_le = '2026-11-05', cree_le = '2026-11-04';
update public.taches set terminee_le = '2026-11-05' where colonne = 'termine';
alter table public.taches enable trigger user;
\endif
create schema temoin;
create table temoin.lignes as
  select 'requests' as t, to_jsonb(x) as l from public.demandes x union all select 'events', to_jsonb(x) from public.evenements x
  union all select 'members', to_jsonb(x) from public.membres x union all select 'users', to_jsonb(x) from auth.users x
  union all select 'photos', to_jsonb(x) from storage.objects x;
\if :roadmap
insert into temoin.lignes select 'profiles', to_jsonb(x) from public.profils x union all select 'tasks', to_jsonb(x) from public.taches x;
\endif
