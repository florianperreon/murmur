-- Droits d'accès, refus compris, joués par `just sql` dans un Postgres jetable après schema.sql.
-- anon : visiteur. A et B : deux résidents. M : membre (expert), pas admin. X : compte sans adresse.
-- D et E : admins de la roadmap, pas membres. F : admin déchu. post : coordinateur. Attendu : nombre de lignes, valeur (requête « V: ») ou code de refus.
\set ON_ERROR_STOP on
set client_min_messages = warning;
create table public.resultats (bon boolean);
insert into auth.users values ('aaaaaaaa-0000-4000-8000-000000000001','a@example.org'),('bbbbbbbb-0000-4000-8000-000000000002','b@example.org'),
 ('cccccccc-0000-4000-8000-000000000003','m@example.org'),('dddddddd-0000-4000-8000-000000000004',null);
insert into public.members select id from auth.users where email='m@example.org';
create function public.essai(titre text, qui text, requete text, attendu text) returns void language plpgsql as $$
declare r text; n bigint; uid text; role text;
begin
  uid := case qui when 'A' then 'aaaaaaaa-0000-4000-8000-000000000001' when 'B' then 'bbbbbbbb-0000-4000-8000-000000000002' when 'M' then 'cccccccc-0000-4000-8000-000000000003' when 'X' then 'dddddddd-0000-4000-8000-000000000004'
    when 'D' then 'd0000000-0000-4000-8000-00000000000d' when 'E' then 'e0000000-0000-4000-8000-00000000000e' when 'F' then 'f0000000-0000-4000-8000-00000000000f' else '' end;
  role := case qui when 'anon' then 'anon' when 'post' then 'postgres' else 'authenticated' end;
  begin
    perform set_config('request.jwt.claim.sub', uid, true);
    execute 'set local role '||role;
    if requete like 'V:%' then execute substr(requete,3) into r; else execute requete; get diagnostics n = row_count; r := n::text; end if;
  exception when others then r := sqlstate || case when sqlerrm in ('limite_demandes','photos_hors_dossier','compte_requis','assigne_non_admin','limite_taches') then ' '||sqlerrm else '' end; end;
  reset role;
  insert into public.resultats values (r is not distinct from attendu);
  if r is distinct from attendu then raise warning 'ECHEC % [%] attendu=% obtenu=%', qui, left(titre, 110), attendu, r; end if;
end $$;
create function public.dep(id text, photos text, plus text default '', val text default '') returns text language sql as
$$ select format('insert into public.requests(id,property_type,construction_period,purchase_stage,concerns,photos,consent%s) values (%L,''maison'',''x'',''x'',''{fissures}'',%L,true%s)', case when plus<>'' then ','||plus else '' end, id, photos, case when plus<>'' then ','||val else '' end) $$;
\set A 'aaaaaaaa-0000-4000-8000-000000000001'
\set B 'bbbbbbbb-0000-4000-8000-000000000002'
\set DA 'a0000000-0000-4000-8000-000000000001'
\set DB 'b0000000-0000-4000-8000-000000000001'
\o /dev/null
-- VISITEUR
select essai('anon '||q,'anon',q,a) from (values
 (dep(:'DA', '{'||:'A'||'/'||:'DA'||'/ensemble.jpg}'),'42501'),
 ('select 1 from public.requests','42501'),('update public.requests set verdict=null','42501'),('delete from public.requests','42501'),
 ('select 1 from public.members','42501'),('select 1 from public.events','42501'),
 ('insert into public.events(name) values(''compte_cree'')','1'),('insert into public.events(name) values(''pirate'')','23514'),
 ('select * from public.my_requests()','42501'),('select public.delete_request(gen_random_uuid())','42501'),
 ('select * from public.orphan_photos()','42501'),('select public.has_photo_quota()','42501'),
 (format('insert into storage.objects values(''photos'',''%s/%s/ensemble.jpg'')',:'A',:'DA'),'42501'),
 ('insert into storage.objects values(''photos'',''3f2504e0-4f89-41d3-9a0c-0305e82c3301/ensemble.jpg'')','42501'),
 ('select 1 from storage.objects','0'),('delete from storage.objects','0'),
 ('select 1 from public.read_opinion(gen_random_uuid())','0')) t(q,a);
