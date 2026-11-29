-- À coller dans Supabase : SQL Editor > New query > Run. Peut être relancé sans risque.
-- Un acheteur connecté dépose, retrouve et supprime ses demandes, et rien de celles des autres.
-- Un avis publié se relit sans compte, avec sa référence complète (fonction read_opinion).
-- Les membres de l'équipe (table members) lisent tout, rédigent l'avis et suppriment.
-- Les admins (profiles.is_admin) ont la roadmap, et rien de plus.

-- ========== PASSAGE AUX NOMS ANGLAIS : début ==========
-- Une base aux anciens noms est renommée sur place, ses lignes gardées. Sans effet sur les autres.
-- Les anciennes fonctions, politiques et déclencheurs sont retirés, et recréés plus bas.
do $$
declare
  r record;
  c record;
begin
  for r in select * from (values ('demandes', 'requests'), ('evenements', 'events'), ('membres', 'members'),
                                 ('profils', 'profiles'), ('taches', 'tasks')) v(ancien, nouveau)
           where to_regclass('public.' || v.ancien) is not null loop
    if to_regclass('public.' || r.nouveau) is not null then
      raise exception 'public.% et public.% existent toutes les deux : rien n''a été changé, à régler à la main.', r.ancien, r.nouveau;
    end if;
    execute format('alter table public.%I rename to %I', r.ancien, r.nouveau);
    for c in select conname from pg_constraint
             where conrelid = to_regclass('public.' || r.nouveau) and starts_with(conname, r.ancien || '_') loop
      execute format('alter table public.%I rename constraint %I to %I', r.nouveau, c.conname,
                     r.nouveau || substr(c.conname, length(r.ancien) + 1));
    end loop;
  end loop;

  for r in select schemaname, tablename, policyname from pg_policies
           where (schemaname = 'public' or (schemaname = 'storage' and tablename = 'objects'))
             and policyname in ('depot public', 'depot photos', 'depot acheteur', 'comptage public',
               'depot photos acheteur', 'lecture photos acheteur', 'effacement photos acheteur',
               'sa propre ligne', 'lecture membres', 'avis membres', 'effacement membres', 'comptage membres',
               'lecture photos membres', 'effacement photos membres', 'son propre profil', 'roadmap admins') loop
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;

  -- cascade : le déclencheur part avec sa fonction, même sur auth.users, qui n'est pas à nous.
  for r in select p.oid::regprocedure as f from pg_proc p
           where p.pronamespace = 'public'::regnamespace
             and p.proname in ('lire_avis', 'mes_demandes', 'supprimer_demande', 'photos_sans_demande',
               'place_pour_photo', 'preparer_demande', 'creer_profil', 'est_admin', 'admins',
               'dater_tache', 'controler_tache') loop
    execute format('drop function %s cascade', r.f);
  end loop;

  for r in select v.* from (values
             ('requests', 'cree_le', 'created_at'), ('requests', 'type_bien', 'property_type'),
             ('requests', 'lieu', 'location'), ('requests', 'epoque', 'construction_period'),
             ('requests', 'moment', 'purchase_stage'), ('requests', 'doutes', 'concerns'),
             ('requests', 'consentement', 'consent'), ('requests', 'statut', 'status'),
             ('requests', 'avis', 'verdict'), ('requests', 'commentaire', 'internal_note'),
             ('requests', 'vu', 'observed'), ('requests', 'inconnu', 'unknown'),
             ('requests', 'qui_appeler', 'who_to_call'), ('requests', 'publie_le', 'published_at'),
             ('events', 'cree_le', 'created_at'), ('events', 'nom', 'name'),
             ('tasks', 'titre', 'title'), ('tasks', 'colonne', 'status'), ('tasks', 'assigne_a', 'assignee_id'),
             ('tasks', 'compte_rendu', 'report'), ('tasks', 'cree_par', 'created_by'),
             ('tasks', 'cree_le', 'created_at'), ('tasks', 'maj_le', 'updated_at'),
             ('tasks', 'terminee_le', 'completed_at')) v(t, ancien, nouveau)
           join pg_attribute a on a.attrelid = to_regclass('public.' || v.t) and a.attname = v.ancien
                              and not a.attisdropped loop
    execute format('alter table public.%I rename column %I to %I', r.t, r.ancien, r.nouveau);
    for c in select conname, r.t || '_' || r.nouveau || substr(conname, length(r.t || '_' || r.ancien) + 1) as nouveau
             from pg_constraint where conrelid = to_regclass('public.' || r.t)
               and conname in (r.t || '_' || r.ancien || '_check', r.t || '_' || r.ancien || '_fkey') loop
      execute format('alter table public.%I rename constraint %I to %I', r.t, c.conname, c.nouveau);
    end loop;
  end loop;

  alter index if exists public.demandes_user_id rename to requests_user_id;
  alter sequence if exists public.evenements_id_seq rename to events_id_seq;
  alter table if exists public.requests drop constraint if exists avis_publie_complet;

  if exists (select 1 from pg_constraint where conrelid = to_regclass('public.tasks')
             and conname = 'tasks_status_check' and pg_get_constraintdef(oid) like '%pret%') then
    alter table public.tasks drop constraint tasks_status_check;
    update public.tasks set status = case status when 'pret' then 'ready' when 'en_cours' then 'in_progress' else 'done' end
      where status in ('pret', 'en_cours', 'termine');
    alter table public.tasks add constraint tasks_status_check
      check (status in ('backlog', 'ready', 'in_progress', 'done'));
  end if;
