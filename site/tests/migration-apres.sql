-- Après schema.sql : les lignes copiées par migration-avant.sql sont toutes là, aux nouveaux noms près.
\set ON_ERROR_STOP on
set client_min_messages = warning;
create function temoin.traduire(t text, l jsonb) returns jsonb language sql as $$
  select jsonb_object_agg(coalesce(n, k), case when t = 'tasks' and k = 'colonne' then
           to_jsonb(case v #>> '{}' when 'pret' then 'ready' when 'en_cours' then 'in_progress' when 'termine' then 'done' else v #>> '{}' end) else v end)
  from jsonb_each(l) e(k, v) left join (values ('cree_le','created_at'),('type_bien','property_type'),('lieu','location'),
    ('epoque','construction_period'),('moment','purchase_stage'),('doutes','concerns'),('consentement','consent'),('statut','status'),('avis','verdict'),
    ('commentaire','internal_note'),('vu','observed'),('inconnu','unknown'),('qui_appeler','who_to_call'),('publie_le','published_at'),('nom','name'),
    ('titre','title'),('colonne','status'),('assigne_a','assignee_id'),('compte_rendu','report'),('cree_par','created_by'),('maj_le','updated_at'),
    ('terminee_le','completed_at')) m(a, n) on m.a = k
$$;
do $$
declare n int; sans_roadmap bool := not exists (select 1 from temoin.lignes where t = 'profiles');
begin
  create temp table apres as
    select 'requests' as t, to_jsonb(x) as l from public.requests x union all select 'events', to_jsonb(x) from public.events x
    union all select 'members', to_jsonb(x) from public.members x union all select 'users', to_jsonb(x) from auth.users x
    union all select 'photos', to_jsonb(x) from storage.objects x
    union all select 'profiles', to_jsonb(x) from public.profiles x where not sans_roadmap
    union all select 'tasks', to_jsonb(x) from public.tasks x;
  create temp table avant as select t, temoin.traduire(t, l) || case when t = 'tasks' then '{"version":null,"blocked":false,"blocked_at":null,"started_at":null,"model":"opus","effort":"medium"}' else '{}' end::jsonb
    || case when t = 'profiles' then (select jsonb_build_object('email', u.email) from auth.users u where u.id::text = l ->> 'user_id') else '{}' end as l from temoin.lignes;
  select count(*) into n from ((table avant except all table apres) union all (table apres except all table avant)) d;
  if n > 0 then raise exception '% ligne(s) perdues ou changées par la migration', n; end if;
  select count(*) into n from apres;
  if n <> (case when sans_roadmap then 11 else 18 end) then raise exception 'essai de migration incomplet : % lignes', n; end if;
  if (select count(*) from public.profiles) <> (select count(*) from auth.users) then raise exception 'un profil par compte attendu'; end if;
  if exists (select 1 from public.profiles p join auth.users u on u.id = p.user_id where p.email is distinct from u.email) then raise exception 'e-mail non recopié dans profiles'; end if;
  if sans_roadmap and exists (select 1 from public.profiles where is_admin) then raise exception 'la migration a créé un admin'; end if;
  if to_regclass('public.events_id_seq') is null then raise exception 'compteur de events non renommé'; end if;
end $$;
-- Place nette pour droits.sql.
delete from auth.users where email like '%@migration.example';
delete from public.tasks;
delete from public.events;
delete from storage.objects;
drop schema temoin cascade;