-- B dépose
select essai('B photo','B',format('insert into storage.objects values(''photos'',''%s/%s/ensemble.jpg'')',:'B',:'DB'),'1');
select essai('B demande','B',dep(:'DB','{'||:'B'||'/'||:'DB'||'/ensemble.jpg}'),'1');
-- A dépose
select essai('A photo','A',format('insert into storage.objects values(''photos'',''%s/%s/ensemble.jpg'')',:'A',:'DA'),'1');
select essai('A photo -2','A',format('insert into storage.objects values(''photos'',''%s/%s/ensemble-2.jpg'')',:'A',:'DA'),'1');
select essai('A '||c||' imposé','A',dep(:'DA','{'||:'A'||'/'||:'DA'||'/ensemble.jpg}',c,v),'42501') from (values ('user_id',quote_literal(:'B')),('email','''z@z.fr'''),('verdict','''expert urgent'''),('status','''envoyée'''),('observed','''x'''),('unknown','''x'''),('who_to_call','''x'''),('questions','''x'''),('published_at','now()'),('internal_note','''x'''),('created_at','now()')) t(c,v);
select essai('A photos '||p,'A',dep(:'DA',p),'23514 photos_hors_dossier') from (values
 ('{'||:'B'||'/'||:'DB'||'/ensemble.jpg}'),('{'||:'A'||'/'||:'DB'||'/ensemble.jpg}'),('{'||:'DA'||'/ensemble.jpg}'),
 ('{'||:'A'||'/'||:'DA'||'/ensemble.jpg,'||:'B'||'/'||:'DB'||'/ensemble.jpg}'),('{'||:'A'||'/'||:'DA'||'/../x.jpg}'),('{NULL}'),
 ('{"'||:'A'||'/'||:'DA'||E'/a.jpg\\n"}')) t(p);
select essai('A sans consentement','A',replace(dep(:'DA','{'||:'A'||'/'||:'DA'||'/ensemble.jpg}'),'true','false'),'42501');
select essai('A demande','A',dep(:'DA','{'||:'A'||'/'||:'DA'||'/ensemble.jpg,'||:'A'||'/'||:'DA'||'/ensemble-2.jpg}'),'1');
select essai('A reprise du même envoi','A',dep(:'DA','{'||:'A'||'/'||:'DA'||'/ensemble.jpg}'),'23505');
select essai('A prend la référence de B','A',dep(:'DB','{'||:'A'||'/'||:'DB'||'/ensemble.jpg}'),'23505');
select essai('compte sans adresse (anonyme)','X',dep(gen_random_uuid()::text,'{x}'),'42501 compte_requis');
select essai('jeton sans identité','vide',dep(gen_random_uuid()::text,'{x}'),'42501 compte_requis');
select essai('A '||q,'A',q,a) from (values
 ('select 1 from public.requests','0'),('select 1 from public.events','0'),('select 1 from public.members','0'),
 ('insert into public.events(name) values(''envoi'')','1'),
 ('update public.requests set verdict=''expert urgent'', status=''envoyée''','0'),('update public.requests set user_id='||quote_literal(:'B'),'42501'),('update public.requests set email=''z@z.fr''','42501'),
 ('delete from public.requests','0'),('truncate public.requests','42501'),
 (format('insert into public.members values(%L)',:'A'),'42501'),(format('update public.members set user_id=%L',:'A'),'42501'),('delete from public.members','42501'),
 ('select public.prepare_request()','42501'),
 ('select 1 from storage.objects','2'),
 (format('insert into storage.objects values(''photos'',''%s/%s/x.jpg'')',:'B',:'DB'),'42501'),
 (format('insert into storage.objects values(''photos'',''%s/%s/x.jpg'')',:'DA',:'A'),'42501'),
 (format('insert into storage.objects values(''photos'',''%s/x.jpg'')',:'A'),'42501'),
 (format('insert into storage.objects values(''photos'',''%s/%s/x.png'')',:'A',:'DA'),'42501'),
 (format('insert into storage.objects values(''autre'',''%s/%s/x.jpg'')',:'A',:'DA'),'42501'),
 (format('update storage.objects set name=''%s/%s/x.jpg''',:'B',:'DB'),'0'),
 (format('delete from storage.objects where name like ''%s%%''',:'B'),'0'),
 (format('V:select public.delete_request(%L)',:'DB'),'false'),
 ('V:select string_agg(id::text,'','') from public.my_requests()',:'DA'),
 ('select * from public.orphan_photos()','0')) t(q,a);