end $$;
-- ========== PASSAGE AUX NOMS ANGLAIS : fin ==========

create table if not exists public.requests (
  id                   uuid primary key,
  created_at           timestamptz not null default now(),
  property_type        text not null check (property_type in ('maison', 'appartement')),
  location             text check (char_length(location) <= 200),
  construction_period  text not null check (char_length(construction_period) <= 40),
  purchase_stage       text not null check (char_length(purchase_stage) <= 40),
  concerns             text[] not null check (cardinality(concerns) between 1 and 5),
  description          text check (char_length(description) <= 2000),
  photos               text[] not null check (cardinality(photos) between 1 and 12),
  email                text not null check (char_length(email) <= 200 and email like '%_@_%'),
  consent              boolean not null check (consent),
  -- Remplis par l'équipe :
  status               text not null default 'nouvelle' check (status in ('nouvelle', 'en cours', 'envoyée')),
  verdict              text check (verdict in ('rien d''urgent', 'expert recommandé', 'expert urgent')),
  internal_note        text
);

-- L'avis rédigé par l'expert. Visible de l'acheteur seulement si published_at est rempli.
alter table public.requests
  add column if not exists observed      text check (char_length(observed) <= 2000),
  add column if not exists unknown       text check (char_length(unknown) <= 2000),
  add column if not exists who_to_call   text check (char_length(who_to_call) <= 2000),
  add column if not exists questions     text check (char_length(questions) <= 2000),
  add column if not exists published_at  timestamptz;

alter table public.requests drop constraint if exists published_verdict_complete;
alter table public.requests add constraint published_verdict_complete check (
  published_at is null or (
    verdict is not null and coalesce(btrim(observed), '') <> '' and coalesce(btrim(unknown), '') <> ''
    and (verdict = 'rien d''urgent' or coalesce(btrim(who_to_call), '') <> '')
  )
);

-- Le compte qui dépose. Une demande reçue avant les comptes n'en a pas : elle reste lisible par
-- l'équipe, et la colonne ne devient obligatoire qu'une fois ces demandes supprimées.
alter table public.requests add column if not exists user_id uuid references auth.users (id) on delete cascade;
alter table public.requests alter column user_id set default auth.uid();
create index if not exists requests_user_id on public.requests (user_id);
do $$ begin
  if not exists (select 1 from public.requests where user_id is null) then
    alter table public.requests alter column user_id set not null;
  end if;
end $$;

-- Au dépôt, la base fixe elle-même le compte et l'e-mail, et contrôle les photos et le nombre de demandes.
create or replace function public.prepare_request() returns trigger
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
  if (select count(*) from public.requests d where d.user_id = new.user_id and d.id <> new.id) >= 10 then
    raise exception 'limite_demandes' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.prepare_request() from public, anon, authenticated;

drop trigger if exists prepare_request on public.requests;
create trigger prepare_request before insert on public.requests
  for each row execute function public.prepare_request();

-- Comptage anonyme : ni identifiant, ni cookie.
create table if not exists public.events (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  name        text not null
);
alter table public.events drop constraint if exists events_name_check;
alter table public.events add constraint events_name_check
  check (name in ('vue_accueil', 'clic_commencer', 'debut_formulaire', 'compte_cree', 'envoi'));

-- Comptes autorisés dans l'espace expert. Tout compte est acheteur ; l'expert est en plus ici.
-- Une fois son compte créé, exécuter à la main, sans jamais l'enregistrer dans ce dépôt public :
--   insert into public.members (user_id) select id from auth.users where email = 'ADRESSE';
create table if not exists public.members (
  user_id  uuid primary key references auth.users (id) on delete cascade
);

alter table public.requests enable row level security;
alter table public.events   enable row level security;
alter table public.members  enable row level security;

-- Droits minimaux : on repart de zéro.
revoke all on public.requests, public.events, public.members from anon, authenticated;
grant usage on schema public to anon, authenticated;

-- Acheteur : dépôt pour soi, sur les seules colonnes du formulaire. Pas de lecture directe : elle
-- montrerait le brouillon de l'avis. Il passe par my_requests() et delete_request().
grant insert (id, property_type, location, construction_period, purchase_stage, concerns, description, photos, consent)
  on public.requests to authenticated;
drop policy if exists "requests insert own" on public.requests;
create policy "requests insert own" on public.requests for insert to authenticated
  with check (user_id = (select auth.uid()) and consent and status = 'nouvelle');

grant insert (name) on public.events to anon, authenticated;
drop policy if exists "events insert public" on public.events;
create policy "events insert public" on public.events for insert to anon, authenticated with check (true);

-- Photos : espace privé, JPEG de 5 Mo au plus.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Au plus 200 photos par compte (10 demandes de 12 photos, et de la marge pour les essais). Aucune pour un
-- compte supprimé, dont le jeton reste valable jusqu'à une heure.
create or replace function public.has_photo_quota() returns boolean
language sql stable security definer set search_path = ''
as $$
  select count(*) < 200 and exists (select 1 from auth.users u where u.id = auth.uid()) from storage.objects o
  where o.bucket_id = 'photos' and split_part(o.name, '/', 1) = auth.uid()::text
$$;
revoke all on function public.has_photo_quota() from public, anon, authenticated;
grant execute on function public.has_photo_quota() to authenticated;

-- Acheteur : son seul dossier, <compte>/<demande>/<vue>.jpg.
drop policy if exists "photos insert own" on storage.objects;
create policy "photos insert own" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and public.has_photo_quota()
    and name ~ ('^' || (select auth.uid()) || '/[0-9a-f-]{36}/[0-9a-z-]{1,40}\.jpg$'));

drop policy if exists "photos select own" on storage.objects;
create policy "photos select own" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and split_part(name, '/', 1) = (select auth.uid())::text);

drop policy if exists "photos delete own" on storage.objects;
create policy "photos delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and split_part(name, '/', 1) = (select auth.uid())::text);

-- Espace expert. Un compte connecté ne voit de members que sa propre ligne. Les droits ci-dessous
-- sont donnés à tout compte, et les politiques les réservent aux membres.
grant select on public.members, public.requests, public.events to authenticated;
grant update (status, verdict, observed, unknown, who_to_call, questions, published_at) on public.requests to authenticated;
grant delete on public.requests to authenticated;

drop policy if exists "members select own" on public.members;
create policy "members select own" on public.members for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "requests select members" on public.requests;
create policy "requests select members" on public.requests for select to authenticated
  using (exists (select 1 from public.members m where m.user_id = (select auth.uid())));

drop policy if exists "requests update members" on public.requests;
create policy "requests update members" on public.requests for update to authenticated
  using (exists (select 1 from public.members m where m.user_id = (select auth.uid())))
  with check (exists (select 1 from public.members m where m.user_id = (select auth.uid())));

drop policy if exists "requests delete members" on public.requests;
create policy "requests delete members" on public.requests for delete to authenticated
  using (exists (select 1 from public.members m where m.user_id = (select auth.uid())));

drop policy if exists "events select members" on public.events;
create policy "events select members" on public.events for select to authenticated
  using (exists (select 1 from public.members m where m.user_id = (select auth.uid())));

-- Lecture nécessaire aux adresses signées ; lecture et suppression à l'effacement.
drop policy if exists "photos select members" on storage.objects;
create policy "photos select members" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and exists (select 1 from public.members m where m.user_id = (select auth.uid())));

drop policy if exists "photos delete members" on storage.objects;
create policy "photos delete members" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and exists (select 1 from public.members m where m.user_id = (select auth.uid())));

-- Photos d'aucune demande, vieilles de plus d'un jour (envoi abandonné, photo remplacée, compte
-- supprimé). Droits de l'appelant ; rien pour un non-membre.
create or replace function public.orphan_photos() returns setof text
language sql stable security invoker set search_path = ''
as $$
  select o.name from storage.objects o
  where o.bucket_id = 'photos' and o.created_at < now() - interval '1 day'
    and exists (select 1 from public.members m where m.user_id = auth.uid())
    and not exists (select 1 from public.requests d where o.name = any (d.photos))
  order by o.name limit 500
$$;
revoke all on function public.orphan_photos() from public, anon, authenticated;
grant execute on function public.orphan_photos() to authenticated;