select essai('A métadonnées sans effet','A','V:select set_config(''request.jwt.claims'',''{"user_metadata":{"role":"membre"}}'',true) is not null and not exists(select 1 from public.requests)','true');
select essai('B intacte','B','V:select string_agg(id::text,'','') from public.my_requests()',:'DB');
-- MEMBRE
select essai('M '||q,'M',q,a) from (values
 ('V:select string_agg(email,'','' order by email) from public.requests where user_id is not null','a@example.org,b@example.org'),('select 1 from storage.objects where bucket_id=''photos''','3'),
 (format('update public.requests set verdict=''expert urgent'',observed=''brouillon'',status=''en cours'' where id=%L',:'DA'),'1'),
 ('update public.requests set email=''x@x''','42501'),('update public.requests set user_id=null','42501'),('update public.requests set photos=''{x}''','42501'),('update public.requests set description=''x''','42501'),('update public.requests set property_type=''maison''','42501'),('update public.requests set location=''x''','42501'),('insert into public.events(name) values(''pirate'')','23514'),('delete from public.events','42501'),('update public.members set user_id=null','42501'),('update public.requests set internal_note=''x''','42501'),
 (format('insert into public.members values(%L)',:'A'),'42501'),
 ('V:select count(*) from public.my_requests()','0')) t(q,a);
update public.requests set internal_note='INTERNE' where id=:'DA';
select essai('brouillon invisible','A','V:select verdict is null and published_at is null and to_jsonb(m)::text !~ ''INTERNE|brouillon'' from public.my_requests() m','true');
select essai('brouillon invisible par read_opinion','A',format('V:select (verdict,observed,unknown,who_to_call,questions,published_at) is null and property_type=''maison'' from public.read_opinion(%L)',:'DA'),'true');
select essai('colonnes de my_requests','A','V:select string_agg(k,'','' order by k) from public.my_requests() m, jsonb_object_keys(to_jsonb(m)) k','concerns,created_at,id,location,photos,property_type,published_at,verdict');
select essai('publier','M',format('update public.requests set unknown=''i'',who_to_call=''q'',published_at=''now'' where id=%L',:'DA'),'1');
select essai('avis publié vu','A','V:select verdict from public.my_requests()','expert urgent');
select essai('read_opinion '||w,w,format('V:select verdict||observed from public.read_opinion(%L)',:'DA'),'expert urgentbrouillon') from (values('anon'),('A'),('B')) t(w);
-- LIMITE
select essai('A demande '||i,'A',dep('a0000000-0000-4000-8000-'||lpad(i::text,12,'0'),'{'||:'A'||'/a0000000-0000-4000-8000-'||lpad(i::text,12,'0')||'/a.jpg}'),case when i<=10 then '1' else 'P0001 limite_demandes' end) from generate_series(2,11) i;
select essai('A insertion groupée','A',dep('a0000000-0000-4000-8000-000000000099','{'||:'A'||'/a0000000-0000-4000-8000-000000000099/a.jpg}'),'P0001 limite_demandes');
select essai('A reprise de la 10e','A',dep('a0000000-0000-4000-8000-000000000010','{'||:'A'||'/a0000000-0000-4000-8000-000000000010/a.jpg}'),'23505');
select essai('B non concerné','B',dep('b0000000-0000-4000-8000-000000000002','{'||:'B'||'/b0000000-0000-4000-8000-000000000002/a.jpg}'),'1');
select essai('B 9 d''un coup','B','insert into public.requests(id,property_type,construction_period,purchase_stage,concerns,photos,consent) select i.id,''maison'',''x'',''x'',''{f}'',array['||quote_literal(:'B'||'/')||'||i.id||''/a.jpg''],true from (select gen_random_uuid() id from generate_series(1,9)) i','P0001 limite_demandes');
-- 200 photos
insert into storage.objects select 'photos', :'A'||'/'||:'DA'||'/p'||i||'.jpg', now()-interval '2 days' from generate_series(1,198) i;
select essai('201e photo','A',format('insert into storage.objects values(''photos'',''%s/%s/trop.jpg'')',:'A',:'DA'),'42501');
select essai('M photos sans demande','M','select * from public.orphan_photos()','198');
select essai('B photos sans demande','B','select * from public.orphan_photos()','0');
insert into storage.objects values('photos', :'B'||'/'||:'DB'||'/recente.jpg', now());
select essai('M envoi en cours non listé','M','select * from public.orphan_photos()','198');
select essai('M supprime ces photos','M','delete from storage.objects where name in (select public.orphan_photos())','198');
-- EFFACEMENT
select essai('A ses photos','A','delete from storage.objects','2');
select essai('A sa demande','A',format('V:select public.delete_request(%L)',:'DA'),'true');
select essai('A une seconde fois','A',format('V:select public.delete_request(%L)',:'DA'),'false');
select essai('A peut redéposer','A',dep('a0000000-0000-4000-8000-000000000011','{'||:'A'||'/a0000000-0000-4000-8000-000000000011/a.jpg}'),'1');
select essai('M supprime B','M',format('delete from public.requests where id=%L',:'DB'),'1');
delete from auth.users where id=:'A';
select essai('compte supprimé, demandes parties','M',format('select 1 from public.requests where user_id=%L',:'A'),'0');
select essai('compte supprimé, profil parti','post',format('select 1 from public.profiles where user_id=%L',:'A'),'0');