-- Compte de l'acheteur : ses demandes, l'avis seulement s'il est publié, jamais le commentaire interne.
create or replace function public.my_requests()
returns table (id uuid, created_at timestamptz, property_type text, location text, concerns text[], photos text[],
               verdict text, published_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select d.id, d.created_at, d.property_type, d.location, d.concerns, d.photos,
         case when d.published_at is not null then d.verdict end, d.published_at
  from public.requests d where d.user_id = auth.uid() order by d.created_at desc
$$;
revoke all on function public.my_requests() from public, anon, authenticated;
grant execute on function public.my_requests() to authenticated;

-- Vrai si une demande de l'appelant a été supprimée. Les photos se suppriment avant, par Storage.
create or replace function public.delete_request(ref uuid) returns boolean
language sql volatile security definer set search_path = ''
as $$
  with efface as (delete from public.requests d where d.id = ref and d.user_id = auth.uid() returning 1)
  select exists (select 1 from efface)
$$;
revoke all on function public.delete_request(uuid) from public, anon, authenticated;
grant execute on function public.delete_request(uuid) to authenticated;

-- Page de l'avis : l'avis d'une demande, par sa référence complète, et rien d'autre.
-- Avant publication, seuls concerns et property_type sont remplis.
create or replace function public.read_opinion(ref uuid)
returns table (verdict text, observed text, unknown text, who_to_call text, questions text,
               published_at timestamptz, concerns text[], property_type text)
language sql stable security definer set search_path = ''
as $$
  select p.verdict, p.observed, p.unknown, p.who_to_call, p.questions, p.published_at, d.concerns, d.property_type
  from public.requests d
  left join public.requests p on p.id = d.id and p.published_at is not null
  where d.id = ref
$$;
revoke all on function public.read_opinion(uuid) from public, anon, authenticated;
grant execute on function public.read_opinion(uuid) to anon, authenticated;

-- EFFACEMENT AUTOMATIQUE, par le planificateur de la base seul : aucun compte ne peut le lancer.
-- Journal : l'heure de chaque passage et le nombre de demandes effacées, rien sur elles.
create table if not exists public.erasures (
  id               bigint generated always as identity primary key,
  ran_at           timestamptz not null default now(),
  requests_erased  integer not null check (requests_erased >= 0)
);
alter table public.erasures enable row level security;
revoke all on public.erasures from public, anon, authenticated, service_role;

-- La durée de trois mois n'est écrite qu'ici : une demande part le jour, à Paris, où elle les atteint, avis
-- publié ou non. Au plus 500 par passage, le reste au suivant. Tout ou rien : une erreur n'efface rien.
-- Les fichiers photo ne s'effacent pas par SQL : ils passent dans orphan_photos().
create or replace function public.erase_expired_requests() returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  n integer;
begin
  with expired as (
    select d.id from public.requests d
    where (d.created_at at time zone 'Europe/Paris')::date + interval '3 months' <= (now() at time zone 'Europe/Paris')::date
    order by d.created_at limit 500
  )
  delete from public.requests d using expired e where d.id = e.id;
  get diagnostics n = row_count;
  insert into public.erasures (requests_erased) values (n);
  return n;
end $$;
revoke all on function public.erase_expired_requests() from public, anon, authenticated, service_role;

-- Chaque nuit à 23 h 10 UTC, 0 h 10 ou 1 h 10 à Paris. Même nom : la tâche est remplacée, jamais doublée.
-- Pour l'arrêter : select cron.alter_job(jobid, active := false) from cron.job where jobname = 'erase-expired-requests';
do $$ begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron')
     and exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension pg_cron with schema pg_catalog;
    grant usage on schema cron to postgres;
    grant all privileges on all tables in schema cron to postgres;
  end if;
  if to_regnamespace('cron') is null then
    raise exception 'pg_cron absent : l''effacement automatique ne serait pas planifié';
  end if;
  if has_schema_privilege('anon', 'cron', 'usage') or has_schema_privilege('authenticated', 'cron', 'usage') then
    raise exception 'le schéma cron est ouvert aux comptes du site';
  end if;
  perform cron.schedule('erase-expired-requests', '10 23 * * *', 'select public.erase_expired_requests()');
end $$;

-- ROADMAP, pour les admins seulement.

-- Une ligne par compte. is_admin ne se change que dans le tableau de bord Supabase (Table Editor >
-- profiles) : aucun compte connecté n'a le droit d'écrire ici. Un compte lit sa seule ligne.
create table if not exists public.profiles (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  is_admin  boolean not null default false
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'profiles'
                 and policyname = 'profiles select own') then
    create policy "profiles select own" on public.profiles for select to authenticated
      using (user_id = (select auth.uid()));
  end if;
end $$;

-- À l'inscription. Rien n'est lu du client, et une erreur ici n'empêche jamais de créer le compte :
-- le profil manquant est ajouté en relançant ce fichier.
create or replace function public.create_profile() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  begin
    insert into public.profiles (user_id, email) values (new.id, new.email)
      on conflict (user_id) do update set email = excluded.email;
  exception when others then
    -- E-mail non copié : le profil est créé sans lui.
    raise warning 'email_non_copie : %', sqlerrm;
    insert into public.profiles (user_id) values (new.id) on conflict do nothing;
  end;
  return null;
exception when others then
  raise warning 'profil_non_cree : %', sqlerrm;
  return null;
end $$;
revoke all on function public.create_profile() from public, anon, authenticated;
create or replace trigger create_profile after insert on auth.users
  for each row execute function public.create_profile();

insert into public.profiles (user_id) select u.id from auth.users u on conflict do nothing;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.user_id = auth.uid() and p.is_admin)
$$;
revoke all on function public.is_admin() from public, anon, authenticated;
grant execute on function public.is_admin() to authenticated;