-- ROADMAP
\set M 'cccccccc-0000-4000-8000-000000000003'
\set D 'd0000000-0000-4000-8000-00000000000d'
\set E 'e0000000-0000-4000-8000-00000000000e'
\set F 'f0000000-0000-4000-8000-00000000000f'
\set T '70000000-0000-4000-8000-000000000007'
-- Inscription : par le service de comptes, qui n'a aucun droit sur public. Les métadonnées ne comptent pas.
set role supabase_auth_admin;
insert into auth.users values (:'D','d@example.org'),(:'E','e@example.org'),(:'F','f@example.org');
insert into auth.users values ('11111111-0000-4000-8000-000000000001','meta@example.org','{"is_admin":true,"role":"admin"}','{"is_admin":true}');
reset role;
select essai('un profil par compte','post','select 1 from auth.users u left join public.profiles p on p.user_id=u.id where p.user_id is null','0');
select essai('compte d''avant la roadmap rattrapé','post','V:select p.is_admin from public.profiles p join auth.users u on u.id=p.user_id where u.email=''ancien@example.org''','false');
select essai('personne n''est admin à l''inscription','post','select 1 from public.profiles where is_admin','0');
-- L'inscription marche quand l'ajout du profil échoue, puis quand la table manque ou quand la ligne existe déjà.
-- Les deux avertissements attendus sont tus ; le décompte plus bas les contrôle.
set client_min_messages = error;
alter table public.profiles add constraint panne check (false) not valid;
select essai('inscription malgré un profil refusé','post','insert into auth.users values(''22222222-0000-4000-8000-000000000001'',''p1@example.org'')','1');
alter table public.profiles drop constraint panne;
alter table public.profiles rename to profiles_absente;
select essai('inscription sans table profiles','post','insert into auth.users values(''22222222-0000-4000-8000-000000000002'',''p2@example.org'')','1');
alter table public.profiles_absente rename to profiles;
set client_min_messages = warning;
alter table public.profiles drop constraint profiles_user_id_fkey;
insert into public.profiles values('22222222-0000-4000-8000-000000000003');
select essai('inscription, profil déjà là','post','insert into auth.users values(''22222222-0000-4000-8000-000000000003'',''p3@example.org'')','1');
alter table public.profiles add constraint profiles_user_id_fkey foreign key (user_id) references auth.users (id) on delete cascade;
select essai('les comptes existent, sans profil pour les deux premiers','post','V:select count(*)||''/''||count(p.user_id) from auth.users u left join public.profiles p on p.user_id=u.id where u.email like ''p_@example.org''','3/1');
insert into public.profiles (user_id) select id from auth.users on conflict do nothing;
update public.profiles set is_admin=true where user_id in (:'D',:'E',:'F');
-- Le coordinateur, rôle postgres, sans compte.
select essai('coordinateur crée','post',format('insert into public.tasks(id,title,position,agent,report,assignee_id) values(%L,''carte'',1,''w1'',''fait'',%L)',:'T',:'D'),'1');
select essai('coordinateur, carte sans auteur','post','V:select created_by is null and status=''backlog'' and completed_at is null from public.tasks','true');
select essai('coordinateur termine','post','update public.tasks set status=''done'',agent=''w2'',report=''r''','1');
select essai('coordinateur, date de fin','post','V:select completed_at is not null from public.tasks','true');
select essai('coordinateur, agent '||a,'post',format('update public.tasks set agent=%L',a),r) from (values ('expert','23514'),('pirate','23514'),('','23514'),('w3','1'),('w1','1'),('w2','1')) t(a,r);
select essai('coordinateur, compte rendu trop long','post','update public.tasks set report=repeat(''x'',4001)','23514');
select essai('coordinateur, affecte un non-admin','post',format('update public.tasks set assignee_id=%L',:'M'),'23514 assigne_non_admin');
-- Refus : visiteur, résident, expert non admin, admin déchu, compte aux métadonnées d'admin, jeton sans identité.
insert into auth.users values(:'A','a@example.org');
select essai('F admin, avant d''être déchu','F','select 1 from public.tasks','1');
select essai('F crée','F','insert into public.tasks(title,position) values(''de F'',9)','1');
update public.profiles set is_admin=false where user_id=:'F';
select essai('visiteur '||q,'anon',q,'42501') from (values
 ('select 1 from public.tasks'),('insert into public.tasks(title,position) values(''x'',1)'),('update public.tasks set title=''x'''),('delete from public.tasks'),('truncate public.tasks'),
 ('select 1 from public.profiles'),('update public.profiles set is_admin=true'),('delete from public.profiles'),(format('insert into public.profiles values(%L,true)',:'A')),('truncate public.profiles'),
 ('select public.is_admin()'),('select 1 from public.list_admins()'),('select public.create_profile()'),('select public.stamp_task()'),('select public.check_task()')) t(q);