-- Personnes à qui affecter une carte. Rien pour un non-admin.
create or replace function public.list_admins()
returns table (user_id uuid, email text)
language sql stable security definer set search_path = ''
as $$
  select u.id, u.email::text
  from public.profiles p join auth.users u on u.id = p.user_id
  where p.is_admin and public.is_admin()
  order by u.email
$$;
revoke all on function public.list_admins() from public, anon, authenticated;
grant execute on function public.list_admins() to authenticated;

-- Position : plus petite = plus prioritaire. Infini et NaN sont refusés, ils cassent le tri.
create table if not exists public.tasks (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (char_length(title) <= 120 and title ~ '\S'),
  description   text check (char_length(description) <= 4000),
  status        text not null default 'backlog' check (status in ('backlog', 'ready', 'in_progress', 'done')),
  position      double precision not null check (position > '-infinity' and position < 'infinity'),
  assignee_id   uuid references auth.users (id) on delete set null,
  -- Écrits par le coordinateur seul, hors du site :
  agent         text check (agent in ('w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'w9')),
  report        text check (char_length(report) <= 4000),
  -- Écrits par la base :
  created_by    uuid default auth.uid() references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  completed_at  timestamptz
);
-- Une base d'avant n'acceptait que w1, w2 et w3 : la contrainte est remplacée, une seule fois.
do $$ begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.tasks'::regclass
                 and conname = 'tasks_agent_check' and pg_get_constraintdef(oid) like '%''w9''%') then
    alter table public.tasks
      drop constraint if exists tasks_agent_check,
      add constraint tasks_agent_check check (agent in ('w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'w9'));
  end if;
end $$;
alter table public.tasks enable row level security;
revoke all on public.tasks from anon, authenticated;
grant select, delete on public.tasks to authenticated;
grant insert (title, description, status, position, assignee_id),
      update (title, description, status, position, assignee_id) on public.tasks to authenticated;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'tasks'
                 and policyname = 'tasks all admins') then
    create policy "tasks all admins" on public.tasks for all to authenticated
      using ((select public.is_admin())) with check ((select public.is_admin()));
  end if;
end $$;

create or replace function public.stamp_task() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  if new.status is distinct from 'done' then
    new.completed_at := null;
  elsif tg_op = 'INSERT' or old.status <> 'done' then
    new.completed_at := now();
  else
    new.completed_at := old.completed_at;
  end if;
  return new;
end $$;
revoke all on function public.stamp_task() from public, anon, authenticated;
create or replace trigger stamp_task before insert or update on public.tasks
  for each row execute function public.stamp_task();

-- Après l'écriture, donc après le contrôle des droits : un non-admin ne peut pas s'en servir pour
-- savoir qui est admin. Une carte déjà affectée à un ancien admin reste modifiable.
create or replace function public.check_task() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.assignee_id is not null and (tg_op = 'INSERT' or new.assignee_id is distinct from old.assignee_id)
     and not exists (select 1 from public.profiles p where p.user_id = new.assignee_id and p.is_admin) then
    raise exception 'assigne_non_admin' using errcode = '23514';
  end if;
  if tg_op = 'INSERT' then
    -- Verrou : des créations simultanées ne dépassent pas la limite.
    perform pg_advisory_xact_lock(hashtextextended('public.tasks', 0));
    if (select count(*) from public.tasks) > 500 then
      raise exception 'limite_taches' using errcode = 'P0001';
    end if;
  end if;
  return null;
end $$;
revoke all on function public.check_task() from public, anon, authenticated;
create or replace trigger check_task after insert or update on public.tasks
  for each row execute function public.check_task();

-- Un compte connecté, même admin, crée dans Backlog, et déplace une carte (colonne ou ordre) dans et
-- entre Backlog et Prêt. Le reste est au coordinateur : rôle postgres, sans compte. Le rôle de session
-- est lu par current_setting, que « security definer » ne change pas : un jeton sans identité reste un jeton.
create or replace function public.guard_task_move() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if auth.uid() is null and current_setting('role') in ('none', 'postgres') then
    return null;
  end if;
  if tg_op = 'INSERT' then
    if new.status <> 'backlog' then
      raise exception 'deplacement_interdit' using errcode = '42501';
    end if;
  elsif (new.status is distinct from old.status or new.position is distinct from old.position)
     and (old.status not in ('backlog', 'ready') or new.status not in ('backlog', 'ready')) then
    raise exception 'deplacement_interdit' using errcode = '42501';
  end if;
  return null;
end $$;
revoke all on function public.guard_task_move() from public, anon, authenticated;
create or replace trigger guard_task_move after insert or update on public.tasks
  for each row execute function public.guard_task_move();

-- Version du site dans laquelle la carte a été publiée, écrite par le coordinateur seul.
alter table public.tasks
  add column if not exists version text check (char_length(version) <= 20 and version ~ '^[0-9]+\.[0-9]+\.[0-9]+$');

-- Carte bloquée par une question : écrit par le coordinateur seul, blocked_at par la base.
-- Dans Backlog, Prêt ou En cours. La base lève le blocage quand la carte passe en Terminé, jamais avant.
alter table public.tasks
  add column if not exists blocked     boolean not null default false,
  add column if not exists blocked_at  timestamptz;

create or replace function public.stamp_task_block() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.blocked := new.blocked and new.status <> 'done';
  if not new.blocked then
    new.blocked_at := null;
  elsif tg_op = 'INSERT' or not old.blocked then
    new.blocked_at := now();
  else
    new.blocked_at := old.blocked_at;
  end if;
  return new;
end $$;
revoke all on function public.stamp_task_block() from public, anon, authenticated;
create or replace trigger stamp_task_block before insert or update on public.tasks
  for each row execute function public.stamp_task_block();

-- Discussion sur une carte. Un message vient d'un compte, ou d'un agent ou du coordinateur, jamais des deux. L'e-mail est
-- copié à l'écriture : il reste lisible si le compte n'est plus admin, ou est supprimé.
create table if not exists public.task_comments (
  id            uuid primary key default gen_random_uuid(),
  task_id       uuid not null references public.tasks (id) on delete cascade,
  author_id     uuid references auth.users (id) on delete set null,
  author_email  text,
  author_agent  text check (author_agent in ('w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'w9', 'coordinateur')),
  body          text not null check (char_length(body) <= 4000 and body ~ '\S'),
  created_at    timestamptz not null default now(),
  constraint task_comments_one_author check (
    (author_agent is null) <> (author_email is null) and (author_agent is null or author_id is null)
  )
);
-- Une base d'avant n'acceptait que les agents : la contrainte est remplacée, une seule fois.
do $$ begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.task_comments'::regclass
                 and conname = 'task_comments_author_agent_check' and pg_get_constraintdef(oid) like '%''coordinateur''%') then
    alter table public.task_comments
      drop constraint if exists task_comments_author_agent_check,
      add constraint task_comments_author_agent_check
        check (author_agent in ('w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'w9', 'coordinateur'));
  end if;
end $$;
create index if not exists task_comments_task_id on public.task_comments (task_id, created_at);
alter table public.task_comments enable row level security;
revoke all on public.task_comments from anon, authenticated;
grant select on public.task_comments to authenticated;
grant insert (task_id, body) on public.task_comments to authenticated;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'task_comments'
                 and policyname = 'task_comments select admin') then
    create policy "task_comments select admin" on public.task_comments for select to authenticated
      using ((select public.is_admin()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'task_comments'
                 and policyname = 'task_comments insert admin') then
    create policy "task_comments insert admin" on public.task_comments for insert to authenticated
      with check ((select public.is_admin()));
  end if;
end $$;

-- L'auteur et l'heure viennent de la base. Le coordinateur (même critère que guard_task_move) donne
-- seulement l'agent, ou « coordinateur » ; tout autre écrit en son nom.
create or replace function public.stamp_task_comment() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null and current_setting('role') in ('none', 'postgres') then
    if new.author_agent is null or new.author_id is not null or new.author_email is not null then
      raise exception 'auteur_interdit' using errcode = '42501';
    end if;
  else
    if new.author_agent is not null or new.author_id is not null or new.author_email is not null then
      raise exception 'auteur_interdit' using errcode = '42501';
    end if;
    new.author_id := auth.uid();
    new.author_email := (select coalesce(u.email, '') from auth.users u where u.id = new.author_id);
  end if;
  new.created_at := now();
  return new;
end $$;
revoke all on function public.stamp_task_comment() from public, anon, authenticated;
create or replace trigger stamp_task_comment before insert on public.task_comments
  for each row execute function public.stamp_task_comment();

-- Après l'écriture, donc après le contrôle des droits : un non-admin n'apprend rien de la carte.
create or replace function public.check_task_comment() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  -- Verrou : des messages simultanés ne dépassent pas la limite.
  perform pg_advisory_xact_lock(hashtextextended('public.task_comments', 0));
  if (select count(*) from public.task_comments c where c.task_id = new.task_id) > 200 then
    raise exception 'limite_commentaires' using errcode = 'P0001';
  end if;
  return null;
end $$;
revoke all on function public.check_task_comment() from public, anon, authenticated;
create or replace trigger check_task_comment after insert on public.task_comments
  for each row execute function public.check_task_comment();

-- Modèle et effort de l'agent que le coordinateur lance pour la carte : choisis par les admins, dans toute
-- colonne. Aucun effet sur les déplacements.
alter table public.tasks
  add column if not exists model   text not null default 'opus' check (model in ('opus', 'sonnet', 'haiku', 'fable')),
  add column if not exists effort  text not null default 'medium' check (effort in ('low', 'medium', 'high', 'xhigh', 'max'));
grant insert (model, effort), update (model, effort) on public.tasks to authenticated;

-- E-mail du compte, pour le reconnaître dans le tableau de bord Supabase. Copié par la base seule : à
-- l'inscription par create_profile, puis à chaque changement. Une erreur n'empêche jamais ce changement.
alter table public.profiles add column if not exists email text;

create or replace function public.copy_profile_email() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.profiles set email = new.email where user_id = new.id;
  return null;
exception when others then
  raise warning 'email_non_copie : %', sqlerrm;
  return null;
end $$;
revoke all on function public.copy_profile_email() from public, anon, authenticated;
create or replace trigger copy_profile_email after update on auth.users
  for each row when (old.email is distinct from new.email) execute function public.copy_profile_email();

update public.profiles p set email = u.email from auth.users u
where u.id = p.user_id and p.email is distinct from u.email;

-- ANALYSES enregistrées dans un compte : l'adresse et le nombre de points, jamais le rapport ni un document.
-- Le propriétaire seul les lit, en ajoute et en supprime : ni l'expert ni l'admin ne voient celles des autres.
create table if not exists public.analyses (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  label       text not null check (char_length(label) <= 200 and label ~ '\S'),
  lat         double precision not null check (lat between -90 and 90),
  lon         double precision not null check (lon between -180 and 180),
  city_code   text check (city_code ~ '^[0-9][0-9AB][0-9]{3}$'),
  points      smallint not null check (points between 0 and 11),
  created_at  timestamptz not null default now()
);
-- La même adresse, le même jour à Paris : une seule ligne par compte.
create unique index if not exists analyses_one_per_day
  on public.analyses (user_id, lower(label), ((created_at at time zone 'Europe/Paris')::date));
alter table public.analyses enable row level security;
revoke all on public.analyses from anon, authenticated;
grant select, delete on public.analyses to authenticated;
grant insert (label, lat, lon, city_code, points) on public.analyses to authenticated;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'analyses'
                 and policyname = 'analyses select own') then
    create policy "analyses select own" on public.analyses for select to authenticated
      using (user_id = (select auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'analyses'
                 and policyname = 'analyses insert own') then
    create policy "analyses insert own" on public.analyses for insert to authenticated
      with check (user_id = (select auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'analyses'
                 and policyname = 'analyses delete own') then
    create policy "analyses delete own" on public.analyses for delete to authenticated
      using (user_id = (select auth.uid()));
  end if;
end $$;

-- Le compte et l'heure viennent de la base. Un compte anonyme n'a pas d'e-mail : il est refusé.
create or replace function public.stamp_analysis() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.user_id := auth.uid();
  new.created_at := now();
  if not exists (select 1 from auth.users u where u.id = new.user_id and u.email <> '') then
    raise exception 'compte_requis' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function public.stamp_analysis() from public, anon, authenticated;
create or replace trigger stamp_analysis before insert on public.analyses
  for each row execute function public.stamp_analysis();

-- Après l'écriture : une analyse déjà enregistrée reçoit 23505, même quand le compte est plein.
create or replace function public.check_analysis() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  -- Verrou par compte : des enregistrements simultanés ne dépassent pas la limite.
  perform pg_advisory_xact_lock(hashtextextended('public.analyses ' || new.user_id, 0));
  if (select count(*) from public.analyses a where a.user_id = new.user_id) > 50 then
    raise exception 'limite_analyses' using errcode = 'P0001';
  end if;
  return null;
end $$;
revoke all on function public.check_analysis() from public, anon, authenticated;
create or replace trigger check_analysis after insert on public.analyses
  for each row execute function public.check_analysis();

-- ========== SUPPRESSION DE SON COMPTE : début ==========
-- Chacun le sien : aucune de ces fonctions ne prend d'identifiant, seul auth.uid() compte. Un compte de
-- l'équipe (expert ou admin) ne se supprime pas d'ici : il faut d'abord lui retirer son rôle.
-- Les fichiers ne s'effacent que par l'API Storage : la page les efface avant, et la base refuse tant qu'il en
-- reste. Demandes, avis, analyses, profil et connexions partent avec le compte, d'un bloc. Une carte ou un
-- commentaire d'un ancien admin reste, sans lien avec le compte.

-- Photos de l'appelant, avec ou sans demande. Droits de l'appelant, sur son seul dossier.
create or replace function public.my_photos() returns setof text
language sql stable security invoker set search_path = ''
as $$
  select o.name from storage.objects o
  where o.bucket_id = 'photos' and split_part(o.name, '/', 1) = auth.uid()::text
  order by o.name limit 1000
$$;
revoke all on function public.my_photos() from public, anon, authenticated;
grant execute on function public.my_photos() to authenticated;

-- 'gone' : compte déjà supprimé. 'team' : compte de l'équipe. 'signin' : identité à confirmer. 'photos' : il reste
-- des photos. 'ready' : rien ne s'oppose à la suppression.
-- Identité : la session du jeton, lue chez Supabase, existe toujours et vient d'être ouverte, par mot de passe ou
-- par Google. Renouveler un jeton garde la session d'origine, donc son âge.
create or replace function public.deletion_status() returns text
language plpgsql stable security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  token jsonb := auth.jwt();
begin
  if me is null then
    raise exception 'compte_requis' using errcode = '42501';
  end if;
  if not exists (select 1 from auth.users u where u.id = me) then
    return 'gone';
  end if;
  if exists (select 1 from public.members m where m.user_id = me)
     or exists (select 1 from public.profiles p where p.user_id = me and p.is_admin) then
    return 'team';
  end if;
  if not exists (select 1 from auth.sessions s
                 where s.user_id = me and s.id::text = token ->> 'session_id' and s.created_at > now() - interval '10 minutes')
     or not exists (select 1 from jsonb_path_query(token, '$.amr[*].method') a where a #>> '{}' in ('password', 'oauth')) then
    return 'signin';
  end if;
  if exists (select 1 from storage.objects o where o.bucket_id = 'photos' and split_part(o.name, '/', 1) = me::text) then
    return 'photos';
  end if;
  return 'ready';
end $$;
revoke all on function public.deletion_status() from public, anon, authenticated;
grant execute on function public.deletion_status() to authenticated;

-- 'deleted', ou la raison pour laquelle rien n'a changé (deletion_status).
create or replace function public.delete_account() returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  state text;
begin
  -- Même verrou que prepare_request : un second appel attend, puis trouve le compte supprimé.
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
  state := public.deletion_status();
  if state <> 'ready' then
    return state;
  end if;
  delete from auth.users u where u.id = auth.uid();
  return 'deleted';
end $$;
revoke all on function public.delete_account() from public, anon, authenticated;
grant execute on function public.delete_account() to authenticated;
-- ========== SUPPRESSION DE SON COMPTE : fin ==========

-- ========== TEMPS ÉCOULÉ : début ==========
-- Heure du passage En cours, écrite par la base seule, même contre une écriture du coordinateur : posée à l'entrée,
-- gardée tant que la carte y reste, bloquée ou non, effacée à la sortie. Une carte déjà En cours reste sans heure :
-- aucune date gardée ne dit quand elle y est passée.
alter table public.tasks
  add column if not exists started_at timestamptz;

create or replace function public.stamp_task_start() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.status is distinct from 'in_progress' then
    new.started_at := null;
  elsif tg_op = 'INSERT' or old.status <> 'in_progress' then
    new.started_at := now();
  else
    new.started_at := old.started_at;
  end if;
  return new;
end $$;
revoke all on function public.stamp_task_start() from public, anon, authenticated;
create or replace trigger stamp_task_start before insert or update on public.tasks
  for each row execute function public.stamp_task_start();
-- ========== TEMPS ÉCOULÉ : fin ==========