select essai('non-admin '||q,w,q,a) from (values ('A'),('B'),('M'),('F'),('X'),('vide')) u(w), (values
 ('select 1 from public.tasks','0'),('select count(*) from public.tasks having count(*)>0','0'),
 ('insert into public.tasks(title,position) values(''x'',1)','42501'),
 ('insert into public.tasks(title,position,assignee_id) values(''x'',1,auth.uid())','42501'),
 -- Même refus que la personne visée soit admin ou non : rien à deviner.
 (format('insert into public.tasks(title,position,assignee_id) values(''x'',1,%L)',:'D'),'42501'),
 (format('insert into public.tasks(title,position,assignee_id) values(''x'',1,%L)',:'M'),'42501'),
 ('insert into public.tasks(title,position) select ''x'',i from generate_series(1,600) i','42501'),
 ('update public.tasks set title=''x''','0'),('update public.tasks set status=''ready'',position=0','0'),('update public.tasks set assignee_id=auth.uid()','0'),
 ('update public.tasks set agent=''w3''','42501'),('update public.tasks set report=''x''','42501'),
 ('delete from public.tasks','0'),('truncate public.tasks','42501'),
 ('V:select public.is_admin()','false'),('select 1 from public.list_admins()','0'),
 ('update public.profiles set is_admin=true','42501'),('update public.profiles set is_admin=true where user_id=auth.uid()','42501'),
 ('update public.profiles set user_id=auth.uid() where is_admin','42501'),
 ('insert into public.profiles values(auth.uid(),true)','42501'),('insert into public.profiles(user_id) values(gen_random_uuid())','42501'),
 ('insert into public.profiles values(auth.uid(),true) on conflict (user_id) do update set is_admin=true','42501'),
 ('delete from public.profiles','42501'),('truncate public.profiles','42501'),('alter table public.profiles disable row level security','42501'),('create or replace function public.is_admin() returns boolean language sql as ''select true''','42501'),
 ('select public.create_profile()','42501'),('select public.stamp_task()','42501'),('select public.check_task()','42501')) t(q,a);
select essai('lit sa seule ligne',w,'V:select count(*)||'' ''||bool_and(user_id=auth.uid())||'' ''||bool_or(is_admin) from public.profiles','1 true false') from (values ('A'),('B'),('M'),('F'),('X')) u(w);
select essai('jeton sans identité, aucun profil','vide','select 1 from public.profiles','0');
select essai('métadonnées sans effet',w,'V:select set_config(''request.jwt.claims'',''{"role":"authenticated","is_admin":true,"user_metadata":{"is_admin":true},"app_metadata":{"is_admin":true}}'',true) is not null and not public.is_admin() and not exists(select 1 from public.tasks) and not exists(select 1 from public.list_admins())','true') from (values ('A'),('M'),('F')) u(w);
update auth.users set raw_user_meta_data='{"is_admin":true}', raw_app_meta_data='{"is_admin":true}' where id=:'B';
select essai('métadonnées du compte sans effet','B','V:select public.is_admin()','false');
select essai('rien n''a bougé','post','V:select string_agg(title||coalesce(agent,''''),'','' order by position) from public.tasks','cartew2,de F');
select essai('les admins sont les mêmes','post','V:select string_agg(u.email,'','' order by email) from public.profiles p join auth.users u on u.id=p.user_id where is_admin','d@example.org,e@example.org');
-- ADMIN : ses droits, et pas plus.
select essai('admin '||q,'D',q,a) from (values
 ('V:select public.is_admin()','true'),('V:select string_agg(email,'','') from public.list_admins()','d@example.org,e@example.org'),
 ('V:select string_agg(k,'','' order by k) from (select * from public.list_admins() limit 1) a, jsonb_object_keys(to_jsonb(a)) k','email,user_id'),
 ('V:select count(*)||'' ''||bool_and(user_id=auth.uid()) from public.profiles','1 true'),
 ('select 1 from public.tasks','2'),
 ('insert into public.tasks(title,description,status,position,assignee_id) values(''neuve'',''d'',''ready'',2,auth.uid())','1'),
 ('V:select created_by=auth.uid() and assignee_id=auth.uid() and agent is null and report is null and completed_at is null from public.tasks where title=''neuve''','true'),
 (format('update public.tasks set assignee_id=%L,title=''neuve 2'',description=null,position=1.5 where title=''neuve''',:'E'),'1'),
 ('update public.tasks set assignee_id=null where title=''neuve 2''','1'),
 ('update public.tasks set status=''done'' where title=''neuve 2''','1'),('V:select completed_at is not null from public.tasks where title=''neuve 2''','true'),
 ('update public.tasks set status=''in_progress'' where title=''neuve 2''','1'),('V:select completed_at is null from public.tasks where title=''neuve 2''','true'),
 (format('update public.tasks set assignee_id=%L',:'M'),'23514 assigne_non_admin'),(format('update public.tasks set assignee_id=%L',:'F'),'23514 assigne_non_admin'),(format('update public.tasks set assignee_id=%L',:'B'),'23514 assigne_non_admin'),
 (format('insert into public.tasks(title,position,assignee_id) values(''x'',1,%L)',:'B'),'23514 assigne_non_admin'),
 ('update public.tasks set assignee_id=gen_random_uuid()','23503'),
 ('update public.profiles set is_admin=true','42501'),('update public.profiles set is_admin=false','42501'),(format('insert into public.profiles values(%L,true)',:'B'),'42501'),('delete from public.profiles','42501'),
 ('truncate public.tasks','42501'),
 -- is_admin n'ouvre que la roadmap.
 ('select 1 from public.requests','0'),('select 1 from public.events','0'),('select 1 from public.members','0'),('select 1 from storage.objects','0'),
 ('update public.requests set status=''envoyée''','0'),('delete from public.requests','0'),('select * from public.orphan_photos()','0'),(format('insert into public.members values(%L)',:'D'),'42501'),
 ('update auth.users set email=''x''','42501'),
 -- Longueurs et valeurs.
 ('insert into public.tasks(title,position) values('''',1)','23514'),('insert into public.tasks(title,position) values(E'' \t\n'',1)','23514'),('insert into public.tasks(title,position) values(null,1)','23502'),
 ('insert into public.tasks(title,position) values(repeat(''é'',121),1)','23514'),('update public.tasks set title=repeat(''x'',121)','23514'),('update public.tasks set title=''''','23514'),
 ('insert into public.tasks(title,position,description) values(''x'',1,repeat(''x'',4001))','23514'),('update public.tasks set description=repeat(''x'',4001)','23514'),
 ('insert into public.tasks(title,position) values(''x'',null)','23502'),('insert into public.tasks(title) values(''x'')','23502'),('update public.tasks set position=''NaN''','23514'),('update public.tasks set position=''infinity''','23514'),('update public.tasks set position=''-infinity''','23514'),
 ('update public.tasks set status=''pirate''','23514'),('update public.tasks set status=null','23502'),
 ('insert into public.tasks(title,position,description) values(repeat(''é'',120),3,repeat(''é'',4000))','1'),
 ('delete from public.tasks where position=3','1')) t(q,a);
select essai('admin '||c||' imposé à la création','D',format('insert into public.tasks(title,position,%s) values(''x'',1,%s)',c,v),'42501'),
       essai('admin '||c||' modifié','D',format('update public.tasks set %s=%s',c,v),'42501') from (values
 ('id','gen_random_uuid()'),('agent','''w1'''),('report','''x'''),('created_by',quote_literal(:'E')),('created_at','now()'),('updated_at','now()'),('completed_at','now()')) t(c,v);
select essai('E voit la carte de D','E','select 1 from public.tasks where title=''neuve 2''','1');
select essai('E modifie la carte du coordinateur','E','update public.tasks set title=''carte E'' where title=''carte''','1');
-- Dates tenues par la base.
alter table public.tasks disable trigger user;
update public.tasks set updated_at='2020-01-01', created_at='2020-01-01', completed_at='2020-01-01' where id=:'T';
alter table public.tasks enable trigger user;
select essai('updated_at avance, completed_at reste','D',format('update public.tasks set position=0.5 where id=%L',:'T'),'1');
select essai('updated_at avance, completed_at reste','D',format('V:select updated_at>''2021-01-01'' and created_at=''2020-01-01'' and completed_at=''2020-01-01'' from public.tasks where id=%L',:'T'),'true');
-- Admin déchu, puis supprimé, pendant qu'une carte lui est affectée.
update public.tasks set assignee_id=:'E' where id=:'T';
update public.profiles set is_admin=false where user_id=:'E';
select essai('E déchu ne voit plus rien','E','select 1 from public.tasks','0');
select essai('E déchu ne crée plus','E','insert into public.tasks(title,position) values(''x'',1)','42501');
select essai('E déchu, plus dans la liste','D','V:select string_agg(email,'','') from public.list_admins()','d@example.org');
select essai('sa carte reste modifiable','D',format('update public.tasks set title=''c'',assignee_id=%L where id=%L',:'E',:'T'),'1');
select essai('mais une autre ne lui est plus affectée','D',format('update public.tasks set assignee_id=%L where title=''neuve 2''',:'E'),'23514 assigne_non_admin');
select essai('suppression du compte E','post',format('delete from auth.users where id=%L',:'E'),'1');
select essai('suppression du compte F','post',format('delete from auth.users where id=%L',:'F'),'1');
select essai('cartes gardées, sans personne ni auteur','D','V:select count(*)||'' ''||count(assignee_id)||'' ''||count(created_by) from public.tasks','3 0 1');
-- 500 cartes.
select essai('admin jusqu''à 500','D','insert into public.tasks(title,position) select ''n'',i from generate_series(1,497) i','497');
select essai('admin 501e','D','insert into public.tasks(title,position) values(''n'',1)','P0001 limite_taches');
select essai('coordinateur 501e','post','insert into public.tasks(title,position) values(''n'',1)','P0001 limite_taches');
select essai('à 500, modifier marche','D','update public.tasks set title=''m'' where title=''n''','497');
select essai('à 500, un non-admin n''apprend rien','M','insert into public.tasks(title,position) values(''n'',1)','42501');
select essai('admin supprime','D','delete from public.tasks where title=''m''','497');
select essai('admin, 498 d''un coup','D','insert into public.tasks(title,position) select ''n'',i from generate_series(1,498) i','P0001 limite_taches');
select essai('compte supprimé, jeton encore valide','E','V:select public.is_admin() or exists(select 1 from public.tasks)','false');
-- ANCIENS NOMS : plus rien ne les porte, plus rien ne les lit.
select essai('anciens objets','post',$q$V:select string_agg(distinct nom, ', ') from (
   select relname::text from pg_class where relnamespace='public'::regnamespace
   union all select attname from pg_attribute a join pg_class c on c.oid=a.attrelid where c.relnamespace='public'::regnamespace and not attisdropped
   union all select conname from pg_constraint where connamespace='public'::regnamespace
   union all select policyname from pg_policies
   union all select tgname from pg_trigger
   union all select unnest(array[proname::text]||proargnames) from pg_proc where pronamespace='public'::regnamespace and proname not in ('essai','dep')
   union all select m[1] from pg_proc, regexp_matches(prosrc, '[.](\w+)', 'g') m where pronamespace='public'::regnamespace and proname not in ('essai','dep')
  ) o(nom) where nom ~ '(^|[_ ])(demandes?|evenements|membres|profils?|taches?|avis|admins|acheteur|public)([_ ]|$)' and nom not in ('list_admins','tasks all admins','events insert public','public')
   or nom in ('cree_le','type_bien','lieu','epoque','moment','doutes','consentement','statut','commentaire','vu','inconnu','qui_appeler','publie_le','nom','titre','colonne','assigne_a','compte_rendu','cree_par','maj_le','terminee_le',
    'place_pour_photo','est_admin','sa propre ligne')
   or nom ~ '_(cree_le|type_bien|lieu|epoque|moment|doutes|consentement|statut|commentaire|vu|inconnu|qui_appeler|publie_le|nom|titre|colonne|assigne_a|compte_rendu|cree_par|maj_le|terminee_le)_'$q$,null);
select essai('ancienne fonction '||f,w,'select public.'||f,'42883') from (values ('anon'),('A'),('M'),('D'),('post')) u(w), (values
 ('lire_avis(gen_random_uuid())'),('mes_demandes()'),('supprimer_demande(gen_random_uuid())'),('photos_sans_demande()'),('place_pour_photo()'),('preparer_demande()'),
 ('creer_profil()'),('est_admin()'),('admins()'),('dater_tache()'),('controler_tache()')) t(f);
select essai('ancienne table '||n,w,'select 1 from public.'||n,'42P01') from (values ('anon'),('A'),('M'),('D'),('post')) u(w), (values ('demandes'),('evenements'),('membres'),('profils'),('taches')) t(n);
\o
do $$ declare n bigint; begin
  select count(*) filter (where not bon) into n from public.resultats;
  if n > 0 then raise exception '% contrôle(s) de droits en échec', n; end if;
end $$;
\t on
select count(*) || ' contrôles de droits, tous bons.' from public.resultats;
