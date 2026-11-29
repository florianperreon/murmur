-- Droits d'accès, refus compris, joués par `just sql` dans un Postgres jetable après schema.sql.
-- anon : visiteur. A et B : deux résidents. M : membre (expert), pas admin. X : compte sans adresse.
-- D et E : admins de la roadmap, pas membres. F : admin déchu. post : coordinateur. postD : rôle postgres, mais jeton de D. Attendu : nombre de lignes, valeur (requête « V: ») ou code de refus.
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
    when 'D' then 'd0000000-0000-4000-8000-00000000000d' when 'postD' then 'd0000000-0000-4000-8000-00000000000d' when 'E' then 'e0000000-0000-4000-8000-00000000000e' when 'F' then 'f0000000-0000-4000-8000-00000000000f' else '' end;
  role := case qui when 'anon' then 'anon' when 'post' then 'postgres' when 'postD' then 'postgres' else 'authenticated' end;
  begin
    perform set_config('request.jwt.claim.sub', uid, true);
    execute 'set local role '||role;
    if requete like 'V:%' then execute substr(requete,3) into r; else execute requete; get diagnostics n = row_count; r := n::text; end if;
  exception when others then r := sqlstate || case when sqlerrm in ('limite_demandes','photos_hors_dossier','compte_requis','assigne_non_admin','limite_taches','deplacement_interdit','limite_commentaires','auteur_interdit','limite_analyses') then ' '||sqlerrm else '' end; end;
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
insert into auth.users values ('11111111-0000-4000-8000-000000000001','meta@example.org','{"is_admin":true,"role":"admin","email":"pirate@example.org"}','{"is_admin":true}');
reset role;
select essai('un profil par compte','post','select 1 from auth.users u left join public.profiles p on p.user_id=u.id where p.user_id is null','0');
select essai('compte d''avant la roadmap rattrapé','post','V:select p.is_admin from public.profiles p join auth.users u on u.id=p.user_id where u.email=''ancien@example.org''','false');
select essai('personne n''est admin à l''inscription','post','select 1 from public.profiles where is_admin','0');
-- L'inscription marche quand l'ajout du profil échoue, puis quand la table manque ou quand la ligne existe déjà.
-- Les avertissements attendus sont tus ; le décompte plus bas les contrôle.
set client_min_messages = error;
alter table public.profiles add constraint panne check (false) not valid;
select essai('inscription malgré un profil refusé','post','insert into auth.users values(''22222222-0000-4000-8000-000000000001'',''p1@example.org'')','1');
alter table public.profiles drop constraint panne;
alter table public.profiles add constraint panne check (email is null) not valid;
select essai('inscription malgré un e-mail non copié','post','insert into auth.users values(''22222222-0000-4000-8000-000000000004'',''q4@example.org'')','1');
select essai('changement d''e-mail malgré une copie refusée','post','update auth.users set email=''q4b@example.org'' where email=''q4@example.org''','1');
select essai('profil créé, sans e-mail','post','V:select count(*)||'' ''||count(email) from public.profiles where user_id=''22222222-0000-4000-8000-000000000004''','1 0');
alter table public.profiles drop constraint panne;
alter table public.profiles rename to profiles_absente;
select essai('inscription sans table profiles','post','insert into auth.users values(''22222222-0000-4000-8000-000000000002'',''p2@example.org'')','1');
select essai('changement d''e-mail sans table profiles','post','update auth.users set email=''p2b@example.org'' where email=''p2@example.org''','1');
update auth.users set email='p2@example.org' where email='p2b@example.org';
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
select essai('coordinateur, agent '||a,'post',format('update public.tasks set agent=%L',a),r) from (values ('expert','23514'),('pirate','23514'),('','23514'),
 ('w0','23514'),('w10','23514'),('w11','23514'),('W1','23514'),('w','23514'),('4','23514'),(' w4','23514'),('w4 ','23514'),(E'w4\n','23514'),('w4,w5','23514'),('w4''','23514'),('w²','23514'),('un texte libre','23514'),('coordinateur','23514'),
 (null,'1'),('w9','1'),('w8','1'),('w7','1'),('w6','1'),('w5','1'),('w4','1'),('w3','1'),('w1','1'),('w2','1')) t(a,r);
select essai('coordinateur crée, agent '||a,'post',format('insert into public.tasks(title,position,agent) values(''x'',1,%L)',a),r) from (values ('w0','23514'),('w10','23514'),('W1','23514'),('','23514'),('un texte libre','23514'),('w4','1'),('w9','1')) t(a,r);
delete from public.tasks where title='x';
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
 ('select public.is_admin()'),('select 1 from public.list_admins()'),('select public.create_profile()'),('select public.stamp_task()'),('select public.check_task()'),('select public.guard_task_move()'),
 ('update public.tasks set agent=''w4'''),('insert into public.tasks(title,position,agent) values(''x'',1,''w4'')'),
 ('select version from public.tasks'),('insert into public.tasks(title,position,version) values(''x'',1,''1.2.3'')'),('update public.tasks set version=''1.2.3''')) t(q);
select essai('non-admin '||q,w,q,a) from (values ('A'),('B'),('M'),('F'),('X'),('vide')) u(w), (values
 ('select 1 from public.tasks','0'),('select count(*) from public.tasks having count(*)>0','0'),
 ('insert into public.tasks(title,position) values(''x'',1)','42501'),
 ('insert into public.tasks(title,position,assignee_id) values(''x'',1,auth.uid())','42501'),
 -- Même refus que la personne visée soit admin ou non : rien à deviner.
 (format('insert into public.tasks(title,position,assignee_id) values(''x'',1,%L)',:'D'),'42501'),
 (format('insert into public.tasks(title,position,assignee_id) values(''x'',1,%L)',:'M'),'42501'),
 ('insert into public.tasks(title,position) select ''x'',i from generate_series(1,600) i','42501'),
 ('update public.tasks set title=''x''','0'),('update public.tasks set status=''ready'',position=0','0'),('update public.tasks set assignee_id=auth.uid()','0'),
 ('update public.tasks set agent=''w3''','42501'),('update public.tasks set agent=''w4''','42501'),('update public.tasks set agent=null','42501'),('insert into public.tasks(title,position,agent) values(''x'',1,''w4'')','42501'),('update public.tasks set report=''x''','42501'),
 ('select version from public.tasks','0'),('insert into public.tasks(title,position,version) values(''x'',1,''1.2.3'')','42501'),('update public.tasks set version=''1.2.3''','42501'),('update public.tasks set version=null','42501'),
 ('delete from public.tasks','0'),('truncate public.tasks','42501'),
 ('V:select public.is_admin()','false'),('select 1 from public.list_admins()','0'),
 ('update public.profiles set is_admin=true','42501'),('update public.profiles set is_admin=true where user_id=auth.uid()','42501'),
 ('update public.profiles set user_id=auth.uid() where is_admin','42501'),
 ('insert into public.profiles values(auth.uid(),true)','42501'),('insert into public.profiles(user_id) values(gen_random_uuid())','42501'),
 ('insert into public.profiles values(auth.uid(),true) on conflict (user_id) do update set is_admin=true','42501'),
 ('delete from public.profiles','42501'),('truncate public.profiles','42501'),('alter table public.profiles disable row level security','42501'),('create or replace function public.is_admin() returns boolean language sql as ''select true''','42501'),
 ('select public.create_profile()','42501'),('select public.stamp_task()','42501'),('select public.check_task()','42501'),('select public.guard_task_move()','42501')) t(q,a);
select essai('lit sa seule ligne',w,'V:select count(*)||'' ''||bool_and(user_id=auth.uid())||'' ''||bool_or(is_admin) from public.profiles','1 true false') from (values ('A'),('B'),('M'),('F'),('X')) u(w);
select essai('jeton sans identité, aucun profil','vide','select 1 from public.profiles','0');
select essai('métadonnées sans effet',w,'V:select set_config(''request.jwt.claims'',''{"role":"authenticated","is_admin":true,"user_metadata":{"is_admin":true},"app_metadata":{"is_admin":true}}'',true) is not null and not public.is_admin() and not exists(select 1 from public.tasks) and not exists(select 1 from public.list_admins())','true') from (values ('A'),('M'),('F')) u(w);
update auth.users set raw_user_meta_data='{"is_admin":true}', raw_app_meta_data='{"is_admin":true}' where id=:'B';
select essai('métadonnées du compte sans effet','B','V:select public.is_admin()','false');
select essai('rien n''a bougé','post','V:select string_agg(title||coalesce(agent,''''),'','' order by position) from public.tasks','cartew2,de F');
select essai('les admins sont les mêmes','post','V:select string_agg(u.email,'','' order by u.email) from public.profiles p join auth.users u on u.id=p.user_id where is_admin','d@example.org,e@example.org');
-- ADMIN : ses droits, et pas plus.
select essai('admin '||q,'D',q,a) from (values
 ('V:select public.is_admin()','true'),('V:select string_agg(email,'','') from public.list_admins()','d@example.org,e@example.org'),
 ('V:select string_agg(k,'','' order by k) from (select * from public.list_admins() limit 1) a, jsonb_object_keys(to_jsonb(a)) k','email,user_id'),
 ('V:select count(*)||'' ''||bool_and(user_id=auth.uid()) from public.profiles','1 true'),
 ('select 1 from public.tasks','2'),
 ('insert into public.tasks(title,description,status,position,assignee_id) values(''neuve'',''d'',''backlog'',2,auth.uid())','1'),
 ('V:select created_by=auth.uid() and assignee_id=auth.uid() and agent is null and report is null and completed_at is null from public.tasks where title=''neuve''','true'),
 (format('update public.tasks set assignee_id=%L,title=''neuve 2'',description=null,position=1.5 where title=''neuve''',:'E'),'1'),
 ('update public.tasks set assignee_id=null where title=''neuve 2''','1'),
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
 ('id','gen_random_uuid()'),('agent','''w1'''),('agent','''w4'''),('agent','null'),('report','''x'''),('version','''1.2.3'''),('created_by',quote_literal(:'E')),('created_at','now()'),('updated_at','now()'),('completed_at','now()')) t(c,v);
select essai('E voit la carte de D','E','select 1 from public.tasks where title=''neuve 2''','1');
select essai('E modifie la carte du coordinateur','E','update public.tasks set title=''carte E'' where title=''carte''','1');
-- DÉPLACEMENTS : une carte par colonne, et une cinquième pour les écritures groupées.
select essai('coordinateur crée en '||s,'post',format('insert into public.tasks(id,title,status,position) values(%L,%L,%L,%s)',i,'m '||s,s,p),'1')
from (values ('backlog',11,'b1'),('ready',12,'b2'),('in_progress',13,'b3'),('done',14,'b4')) v(s,p,n), lateral (select '7000000'||substr(n,2)||'-0000-4000-8000-000000000008') x(i);
create table public.depart as select * from public.tasks;
select essai('date de fin posée','post','V:select count(completed_at) from public.tasks where title like ''m %''','1');
select essai(w||' crée en '||s,w,format('insert into public.tasks(title,status,position) values(''x'',%L,1)',s),
  case when w not in ('D','E') then '42501' when s='backlog' then '1' else '42501 deplacement_interdit' end)
from (values ('anon'),('A'),('M'),('F'),('X'),('vide'),('D'),('E')) u(w), (values ('backlog'),('ready'),('in_progress'),('done')) c(s) where w not in ('A','M','F','X','vide') or s='backlog';
delete from public.tasks where title='x';
select essai('admin, colonne par défaut','D','insert into public.tasks(title,position) values(''x'',1)','1');
delete from public.tasks where title='x';
select essai('admin crée un lot mêlé','D','insert into public.tasks(title,status,position) values(''x'',''backlog'',1),(''x'',''ready'',1)','42501 deplacement_interdit');
-- Les 16 trajets, l'ordre seul, puis les deux ensemble.
select essai('admin '||a||' > '||b||' '||k,'D',format('update public.tasks set %s where title=%L', case k when 'colonne' then format('status=%L',b) when 'ordre' then 'position=position+1' else format('status=%L,position=position+1',b) end,'m '||a),
  case when (k='colonne' and a=b) or (a in ('backlog','ready') and b in ('backlog','ready')) then '1' else '42501 deplacement_interdit' end),
 essai('remise en place','post',format('update public.tasks t set status=d.status, position=d.position from public.depart d where d.id=t.id and t.title=%L','m '||a),'1')
from (values ('backlog'),('ready'),('in_progress'),('done')) x(a), (values ('backlog'),('ready'),('in_progress'),('done')) y(b), (values ('colonne'),('ordre'),('les deux')) z(k) where k<>'ordre' or a=b;
select essai(w||' ne déplace rien',w,q,case w when 'anon' then '42501' else '0' end)
from (values ('anon'),('A'),('B'),('M'),('F'),('X'),('vide')) u(w), (values ('update public.tasks set status=''done'''),('update public.tasks set status=''ready'''),('update public.tasks set position=99')) t(q);
select essai('admin, '||q,'D',q,a) from (values
 ('update public.tasks set status=status,position=position where title like ''m %''','4'),
 ('update public.tasks set title=title,description=''d'',assignee_id=auth.uid(),status=status,position=position where title like ''m %''','4'),
 ('update public.tasks set assignee_id=null where title like ''m %''','4'),
 ('update public.tasks set status=''ready'' where title like ''m %''','42501 deplacement_interdit'),('update public.tasks set position=position+1 where title like ''m %''','42501 deplacement_interdit'),
 ('update public.tasks set position=position+1 where title in (''m backlog'',''m ready'')','2'),('update public.tasks set position=position-1 where title in (''m backlog'',''m ready'')','2'),
 ('update public.tasks set status=case status when ''ready'' then ''in_progress'' else status end','42501 deplacement_interdit'),
 ('with d as (update public.tasks set position=0 where title=''m done'' returning 1) select 1 from d','42501 deplacement_interdit'),
 ('merge into public.tasks t using (select 1) s on t.title=''m done'' when matched then update set position=0','42501 deplacement_interdit'),
 ('merge into public.tasks t using (select 1) s on t.title=''absente'' when not matched then insert (title,status,position) values(''x'',''done'',1)','42501 deplacement_interdit'),
 ('insert into public.tasks(id,title,position) select id,title,position from public.tasks where title=''m done'' on conflict (id) do update set status=''ready''','42501'),
 ('insert into public.tasks(title,position) values(''x'',1) on conflict (id) do update set status=''done''','1')) t(q,a);
delete from public.tasks where title='x';
-- Par une fonction qui passe outre les droits et la RLS, et avec le rôle postgres mais un jeton : même refus.
create function public.passe_outre(q text) returns void language plpgsql security definer as 'begin execute q; end';
select essai(w||' par RPC, '||q,w,format(case when w='postD' then '%s' else 'select public.passe_outre(%L)' end, q),case when a then '1' else '42501 deplacement_interdit' end)
from (values ('anon'),('A'),('M'),('F'),('vide'),('D'),('postD')) u(w), (values
 ('update public.tasks set status=''in_progress'' where title=''m ready''',false),('update public.tasks set status=''ready'' where title=''m done''',false),('update public.tasks set position=0 where title=''m in_progress''',false),
 ('insert into public.tasks(title,status,position) values(''x'',''done'',1)',false),
 ('insert into public.tasks select * from public.tasks where title=''m backlog'' on conflict (id) do update set status=''done''',false),
 ('insert into public.tasks select * from public.tasks where title=''m backlog'' on conflict (id) do update set status=''ready''',true),
 ('update public.tasks set status=''backlog'' where title=''m backlog''',true)) t(q,a);
drop function public.passe_outre(text);
select essai('coordinateur '||a||' > '||b,'post',format('update public.tasks set status=%L,position=position+1 where title=%L',b,'m '||a),'1'),
 essai('remise en place','post',format('update public.tasks t set status=d.status, position=d.position from public.depart d where d.id=t.id and t.title=%L','m '||a),'1')
from (values ('backlog'),('ready'),('in_progress'),('done')) x(a), (values ('backlog'),('ready'),('in_progress'),('done')) y(b);
-- Le rôle par défaut de la session, celui de l'éditeur SQL, est aussi le coordinateur.
update public.tasks set status='in_progress' where title='m done';
update public.tasks set status='done' where title='m in_progress';
update public.tasks t set status=d.status, position=d.position from public.depart d where d.id=t.id;
select essai('rien n''a été déplacé','post','V:select count(*) from public.tasks t join public.depart d using(id) where (t.status,t.position)=(d.status,d.position)',(select count(*)::text from public.depart));
select essai('admin modifie en '||s,'D',format('update public.tasks set title=title||''!'',description=''z'',assignee_id=%L where title=%L',:'E','m '||s),'1'),
 essai('admin supprime en '||s,'D',format('delete from public.tasks where title=%L','m '||s||'!'),'1') from (values ('backlog'),('ready'),('in_progress'),('done')) c(s);
-- VERSION : écrite par le coordinateur seul.
select essai('version '||v,'post',format('update public.tasks set version=%L where id=%L',v,:'T'),r) from (values
 ('1.2','23514'),('1.2.3.4','23514'),('v1.2.3','23514'),('1.2.x','23514'),('1..3','23514'),('','23514'),(' 1.2.3','23514'),(E'1.2.3\n','23514'),(E'x\n1.2.3','23514'),('1.2.3-a','23514'),
 ('1.2.34567890123456789','23514'),('1.2.3456789012345678','1'),(null,'1'),('10.20.30','1')) t(v,r);
select essai('version, lue par les admins',w,format('V:select version from public.tasks where id=%L',:'T'),'10.20.30') from (values ('D'),('E')) u(w);
select essai('version, nulle par défaut','D','V:select count(version)||'' ''||(count(*)>1) from public.tasks','1 true');
select essai('version, droits de '||w,'post',format('V:select string_agg(p,'','') from unnest(array[''select'',''insert'',''update'',''references'']) p where has_column_privilege(%L,''public.tasks'',''version'',p)',w),r) from (values ('anon',null),('authenticated','select')) t(w,r);
select essai('version effacée','D','update public.tasks set version=null','42501');
drop table public.depart;
-- MODÈLE ET EFFORT : choisis par les admins dans toute colonne, vus par eux seuls.
insert into public.tasks(title,status,position) select 'r '||c,c,30 from unnest(array['backlog','ready','in_progress','done']) c;
select essai('modèle et effort, défauts','D','V:select string_agg(distinct model||'' ''||effort,'','')||'' ''||(count(*)>5) from public.tasks','opus medium true');
select essai('visiteur '||q,'anon',q,'42501') from (values ('select model from public.tasks'),('select effort from public.tasks'),('update public.tasks set model=''haiku'''),('update public.tasks set effort=''low'''),
 ('insert into public.tasks(title,position,model) values(''x'',1,''haiku'')'),('insert into public.tasks(title,position,effort) values(''x'',1,''low'')')) t(q);
select essai(w||' '||q,w,q,a) from (values ('A'),('B'),('M'),('F'),('X'),('vide')) u(w), (values ('select model,effort from public.tasks','0'),('update public.tasks set model=''haiku''','0'),('update public.tasks set effort=''low''','0'),
 ('update public.tasks set model=''pirate''','0'),('insert into public.tasks(title,position,model,effort) values(''x'',1,''haiku'',''low'')','42501'),('insert into public.tasks(title,position,model) values(''x'',1,''pirate'')','42501')) t(q,a);
select essai('personne n''a rien changé','post','V:select string_agg(distinct model||'' ''||effort,'','') from public.tasks','opus medium');
select essai('droits sur '||c||' de '||w,'post',format('V:select string_agg(p,'','') from unnest(array[''select'',''insert'',''update'',''references'']) p where has_column_privilege(%L,''public.tasks'',%L,p)',w,c),r) from (values ('anon',null),('authenticated','select,insert,update')) t(w,r), (values ('model'),('effort')) k(c);
create table public.depart as select id,status,position,version,agent,report,completed_at from public.tasks;
select essai(w||', modèle '||coalesce(v,'vide'),w,format('update public.tasks set model=%L',v),case when r='1' then n else r end) from (select count(*)::text n from public.tasks) c, (values ('D'),('E'),('post')) u(w), (values ('sonnet','1'),('haiku','1'),('fable','1'),('opus','1'),
 ('Opus','23514'),('opus ','23514'),(E'opus\n','23514'),('','23514'),('gpt','23514'),('opus,sonnet','23514'),(null,'23502')) t(v,r);
select essai(w||', effort '||coalesce(v,'vide'),w,format('update public.tasks set effort=%L',v),case when r='1' then n else r end) from (select count(*)::text n from public.tasks) c, (values ('D'),('E'),('post')) u(w), (values ('low','1'),('high','1'),('xhigh','1'),('max','1'),('medium','1'),
 ('Medium','23514'),('medium ','23514'),(E'low\n','23514'),('','23514'),('ultra','23514'),(null,'23502')) t(v,r);
select essai('admin, colonne '||s,'D',format('update public.tasks set model=''sonnet'',effort=''high'' where title=%L','r '||s),'1'),
 essai('lu par l''autre admin, colonne '||s,'E',format('V:select string_agg(model||'' ''||effort,'','') from public.tasks where status=%L and (model,effort)<>(''opus'',''medium'')',s),'sonnet high')
from (values ('backlog'),('ready'),('in_progress'),('done')) t(s);
select essai('rien d''autre n''a bougé','post','V:select count(*) from (table public.depart except all select id,status,position,version,agent,report,completed_at from public.tasks) d','0');
select essai('le modèle n''ouvre aucun déplacement, '||q,'D','update public.tasks set model=''haiku'','||q||' where status=''in_progress''','42501 deplacement_interdit') from (values ('status=''ready'''),('status=''done'''),('position=99')) t(q);
select essai('ancienne page, modifie une carte réglée','D','update public.tasks set title=title where status=''done'' and model=''sonnet''','1');
select essai('le réglage reste','D','V:select model||'' ''||effort from public.tasks where status=''done'' and model=''sonnet''','sonnet high');
select essai('ancienne page, crée sans réglage','D','insert into public.tasks(title,position) values(''réglage'',1)','1'),
 essai('défauts donnés par la base','D','V:select model||'' ''||effort from public.tasks where title=''réglage''','opus medium'),
 essai('admin crée, réglage choisi','D','insert into public.tasks(title,position,model,effort) values(''réglage'',1,''fable'',''max'')','1'),
 essai('réglage gardé','D','V:select string_agg(model||'' ''||effort,'','' order by model) from public.tasks where title=''réglage''','fable max,opus medium'),
 essai('coordinateur crée, réglage choisi','post','insert into public.tasks(title,status,position,model,effort) values(''réglage'',''ready'',1,''haiku'',''xhigh'')','1');
select essai('admin crée, '||v,'D','insert into public.tasks(title,position,model,effort) values(''réglage'',1,'||v||')',r) from (values ('''gpt'',''low''','23514'),('''opus'',''ultra''','23514'),('null,''low''','23502'),('''opus'',null','23502')) t(v,r);
select essai('le réglage n''ouvre pas une autre colonne','D','insert into public.tasks(title,status,position,model,effort) values(''réglage'',''ready'',1,''haiku'',''low'')','42501 deplacement_interdit');
delete from public.tasks where title='réglage' or title like 'r %';
update public.tasks set model='opus', effort='medium';
drop table public.depart;
-- E-MAIL DANS PROFILES : copié par la base seule, chacun ne lit que le sien.
insert into public.profiles (user_id) select id from auth.users on conflict do nothing;
select essai('e-mail du compte d''avant la colonne','post','V:select p.email from public.profiles p join auth.users u on u.id=p.user_id where u.id=''99999999-0000-4000-8000-000000000009''','ancien@example.org');
select essai('e-mail copié à l''inscription','post','V:select string_agg(p.email,'','' order by p.email) from public.profiles p where user_id in (select id from auth.users where email in (''d@example.org'',''e@example.org'',''meta@example.org''))','d@example.org,e@example.org,meta@example.org');
select essai('e-mail copié dans un profil déjà là','post','V:select email from public.profiles where user_id=''22222222-0000-4000-8000-000000000003''','p3@example.org');
select essai('e-mail vide pour un compte sans adresse','X','V:select count(*)||'' ''||count(email) from public.profiles','1 0');
select essai('lit son seul e-mail',w,'V:select string_agg(coalesce(email,''-''),'','') from public.profiles',a) from (values ('A','a@example.org'),('B','b@example.org'),('M','m@example.org'),('F','f@example.org'),('D','d@example.org'),('E','e@example.org'),('X','-'),('vide',null)) u(w,a);
select essai('e-mail des autres, jamais',w,'select email from public.profiles where user_id<>auth.uid()','0') from (values ('A'),('B'),('M'),('F'),('X'),('vide'),('D'),('E')) u(w);
select essai('visiteur '||q,'anon',q,'42501') from (values ('select email from public.profiles'),('update public.profiles set email=''x'''),('insert into public.profiles(user_id,email) values(gen_random_uuid(),''x'')'),('select public.copy_profile_email()')) t(q);
select essai(w||' '||q,w,q,'42501') from (values ('A'),('B'),('M'),('F'),('X'),('vide'),('D'),('E')) u(w), (values ('update public.profiles set email=''x'''),('update public.profiles set email=null where user_id=auth.uid()'),
 ('insert into public.profiles(user_id,email) values(gen_random_uuid(),''x'')'),('insert into public.profiles(user_id,email) values(auth.uid(),''x'') on conflict (user_id) do update set email=''x'''),('select public.copy_profile_email()')) t(q);
select essai('droits sur email de '||w,'post',format('V:select string_agg(p,'','') from unnest(array[''select'',''insert'',''update'',''references'']) p where has_column_privilege(%L,''public.profiles'',''email'',p)',w),r) from (values ('anon',null),('authenticated','select')) t(w,r);
-- Changement d'adresse, par le service de comptes, qui n'a aucun droit sur public.
create table public.depart as select * from public.profiles;
set role supabase_auth_admin;
update auth.users set email='m2@example.org', raw_user_meta_data='{"email":"pirate@example.org"}' where id=:'M';
update auth.users set email='x@example.org' where id='dddddddd-0000-4000-8000-000000000004';
update auth.users set raw_user_meta_data='{"email":"pirate@example.org"}' where id=:'B';
reset role;
select essai('e-mail suivi','M','V:select email from public.profiles','m2@example.org'),
 essai('première adresse suivie','X','V:select email from public.profiles','x@example.org'),
 essai('adresse des métadonnées ignorée','B','V:select email from public.profiles','b@example.org'),
 essai('seules ces deux lignes ont changé, et seulement l''e-mail','post','V:select count(*) filter (where p.email is distinct from d.email)||'' ''||count(*) filter (where (p.user_id,p.is_admin) is distinct from (d.user_id,d.is_admin)) from public.profiles p full join public.depart d using (user_id)','2 0');
set role supabase_auth_admin;
update auth.users set email=null where id='dddddddd-0000-4000-8000-000000000004';
update auth.users set email='m@example.org' where id=:'M';
reset role;
select essai('adresse retirée, suivie','X','V:select count(email) from public.profiles','0'),
 essai('adresse rendue, suivie','M','V:select email from public.profiles','m@example.org');
drop table public.depart;
-- BLOCAGE : écrit par le coordinateur seul, daté par la base, levé en Terminé seulement.
select essai('une carte n''est pas bloquée d''office','D','V:select bool_or(blocked)||'' ''||count(blocked_at) from public.tasks','false 0');
select essai('coordinateur crée en cours, sans blocage','post','insert into public.tasks(title,status,position) values(''b libre'',''in_progress'',20)','1');
select essai('pas bloquée','D','V:select blocked from public.tasks where title=''b libre''','false');
select essai('coordinateur, '||q,'post',format('insert into public.tasks(title,status,position,blocked,blocked_at) values(%L,%L,%s,true,''2020-01-01'')','b '||q,q,p),'1'),
 essai('bloquée à la création en '||q,'post',format('V:select blocked||'' ''||coalesce(blocked_at=created_at,false) from public.tasks where title=%L','b '||q),a)
from (values ('backlog',21,'true true'),('ready',22,'true true'),('in_progress',23,'true true'),('done',24,'false false')) t(q,p,a);
alter table public.tasks disable trigger user;
update public.tasks set blocked_at='2020-01-01' where title in ('b backlog','b ready','b in_progress');
alter table public.tasks enable trigger user;
select essai('visiteur '||q,'anon',q,'42501') from (values ('select blocked from public.tasks'),('update public.tasks set blocked=false'),('update public.tasks set blocked_at=null'),
 ('insert into public.tasks(title,position,blocked) values(''x'',1,true)'),('select public.stamp_task_block()')) t(q);
select essai(w||' '||q,w,q,case when q like 'select blocked%' then '0' else '42501' end) from (values ('A'),('B'),('M'),('F'),('X'),('vide')) u(w), (values ('select blocked,blocked_at from public.tasks'),('update public.tasks set blocked=true'),
 ('update public.tasks set blocked=false'),('update public.tasks set blocked_at=now()'),('insert into public.tasks(title,position,blocked) values(''x'',1,true)'),('select public.stamp_task_block()')) t(q);
select essai(w||' '||q,w,q,'42501') from (values ('D'),('E')) u(w), (values ('update public.tasks set blocked=true'),('update public.tasks set blocked=false where title=''b in_progress'''),('update public.tasks set blocked=blocked'),
 ('update public.tasks set blocked_at=now()'),('update public.tasks set blocked_at=null'),('insert into public.tasks(title,position,blocked) values(''x'',1,false)'),('insert into public.tasks(title,position,blocked_at) values(''x'',1,now())'),
 ('select public.stamp_task_block()')) t(q);
select essai('droits sur '||c||' de '||w,'post',format('V:select string_agg(p,'','') from unnest(array[''select'',''insert'',''update'',''references'']) p where has_column_privilege(%L,''public.tasks'',%L,p)',w,c),r) from (values ('anon',null),('authenticated','select')) t(w,r), (values ('blocked'),('blocked_at')) k(c);
select essai('admin, sort une carte bloquée','D','update public.tasks set status=''ready'' where title=''b in_progress''','42501 deplacement_interdit');
-- Un admin déplace une carte bloquée dans et entre Backlog et Prêt : elle reste bloquée, à la même date.
select essai(w||', '||n||' bloquée, '||q,w,'update public.tasks set '||q||' where title='||quote_literal(n),'1'),
 essai('toujours bloquée, '||n||' '||q,'post','V:select blocked||'' ''||extract(year from blocked_at) from public.tasks where title='||quote_literal(n),'true 2020')
from (values ('D'),('E')) u(w), (values ('b backlog'),('b ready')) b(n), (values ('status=''ready'''),('position=position+1'),('status=''backlog'',position=3'),('title=title,model=''sonnet''')) t(q);
select essai(w||', '||q||', Backlog',w,'update public.tasks set '||q||' where title=''b backlog''','42501') from (values ('A'),('F'),('D'),('E'),('anon')) u(w), (values ('blocked=false'),('blocked=true'),('blocked_at=null'),('blocked=false,status=''ready''')) t(q);
select essai('une carte bloquée ne passe pas '||s||' par un admin','D',format('update public.tasks set status=%L where title=''b backlog''',s),'42501 deplacement_interdit') from (values ('in_progress'),('done')) c(s);
select essai('coordinateur, bloquée de Backlog à '||s,'post',format('update public.tasks set status=%L where title=''b backlog''',s),'1'),
 essai('en '||s,'D','V:select blocked||'' ''||coalesce(extract(year from blocked_at)::text,''-'') from public.tasks where title=''b backlog''',a) from (values ('ready','true 2020'),('in_progress','true 2020'),('done','false -'),('backlog','false -')) t(s,a);
select essai('coordinateur, '||q||' dans '||n,'post','update public.tasks set '||q||' where title='||quote_literal(n),'1'),
 essai('après '||q||' dans '||n,'D','V:select blocked||'' ''||coalesce(blocked_at=updated_at,false) from public.tasks where title='||quote_literal(n),a)
from (values ('b backlog'),('b ready')) b(n), (values ('blocked=false','false false'),('blocked=true,blocked_at=''2020-01-01''','true true')) t(q,a);
select essai('coordinateur, bloque en Terminé','post','update public.tasks set blocked=true where title=''b done''','1'),
 essai('pas bloquée en Terminé','D','V:select blocked||'' ''||count(blocked_at) from public.tasks where title=''b done'' group by blocked','false 0');
select essai('admin, modifie une carte bloquée','D','update public.tasks set description=''d'' where title=''b in_progress''','1');
select essai('coordinateur, '||q,'post','update public.tasks set '||q||' where title=''b in_progress''','1'),
 essai('après '||q,w,'V:select blocked||'' ''||coalesce(extract(year from blocked_at)::text,''-'') from public.tasks where title=''b in_progress''',a)
from (values ('D'),('E')) u(w), (values ('blocked=true','true 2020'),('blocked_at=now()','true 2020'),('blocked_at=null','true 2020'),('agent=''w2''','true 2020')) t(q,a);
select essai('coordinateur, blocage vide','post','update public.tasks set blocked=null where title=''b in_progress''','23502');
select essai('coordinateur, débloque','post','update public.tasks set blocked=false,blocked_at=now() where title=''b in_progress''','1');
select essai('débloquée','D','V:select blocked||'' ''||count(blocked_at) from public.tasks where title=''b in_progress'' group by blocked','false 0');
select essai('coordinateur, date imposée','post','update public.tasks set blocked=true,blocked_at=''2020-01-01'' where title=''b in_progress''','1');
select essai('date tenue par la base','D','V:select blocked and blocked_at=updated_at from public.tasks where title=''b in_progress''','true');
select essai('coordinateur, bloquée puis '||q,'post','update public.tasks set '||q||' where title=''b in_progress''','1'),
 essai('ensuite, '||q,'D','V:select blocked||'' ''||count(blocked_at) from public.tasks where title=''b in_progress'' group by blocked',a),
 essai('retour en cours, '||q,'post','update public.tasks set status=''in_progress'' where title=''b in_progress''','1'),
 essai('inchangée au retour, '||q,'D','V:select blocked||'' ''||count(blocked_at) from public.tasks where title=''b in_progress'' group by blocked',a),
 essai('bloquée à nouveau, '||q,'post','update public.tasks set blocked=true where title=''b in_progress''','1')
from (values ('status=''done''','false 0'),('status=''done'',blocked=true','false 0'),('status=''ready''','true 1'),('status=''backlog''','true 1'),('status=''ready'',blocked=true','true 1')) t(q,a);
delete from public.tasks where title like 'b %' and title<>'b in_progress';
-- TEMPS ÉCOULÉ : started_at, écrit par la base seule, lu par les admins seuls.
select essai('coordinateur crée en '||s,'post',format('insert into public.tasks(title,status,position,started_at) values(%L,%L,%s,''2020-01-01'')','s '||s,s,p),'1'),
 essai('départ à la création en '||s,'D',format('V:select coalesce((started_at=created_at)::text,''-'') from public.tasks where title=%L','s '||s),a)
from (values ('backlog',31,'-'),('ready',32,'-'),('in_progress',33,'true'),('done',34,'-')) t(s,p,a);
-- s in_progress : partie en 2020. s ancienne : déjà En cours avant la colonne.
insert into public.tasks(title,status,position) values('s ancienne','in_progress',35);
alter table public.tasks disable trigger user;
update public.tasks set started_at='2020-01-01' where title='s in_progress';
update public.tasks set started_at=null where title='s ancienne';
alter table public.tasks enable trigger user;
create function public.departs() returns text language sql as
 $$ select string_agg(title||' '||coalesce(extract(year from started_at)::text,'-'),', ' order by position) from public.tasks where title like 's %' $$;
\set DEPARTS 's backlog -, s ready -, s in_progress 2020, s done -, s ancienne -'
select essai('visiteur '||q,'anon',q,'42501') from (values ('select started_at from public.tasks'),('update public.tasks set started_at=now()'),('update public.tasks set started_at=null'),
 ('insert into public.tasks(title,position,started_at) values(''x'',1,now())'),('select public.stamp_task_start()')) t(q);
select essai(w||' '||q,w,q,case when q like 'select started_at%' then '0' else '42501' end) from (values ('A'),('B'),('M'),('F'),('X'),('vide')) u(w), (values ('select started_at from public.tasks'),('update public.tasks set started_at=now()'),
 ('update public.tasks set started_at=null'),('insert into public.tasks(title,position,started_at) values(''x'',1,now())'),('select public.stamp_task_start()')) t(q);
select essai(w||' '||q,w,q,'42501') from (values ('D'),('E')) u(w), (values ('update public.tasks set started_at=now()'),('update public.tasks set started_at=null where title=''s in_progress'''),('update public.tasks set started_at=started_at'),
 ('update public.tasks set title=title,started_at=''2019-01-01'' where title=''s backlog'''),('insert into public.tasks(title,position,started_at) values(''x'',1,now())'),('insert into public.tasks(title,position,started_at) values(''x'',1,null)'),
 ('select public.stamp_task_start()')) t(q);
select essai('droits sur started_at de '||w,'post',format('V:select string_agg(p,'','') from unnest(array[''select'',''insert'',''update'',''references'']) p where has_column_privilege(%L,''public.tasks'',''started_at'',p)',w),r) from (values ('anon',null),('authenticated','select')) t(w,r);
select essai('lu par les admins',w,'V:select extract(year from started_at) from public.tasks where title=''s in_progress''','2020') from (values ('D'),('E')) u(w);
-- Même si le droit d'écrire la colonne était accordé, la base garde la main.
grant insert (started_at), update (started_at) on public.tasks to authenticated;
select essai(w||', droit accordé, '||q,w,'update public.tasks set '||q||' where title like ''s %''',r) from (values ('A','0'),('M','0'),('F','0'),('D','5'),('E','5')) u(w,r), (values ('started_at=now()'),('started_at=null'),('started_at=''2019-01-01'',title=title')) t(q);
select essai('admin, droit accordé, création','D','insert into public.tasks(title,position,started_at) values(''s créée'',30,now())','1'),
 essai('carte créée sans départ','D','V:select count(started_at) from public.tasks where title=''s créée''','0');
delete from public.tasks where title='s créée';
revoke insert (started_at), update (started_at) on public.tasks from authenticated;
select essai('aucun départ n''a bougé','post','V:select public.departs()',:'DEPARTS');
-- Ni la base, ni un admin, ni un blocage ne change l'heure d'une carte qui reste En cours.
select essai(w||', '||q,w,'update public.tasks set '||q||' where title in (''s in_progress'',''s ancienne'')','2'),
 essai('départs gardés après '||w||' '||q,'post','V:select public.departs()',:'DEPARTS')
from (values ('D','description=''d'''),('E','model=''sonnet'''),('D','status=status'),('post','blocked=true'),('post','blocked=false'),('post','agent=''w2'''),('post','position=position+0.25'),
 ('post','status=''in_progress'''),('post','started_at=now()'),('post','started_at=null'),('post','status=''in_progress'',started_at=''2019-01-01''')) t(w,q);
select essai(w||' ne passe rien En cours',w,'update public.tasks set status=''in_progress'' where title=''s ready''',r) from (values ('A','0'),('F','0'),('D','42501 deplacement_interdit'),('E','42501 deplacement_interdit'),('anon','42501')) t(w,r);
select essai('admin, '||s||' reste sans départ','D',format('update public.tasks set status=%L where title=''s backlog''',s),'1'),
 essai('pas de départ en '||s,'post','V:select public.departs()',:'DEPARTS') from (values ('ready'),('backlog')) t(s);
-- Dans les deux sens, de chaque colonne : effacée à la sortie, posée à l'entrée, jamais reprise.
select essai('coordinateur, '||n||' sort vers '||s,'post',format('update public.tasks set status=%L,started_at=''2019-01-01'' where title=%L',s,n),'1'),
 essai('sans départ, '||n||' en '||s,'D',format('V:select status||'' ''||count(started_at) from public.tasks where title=%L group by status',n),s||' 0'),
 essai('coordinateur, '||n||' revient de '||s,'post',format('update public.tasks set status=''in_progress'',started_at=''2019-01-01'' where title=%L',n),'1'),
 essai('départ neuf, '||n||' venue de '||s,'D',format('V:select started_at=updated_at from public.tasks where title=%L',n),'true')
from (values ('s in_progress'),('s ancienne'),('s backlog')) c(n), (values ('ready'),('backlog'),('done')) t(s);
select essai('coordinateur, passe et bloque','post','update public.tasks set status=''in_progress'',blocked=true where title=''s ready''','1'),
 essai('bloquée, départ posé','D','V:select blocked and started_at=blocked_at from public.tasks where title=''s ready''','true');
drop function public.departs();
delete from public.tasks where title like 's %';
-- COMMENTAIRES : les admins lisent et écrivent en leur nom, le coordinateur écrit pour un agent.
create table public.depart as select * from public.tasks;
create function public.com(cols text default '', vals text default '', t text default '70000000-0000-4000-8000-000000000007') returns text language sql as
$$ select format('insert into public.task_comments(task_id,body%s) values(%L,''x''%s)', cols, t, vals) $$;
select essai('coordinateur, agent '||coalesce(a,'nul'),'post',com(',author_agent',','||coalesce(quote_literal(a),'null')),r) from (values ('w0','23514'),('w10','23514'),('W1','23514'),('','23514'),('expert','23514'),(' w1','23514'),(E'w1\n','23514'),('Coordinateur','23514'),('coordinateur ','23514'),('coordinator','23514'),('admin','23514'),('coordinateur','1'),
 (null,'42501 auteur_interdit'),('w1','1'),('w2','1'),('w3','1'),('w4','1'),('w5','1'),('w6','1'),('w7','1'),('w8','1'),('w9','1')) t(a,r);
select essai('coordinateur, sans agent','post',com(),'42501 auteur_interdit');
select essai('coordinateur au nom d''un compte, '||c,'post',com(c,v),'42501 auteur_interdit') from (values (',author_id',','||quote_literal(:'D')),(',author_email',',''d@example.org'''),(',author_id,author_email',','||quote_literal(:'D')||',''d@example.org'''),
 (',author_agent,author_id',',''coordinateur'','||quote_literal(:'D')),(',author_agent,author_email',',''coordinateur'',''d@example.org'''),(',author_agent,author_id',',''w1'','||quote_literal(:'D')),(',author_agent,author_email',',''w1'',''d@example.org''')) t(c,v);
select essai('coordinateur, date imposée','post',com(',author_agent,created_at',',''w1'',''2020-01-01'''),'1');
select essai('coordinateur, carte inexistante','post',com(',author_agent',',''w1''',gen_random_uuid()::text),'23503');
select essai('messages des agents','D','V:select count(*)||'' ''||count(author_id)||'' ''||count(author_email)||'' ''||count(distinct author_agent)||'' ''||bool_and(created_at>''2021-01-01'') from public.task_comments','11 0 0 10 true');
-- Le rôle par défaut de la session, celui de l'éditeur SQL, est aussi le coordinateur.
delete from public.task_comments where author_agent in ('w7','w8');
insert into public.task_comments(task_id,body,author_agent) values(:'T','x','w7'),(:'T','x','w8');
select essai('coordinateur, contrainte '||q,'post','update public.task_comments set '||q,'23514') from (values ('author_agent=null'),('author_email=''x'''),('author_id='||quote_literal(:'D'))) t(q);
-- Refus : visiteur, résident, expert non admin, admin déchu, compte sans adresse, jeton sans identité.
select essai(w||' '||q,w,q,case when w<>'anon' and q like 'select 1 from%' then '0' else '42501' end) from (values ('anon'),('A'),('B'),('M'),('F'),('X'),('vide')) u(w), (values
 ('select 1 from public.task_comments'),('select 1 from public.task_comments c join public.tasks t on t.id=c.task_id'),(com()),(com(t=>gen_random_uuid()::text)),(com()||' returning id'),(com(',author_id',',auth.uid()')),(com(',author_id',','||quote_literal(:'D'))),
 (com(',author_email',',''d@example.org''')),(com(',author_agent',',''w1''')),(com(',author_agent',',''coordinateur''')),(com(',created_at',',now()')),(com(',id',',gen_random_uuid()')),
 ('insert into public.task_comments(task_id,body) values(null,null)'),('insert into public.task_comments(task_id,body) select '||quote_literal(:'T')||',''x'' from generate_series(1,300)'),('insert into public.task_comments default values'),
 ('update public.task_comments set body=''y'''),('update public.task_comments set author_id=auth.uid()'),('delete from public.task_comments'),('truncate public.task_comments'),
 ('select public.stamp_task_comment()'),('select public.check_task_comment()'),('alter table public.task_comments disable row level security')) t(q);
select essai('métadonnées sans effet',w,'V:select set_config(''request.jwt.claims'',''{"is_admin":true,"email":"d@example.org","app_metadata":{"is_admin":true}}'',true) is not null and not exists(select 1 from public.task_comments)','true') from (values ('A'),('M'),('F')) u(w);
select essai('rien n''a été écrit','post','V:select count(*)||'' ''||count(author_agent) from public.task_comments','11 11');
-- ADMIN : lit tout, écrit en son nom, ne corrige et ne retire rien.
select essai(w||' écrit',w,'V:'||com()||' returning author_email||'' ''||(author_id=auth.uid())||'' ''||(author_agent is null)||'' ''||(created_at=now())',r||' true true true') from (values ('D','d@example.org'),('E','e@example.org')) t(w,r);
select essai(w||' lit tout',w,'V:select count(*)||'' ''||string_agg(author_email,'','' order by author_email) from public.task_comments','13 d@example.org,e@example.org') from (values ('D'),('E')) u(w);
select essai(w||' '||q,w,q,a) from (values ('D'),('E')) u(w), (values
 (com(',author_id',',auth.uid()'),'42501'),(com(',author_id',','||quote_literal(:'D')),'42501'),(com(',author_id',','||quote_literal(:'E')),'42501'),(com(',author_id',',null'),'42501'),
 (com(',author_email',',''e@example.org'''),'42501'),(com(',author_email',',null'),'42501'),(com(',author_agent',',''w1'''),'42501'),(com(',author_agent',',''coordinateur'''),'42501'),(com(',author_agent',',null'),'42501'),
 (com(',created_at',',''2020-01-01'''),'42501'),(com(',id',',gen_random_uuid()'),'42501'),('insert into public.task_comments select * from public.task_comments','42501'),
 ('update public.task_comments set body=''y'' where author_id=auth.uid()','42501'),('update public.task_comments set body=body','42501'),('update public.task_comments set task_id=task_id','42501'),
 ('update public.task_comments set author_id=auth.uid()','42501'),('update public.task_comments set author_email=''x''','42501'),('update public.task_comments set author_agent=''w1''','42501'),('update public.task_comments set created_at=now()','42501'),
 ('delete from public.task_comments where author_id=auth.uid()','42501'),('delete from public.task_comments','42501'),('truncate public.task_comments','42501'),
 ('insert into public.task_comments(task_id,body) select task_id,body from public.task_comments on conflict (id) do update set body=''y''','42501'),
 ('select public.stamp_task_comment()','42501'),('select public.check_task_comment()','42501'),('alter table public.task_comments disable row level security','42501'),
 (com(t=>gen_random_uuid()::text),'23503'),('insert into public.task_comments(body) values(''x'')','23502'),('insert into public.task_comments(task_id) values('||quote_literal(:'T')||')','23502')) t(q,a);
select essai('texte '||n,'D',format('insert into public.task_comments(task_id,body) values(%L,%s)',:'T',b),a) from (values ('nul','null','23502'),('vide','''''','23514'),('blanc',''' ''||chr(9)||chr(10)','23514'),('trop long','repeat(''é'',4001)','23514'),
 ('court','''a''','1'),('plus long','repeat(''é'',4000)','1')) t(n,b,a);
select essai('droits de '||w||' sur '||c,'post',format('V:select string_agg(p,'','') from unnest(array[''select'',''insert'',''update'',''references'']) p where has_column_privilege(%L,''public.task_comments'',%L,p)',w,c),
 case when w='anon' then null when c in ('task_id','body') then 'select,insert' else 'select' end) from (values ('anon'),('authenticated')) u(w), (values ('id'),('task_id'),('author_id'),('author_email'),('author_agent'),('body'),('created_at')) k(c);
select essai('droits de '||w||' sur la table','post',format('V:select string_agg(p,'','') from unnest(array[''insert'',''update'',''delete'',''truncate'',''references'',''trigger'']) p where has_table_privilege(%L,''public.task_comments'',p)',w),null) from (values ('anon'),('authenticated')) u(w);
select essai('RLS et politiques','post','V:select relrowsecurity||'' ''||(select string_agg(cmd||roles::text,'','' order by cmd) from pg_policies where tablename=''task_comments'') from pg_class where oid=''public.task_comments''::regclass','true INSERT{authenticated},SELECT{authenticated}');
-- Par une fonction qui passe outre les droits et la RLS, et avec le rôle postgres mais un jeton : toujours en son nom, jamais pour un agent.
create function public.passe_outre(q text) returns void language plpgsql security definer as 'begin execute q; end';
select essai(w||' par RPC, '||q,w,format(case when w='postD' then '%s' else 'select public.passe_outre(%L)' end, q),case when a='' then case when w in ('anon','vide') then '23514' else '1' end else a end)
from (values ('anon'),('A'),('vide'),('D'),('postD')) u(w), (values (com(',author_agent',',''w1'''),'42501 auteur_interdit'),(com(',author_agent',',''coordinateur'''),'42501 auteur_interdit'),(com(',author_id',','||quote_literal(:'E')),'42501 auteur_interdit'),(com(',author_email',',''e@example.org'''),'42501 auteur_interdit'),
 (com(',created_at',',''2020-01-01'''),'')) t(q,a);
drop function public.passe_outre(text);
select essai('en son nom, à l''heure','post','V:select string_agg(distinct author_email,'','')||'' ''||(min(created_at)>''2021-01-01'') from public.task_comments','a@example.org,d@example.org,e@example.org true');
delete from public.task_comments where author_email='a@example.org';
-- L'e-mail est celui du moment.
update auth.users set email='e2@example.org' where id=:'E';
select essai('E écrit avec sa nouvelle adresse','E',com(),'1');
update auth.users set email=null where id=:'E';
select essai('E écrit sans adresse','E',com(),'1');
update auth.users set email='e@example.org' where id=:'E';
select essai('adresses gardées','D',format('V:select string_agg(author_email,''|'' order by created_at) from public.task_comments where author_id=%L',:'E'),'e@example.org|e2@example.org|');
-- 200 messages par carte.
\set U '70000000-0000-4000-8000-000000000008'
insert into public.tasks(id,title,position) values(:'U','limite',30);
select essai('coordinateur, un message','post',com(',author_agent',',''w1''',:'U'),'1');
select essai('admin, 200 de plus d''un coup','D',format('insert into public.task_comments(task_id,body) select %L,''x'' from generate_series(1,200)',:'U'),'P0001 limite_commentaires');
select essai('admin, jusqu''à 200','D',format('insert into public.task_comments(task_id,body) select %L,''x'' from generate_series(1,199)',:'U'),'199');
select essai('admin, 201e','D',com(t=>:'U'),'P0001 limite_commentaires');
select essai('coordinateur, 201e','post',com(',author_agent',',''w1''',:'U'),'P0001 limite_commentaires');
select essai(w||' n''apprend rien de la limite',w,com(t=>:'U'),'42501') from (values ('anon'),('A'),('M'),('F'),('X'),('vide')) u(w);
select essai('une autre carte accepte encore','D',com(),'1');
select essai('commenter ne touche pas aux cartes','post','V:select count(*) from (select * from public.tasks where title<>''limite'' except all select * from public.depart) d','0');
select essai('admin supprime la carte','D',format('delete from public.tasks where id=%L',:'U'),'1');
select essai('ses messages partent avec elle','post',format('V:select count(*) filter (where task_id=%L)||'' ''||(count(*)>10) from public.task_comments',:'U'),'0 true');
delete from public.tasks where title='b in_progress';
drop table public.depart;
-- Dates tenues par la base.
alter table public.tasks disable trigger user;
update public.tasks set updated_at='2020-01-01', created_at='2020-01-01', completed_at='2020-01-01' where id=:'T';
alter table public.tasks enable trigger user;
select essai('updated_at avance, completed_at reste','D',format('update public.tasks set description=''d'' where id=%L',:'T'),'1');
select essai('updated_at avance, completed_at reste','D',format('V:select updated_at>''2021-01-01'' and created_at=''2020-01-01'' and completed_at=''2020-01-01'' from public.tasks where id=%L',:'T'),'true');
-- Admin déchu, puis supprimé, pendant qu'une carte lui est affectée.
update public.tasks set assignee_id=:'E' where id=:'T';
update public.profiles set is_admin=false where user_id=:'E';
select essai('E déchu ne voit plus rien','E','select 1 from public.tasks','0');
select essai('E déchu ne crée plus','E','insert into public.tasks(title,position) values(''x'',1)','42501');
select essai('E déchu, plus dans la liste','D','V:select string_agg(email,'','') from public.list_admins()','d@example.org');
select essai('E déchu, commentaires : '||q,'E',q,a) from (values ('select 1 from public.task_comments','0'),(com(),'42501'),('update public.task_comments set body=''y''','42501'),('delete from public.task_comments','42501')) t(q,a);
select essai('ses messages restent, à son adresse','D',format('V:select count(*)||'' ''||max(author_email) from public.task_comments where author_id=%L',:'E'),'3 e@example.org');
create table public.depart as select count(*) n from public.task_comments;
select essai('sa carte reste modifiable','D',format('update public.tasks set title=''c'',assignee_id=%L where id=%L',:'E',:'T'),'1');
select essai('mais une autre ne lui est plus affectée','D',format('update public.tasks set assignee_id=%L where title=''neuve 2''',:'E'),'23514 assigne_non_admin');
select essai('suppression du compte E','post',format('delete from auth.users where id=%L',:'E'),'1');
select essai('suppression du compte F','post',format('delete from auth.users where id=%L',:'F'),'1');
select essai('messages gardés, adresse lisible, sans compte','D','V:select count(*)-(select n from public.depart)||'' ''||count(author_email) filter (where author_id is null and author_agent is null) from public.task_comments','0 3');
drop table public.depart;
select essai('cartes gardées, sans personne ni auteur','D','V:select count(*)||'' ''||count(assignee_id)||'' ''||count(created_by) from public.tasks','3 0 1');
-- 500 cartes.
select essai('admin jusqu''à 500','D','insert into public.tasks(title,position) select ''n'',i from generate_series(1,497) i','497');
select essai('admin 501e','D','insert into public.tasks(title,position) values(''n'',1)','P0001 limite_taches');
select essai('coordinateur 501e','post','insert into public.tasks(title,position) values(''n'',1)','P0001 limite_taches');
select essai('à 500, modifier marche','D','update public.tasks set title=''m'' where title=''n''','497');
select essai('à 500, un non-admin n''apprend rien','M','insert into public.tasks(title,position) values(''n'',1)','42501');
select essai('admin supprime','D','delete from public.tasks where title=''m''','497');
select essai('admin, 498 d''un coup','D','insert into public.tasks(title,position) select ''n'',i from generate_series(1,498) i','P0001 limite_taches');
select essai('compte supprimé, jeton encore valide','E','V:select public.is_admin() or exists(select 1 from public.tasks) or exists(select 1 from public.task_comments)','false');
-- EFFACEMENT AUTOMATIQUE à trois mois : par le planificateur seul, les demandes seules.
-- Refus : visiteur, résident, autre résident, expert, admin, admin déchu, compte sans adresse, jeton sans identité.
select essai('effacement, '||w||' '||q,w,q,'42501') from (values ('anon'),('A'),('B'),('M'),('D'),('F'),('X'),('vide')) u(w), (values
 ('select public.erase_expired_requests()'),('select 1 from public.erasures'),('insert into public.erasures(requests_erased) values(0)'),('update public.erasures set requests_erased=0'),('delete from public.erasures'),('truncate public.erasures'),
 ('select cron.schedule(''x'',''* * * * *'',''select 1'')'),('select 1 from cron.job'),('update cron.job set active=false'),('delete from cron.job'),('alter table public.erasures disable row level security'),
 ('create or replace function public.erase_expired_requests() returns integer language sql as ''select 0''')) t(q);
select essai('effacement, aucun autre rôle','post','V:select string_agg(rolname,'','') from pg_roles where not rolsuper and has_function_privilege(rolname,''public.erase_expired_requests()'',''execute'')',null);
select essai('journal, aucun autre rôle','post','V:select string_agg(rolname||p,'','') from pg_roles, unnest(array[''select'',''insert'',''update'',''delete'',''truncate'',''references'',''trigger'']) p where not rolsuper and rolname not like ''pg\_%'' and has_table_privilege(rolname,''public.erasures'',p)',null);
select essai('journal, RLS sans politique','post','V:select relrowsecurity||'' ''||(select count(*) from pg_policies where tablename=''erasures'') from pg_class where oid=''public.erasures''::regclass','true 0');
select essai('journal, ni compte ni demande','post','V:select string_agg(attname||'' ''||atttypid::regtype,'', '' order by attnum) from pg_attribute where attrelid=''public.erasures''::regclass and attnum>0 and not attisdropped','id bigint, ran_at timestamp with time zone, requests_erased integer');
select essai('fonction : droits du propriétaire, chemin vide','post','V:select prosecdef||'' ''||array_to_string(proconfig,'','')||'' ''||pronargs from pg_proc where oid=''public.erase_expired_requests()''::regprocedure','true search_path="" 0');
select essai('une seule tâche planifiée, schéma joué deux fois','post','V:select string_agg(jobname||''|''||schedule||''|''||command||''|''||active,'','') from cron.job','erase-expired-requests|10 23 * * *|select public.erase_expired_requests()|true');
-- Dates fixes : la même fonction, l'heure seule remplacée. Attendu : effacée ou non, dans deux fuseaux de session.
create table public.demandes_avant as select * from public.requests;
delete from public.requests;
alter table public.requests disable trigger user;
create function public.passage(maintenant text) returns integer language plpgsql as $$ declare n int; begin
  execute replace(replace(pg_get_functiondef('public.erase_expired_requests()'::regprocedure),'now()',quote_literal(maintenant)||'::timestamptz'),'erase_expired_requests','erase_essai');
  execute 'select public.erase_essai()' into n; drop function public.erase_essai(); return n; end $$;
create function public.vieille(cree text, n int default 1) returns void language sql as $$
  insert into public.requests(id,user_id,email,created_at,property_type,construction_period,purchase_stage,concerns,photos,consent,status,verdict,observed,unknown,published_at)
  select gen_random_uuid(),'cccccccc-0000-4000-8000-000000000003','m@example.org',cree::timestamptz,'maison','x','x','{f}','{x}',true,'envoyée','rien d''urgent','o','u',cree::timestamptz+interval '1 day' from generate_series(1,n) $$;
create function public.cas(fuseau text, cree text, maintenant text) returns text language plpgsql as $$ declare n int; begin
  perform set_config('TimeZone',fuseau,true); delete from public.requests; perform public.vieille(cree); n := public.passage(maintenant);
  return n||' '||(select count(*) from public.requests); end $$;
select essai('date '||z||' '||cree||' au '||maintenant,'post',format('V:select public.cas(%L,%L,%L)',z,cree,maintenant),case when efface then '1 0' else '0 1' end)
from (values ('UTC'),('Pacific/Kiritimati'),('Pacific/Midway'),('Europe/Paris')) f(z), (values
 ('2026-11-10 12:00+01','2027-02-09 23:59:59+01',false),('2026-11-10 12:00+01','2027-02-10 00:10+01',true),('2026-11-10 23:59:59+01','2027-02-10 00:10+01',true),
 ('2026-11-11 00:00+01','2027-02-10 23:59:59+01',false),('2026-11-11 00:00+01','2027-02-11 00:00+01',true),('2026-11-10 00:00+01','2028-01-01 00:00+01',true),
 ('2026-11-30 12:00+01','2027-02-27 23:59+01',false),('2026-11-30 12:00+01','2027-02-28 00:10+01',true),('2026-12-01 00:00+01','2027-02-28 23:59+01',false),
 ('2027-11-30 12:00+01','2028-02-28 23:59+01',false),('2027-11-30 12:00+01','2028-02-29 00:10+01',true),
 ('2026-08-01 00:30+02','2026-10-31 23:59+01',false),('2026-08-01 00:30+02','2026-11-01 00:10+01',true),('2026-07-31 22:30Z','2026-10-31 22:30Z',false),('2026-08-01 22:30Z','2026-11-01 22:59Z',false),
 ('2027-01-15 12:00+01','2027-04-14 23:59+02',false),('2027-01-15 12:00+01','2027-04-15 01:10+02',true),
 ('2027-02-10 12:00+01','2027-02-10 12:00+01',false),('2028-01-01 00:00+01','2027-02-10 12:00+01',false),('infinity','2027-02-10 12:00+01',false)) d(cree,maintenant,efface);
drop function public.cas(text,text,text), public.passage(text);
delete from public.requests;
delete from public.erasures;
-- La vraie fonction : base vide, puis lignes d'âges divers. Rien d'autre que les demandes échues ne bouge.
select essai('base vide','post','V:select public.erase_expired_requests()','0');
select essai('base vide, passage noté','post','V:select count(*)||'' ''||sum(requests_erased)||'' ''||bool_and(ran_at=now() or ran_at>now()-interval ''1 hour'') from public.erasures','1 0 true');
create function public.photo_ancienne() returns text language sql as $$ select 'cccccccc-0000-4000-8000-000000000003/c0000000-0000-4000-8000-000000000001/ancienne.jpg'::text $$;
insert into storage.objects values('photos',public.photo_ancienne(),now()-interval '4 months');
select vieille((now()-interval '4 months')::text,2), vieille((now()-interval '2 months')::text,3), vieille(now()::text,4);
update public.requests set photos=array[public.photo_ancienne()] where created_at<now()-interval '3 months 5 days';
-- Un brouillon, et une demande sans avis : effacés comme l'avis publié.
select vieille((now()-interval '4 months')::text,2);
update public.requests set published_at=null where id=(select id from public.requests where created_at<now()-interval '3 months 5 days' and photos='{x}' limit 1);
update public.requests set status='nouvelle',verdict=null,observed=null,unknown=null,published_at=null where id=(select id from public.requests where created_at<now()-interval '3 months 5 days' and photos='{x}' and published_at is not null limit 1);
insert into public.events(name,created_at) values('envoi',now()-interval '1 year');
alter table public.analyses disable trigger user;
insert into public.analyses(user_id,label,lat,lon,points,created_at) values('cccccccc-0000-4000-8000-000000000003','ancienne',0,0,1,now()-interval '1 year');
alter table public.analyses enable trigger user;
create function public.autour() returns text language sql as $$ select md5(concat_ws('|',(select string_agg(x::text,',' order by x::text) from public.events x),(select string_agg(x::text,',' order by x::text) from public.analyses x),(select string_agg(x::text,',' order by x::text) from public.tasks x),
  (select string_agg(x::text,',' order by x::text) from public.task_comments x),(select string_agg(x::text,',' order by x::text) from public.profiles x),(select string_agg(x::text,',' order by x::text) from public.members x),(select string_agg(x::text,',' order by x::text) from auth.users x),
  (select string_agg(x::text,',' order by x::text) from storage.objects x),(select string_agg(x::text,',' order by x::text) from public.requests x where created_at>now()-interval '3 months'))) $$;
create table public.autour_avant as select public.autour() as m;
select essai('photo d''une demande en cours, non listée','M','V:select count(*) from public.orphan_photos() p where p=public.photo_ancienne()','0');
-- Une erreur, au journal ou à la dernière ligne : rien n'est effacé ni noté.
alter table public.erasures add constraint panne check (requests_erased=0) not valid;
select essai('panne du journal','post','select public.erase_expired_requests()','23514');
alter table public.erasures drop constraint panne;
create function public.panne() returns trigger language plpgsql as $$ begin if (select count(*) from public.requests where created_at<now()-interval '3 months 5 days')=1 then raise 'panne'; end if; return old; end $$;
create trigger panne before delete on public.requests for each row execute function public.panne();
alter table public.requests enable always trigger panne;
select essai('panne en route','post','select public.erase_expired_requests()','P0001');
drop trigger panne on public.requests; drop function public.panne();
select essai('rien à moitié','post','V:select (select count(*) from public.requests)||'' ''||(select count(*) from public.erasures)','11 1');
select essai('passage','post','V:select public.erase_expired_requests()','4');
select essai('les demandes échues seules','post','V:select count(*)||'' ''||count(*) filter (where created_at<now()-interval ''3 months'') from public.requests','7 0');
select essai('second passage, sans effet','post','V:select public.erase_expired_requests()','0');
select essai('journal','post','V:select string_agg(requests_erased::text,'','' order by id) from public.erasures','0,4,0');
select essai('rien d''autre n''a bougé','post','V:select public.autour()=(select m from public.autour_avant)','true');
select essai('la photo passe dans les photos sans demande','M','V:select count(*) from public.orphan_photos() p where p=public.photo_ancienne()','1');
-- 500 par passage, les plus anciennes d'abord, le reste au suivant.
select vieille((now()-interval '4 months')::text,502), vieille((now()-interval '5 months')::text,1);
select essai('au plus 500','post','V:select public.erase_expired_requests()','500');
select essai('les plus anciennes d''abord','post','V:select count(*)||'' ''||count(*) filter (where created_at<now()-interval ''4 months 10 days'') from public.requests where created_at<now()-interval ''3 months 5 days''','3 0');
select essai('le reste ensuite','post','V:select public.erase_expired_requests()','3');
select essai('puis plus rien','post','V:select public.erase_expired_requests()||'' ''||count(*) from public.requests','0 7');
delete from public.requests;
insert into public.requests select * from public.demandes_avant;
alter table public.requests enable trigger user;
delete from storage.objects where name=public.photo_ancienne();
alter table public.analyses disable trigger user; delete from public.analyses; alter table public.analyses enable trigger user;
delete from public.events where created_at<now()-interval '11 months';
drop table public.demandes_avant, public.autour_avant;
drop function public.vieille(text,int), public.photo_ancienne(), public.autour();
-- ANALYSES : chacun les siennes, expert et admin compris. E : compte supprimé, jeton encore valide.
create function public.ana(adresse text, cols text default '', vals text default '') returns text language sql as
$$ select format('insert into public.analyses(label,lat,lon,city_code,points%s) values (%L,47.9,2.1,''45173'',3%s)', cols, adresse, vals) $$;
select essai(w||' enregistre',w,ana('1 Rue Fictive')||',(''2 Rue Fictive'',-90,180,null,0)','2') from (values ('A'),('B'),('M'),('D')) u(w);
select essai('compte et heure fixés par la base',w,'V:select count(*)||'' ''||bool_and(user_id=auth.uid())||'' ''||bool_and(created_at=now() or created_at<now() and created_at>now()-interval ''1 hour'')||'' ''||count(city_code) from public.analyses','2 true true 1') from (values ('A'),('B'),('M'),('D')) u(w);
select essai('rendu à l''enregistrement','A','V:'||ana('3 Rue Fictive')||' returning (user_id=auth.uid())||'' ''||(created_at=now())||'' ''||points','true true 3');
-- Refus : visiteur, compte sans e-mail, à l'e-mail vide ou supprimé, jeton sans identité.
update auth.users set email='' where id='99999999-0000-4000-8000-000000000009';
select essai(w||' '||left(q,60),w,q,case when w='anon' then '42501' else a end) from (values ('anon'),('X'),('E'),('vide')) u(w), (values
 (ana('9 Rue Fictive'),'42501 compte_requis'),(ana('1 Rue Fictive'),'42501 compte_requis'),(ana('9 Rue Fictive')||' returning id','42501 compte_requis'),(ana('9 Rue Fictive',',user_id',','||quote_literal(:'A')),'42501'),
 ('select 1 from public.analyses','0'),('select count(*) from public.analyses having count(*)>0','0'),('delete from public.analyses','0'),('update public.analyses set points=0','42501'),('truncate public.analyses','42501'),
 ('select public.stamp_analysis()','42501'),('select public.check_analysis()','42501'),('alter table public.analyses disable row level security','42501')) t(q,a);
create function public.essai_vide() returns text language plpgsql as $$ begin
  perform set_config('request.jwt.claim.sub','99999999-0000-4000-8000-000000000009',true); set local role authenticated;
  begin execute ana('9 Rue Fictive'); return '1'; exception when others then return sqlstate||' '||sqlerrm; end; end $$;
select essai('e-mail vide','post','V:select public.essai_vide()','42501 compte_requis');
drop function public.essai_vide();
select essai('métadonnées sans effet',w,'V:select set_config(''request.jwt.claims'',''{"email":"a@example.org","is_admin":true,"app_metadata":{"is_admin":true}}'',true) is not null and not exists(select 1 from public.analyses where user_id is distinct from auth.uid())','true') from (values ('X'),('vide'),('B'),('M'),('D')) u(w);
-- Autre résident, expert, admin : rien des autres, rien à modifier, rien à imposer.
select essai(w||' '||left(q,70),w,q,a) from (values ('B'),('M'),('D')) u(w), (values
 ('select 1 from public.analyses','2'),(format('select 1 from public.analyses where user_id=%L',:'A'),'0'),('select 1 from public.analyses where label=''3 Rue Fictive''','0'),
 ('select 1 from public.analyses a join public.profiles p on p.user_id<>a.user_id','0'),
 (format('delete from public.analyses where user_id=%L',:'A'),'0'),('delete from public.analyses where label=''3 Rue Fictive''','0'),
 ('insert into public.analyses(id,label,lat,lon,points) select id,label,lat,lon,points from public.analyses','42501')) t(q,a);
select essai(w||' '||left(q,70),w,q,'42501') from (values ('A'),('B'),('M'),('D')) u(w), (values
 ('update public.analyses set points=0'),('update public.analyses set label=label'),('update public.analyses set user_id=auth.uid()'),('update public.analyses set created_at=now()'),('update public.analyses set lat=0,lon=0'),('update public.analyses set city_code=null'),
 ('insert into public.analyses(label,lat,lon,points) values(''x'',0,0,1) on conflict (id) do update set points=0'),('truncate public.analyses'),
 (ana('x',',id',',gen_random_uuid()')),(ana('x',',created_at',',''2020-01-01''')),(ana('x',',user_id',',auth.uid()')),(ana('x',',user_id',','||quote_literal(:'B'))),(ana('x',',user_id',',null')),
 ('select public.stamp_analysis()'),('select public.check_analysis()'),('alter table public.analyses disable row level security'),('drop index public.analyses_one_per_day')) t(q);
select essai('droits de '||w||' sur '||c,'post',format('V:select string_agg(p,'','') from unnest(array[''select'',''insert'',''update'',''references'']) p where has_column_privilege(%L,''public.analyses'',%L,p)',w,c),
 case when w='anon' then null when c in ('label','lat','lon','city_code','points') then 'select,insert' else 'select' end) from (values ('anon'),('authenticated')) u(w), (values ('id'),('user_id'),('label'),('lat'),('lon'),('city_code'),('points'),('created_at')) k(c);
select essai('droits de '||w||' sur la table','post',format('V:select string_agg(p,'','') from unnest(array[''insert'',''update'',''delete'',''truncate'',''references'',''trigger'']) p where has_table_privilege(%L,''public.analyses'',p)',w),r) from (values ('anon',null),('authenticated','delete')) u(w,r);
select essai('RLS et politiques','post','V:select relrowsecurity||'' ''||(select string_agg(cmd||roles::text,'','' order by cmd) from pg_policies where tablename=''analyses'') from pg_class where oid=''public.analyses''::regclass','true DELETE{authenticated},INSERT{authenticated},SELECT{authenticated}');
-- Par une fonction qui passe outre les droits et la RLS : toujours en son nom, à l'heure, et jamais sans compte.
create function public.passe_outre(q text) returns void language plpgsql security definer as 'begin execute q; end';
select essai(w||' par RPC',w,format('select public.passe_outre(%L)',ana('7 Rue Fictive',',user_id,created_at',','||quote_literal(:'B')||',''2020-01-01''')),a) from (values ('A','1'),('anon','42501 compte_requis'),('X','42501 compte_requis'),('E','42501 compte_requis'),('vide','42501 compte_requis')) t(w,a);
drop function public.passe_outre(text);
select essai('en son nom, à l''heure','A','V:select created_at>''2021-01-01'' from public.analyses where label=''7 Rue Fictive''','true');
select essai('rien chez B','B','select 1 from public.analyses','2');
select essai(w||' supprime tout : les siennes seulement',w,'delete from public.analyses','2'),
 essai(w||' remet les siennes',w,ana('1 Rue Fictive')||',(''2 Rue Fictive'',-90,180,null,0)','2') from (values ('B'),('M'),('D')) u(w);
select essai('les autres sont intactes','post','V:select count(*) from public.analyses','10');
-- Sans le déclencheur, la politique refuse encore une ligne sans compte.
alter table public.analyses disable trigger stamp_analysis;
select essai('insertion sans compte','A',ana('x'),'42501');
alter table public.analyses enable trigger stamp_analysis;
-- Longueurs et valeurs.
select essai('valeur '||n,'A',format('insert into public.analyses(label,lat,lon,city_code,points) values(%s)',v),a) from (values
 ('adresse nulle','null,0,0,null,1','23502'),('adresse vide',''''',0,0,null,1','23514'),('adresse blanche',''' ''||chr(9)||chr(10),0,0,null,1','23514'),('adresse longue','repeat(''é'',201),0,0,null,1','23514'),
 ('lat nulle','''x'',null,0,null,1','23502'),('lat haute','''x'',90.1,0,null,1','23514'),('lat basse','''x'',-90.1,0,null,1','23514'),('lat NaN','''x'',''NaN'',0,null,1','23514'),
 ('lon nulle','''x'',0,null,null,1','23502'),('lon haute','''x'',0,180.1,null,1','23514'),('lon basse','''x'',0,-180.1,null,1','23514'),('lon NaN','''x'',0,''NaN'',null,1','23514'),('lon infinie','''x'',0,''-infinity'',null,1','23514'),
 ('commune courte','''x'',0,0,''4517'',1','23514'),('commune longue','''x'',0,0,''451731'',1','23514'),('commune lettre','''x'',0,0,''2C004'',1','23514'),('commune suite','''x'',0,0,E''45173\n'',1','23514'),('commune vide','''x'',0,0,'''',1','23514'),
 ('points nuls','''x'',0,0,null,null','23502'),('points 12','''x'',0,0,null,12','23514'),('points -1','''x'',0,0,null,-1','23514'),
 ('Corse','''c'',0,0,''2A004'',11','1'),('adresse de 200','repeat(''é'',200),0,0,null,0','1')) t(n,v,a);
-- Une ligne par adresse, par jour à Paris et par compte.
select essai('même adresse, même jour','A',ana('1 Rue Fictive'),'23505');
select essai('même adresse, autre casse','A',ana('1 RUE FICTIVE'),'23505');
select essai('lot avec un doublon','A',ana('5 Rue Fictive')||',(''5 rue fictive'',0,0,null,1)','23505');
select essai('autre compte, même adresse','B',ana('3 Rue Fictive'),'1');
select essai('une seule ligne','A','select 1 from public.analyses where lower(label)=''1 rue fictive''','1');
alter table public.analyses disable trigger user;
update public.analyses set created_at=now()-interval '2 days' where user_id=:'A' and label='1 Rue Fictive';
alter table public.analyses enable trigger user;
select essai('même adresse, autre jour','A',ana('1 Rue Fictive'),'1');
select essai('deux lignes','A','select 1 from public.analyses where label=''1 Rue Fictive''','2');
alter table public.analyses disable trigger user;
select essai('jour de Paris, '||h,'post',format('insert into public.analyses(user_id,label,lat,lon,points,created_at) values(%L,''minuit'',0,0,1,%L)',:'B',h),a) from (values
 ('2026-01-01 22:59Z','1'),('2026-01-01 23:01Z','1'),('2026-01-02 22:59Z','23505'),('2026-07-01 22:01Z','1'),('2026-07-02 21:59Z','23505')) t(h,a);
alter table public.analyses enable trigger user;
delete from public.analyses where label='minuit';
-- Suppression : les siennes, une par une.
select essai('A supprime une analyse','A','delete from public.analyses where label=''3 Rue Fictive''','1');
select essai('celle de B reste','B','select 1 from public.analyses where label=''3 Rue Fictive''','1');
select essai('A la réenregistre','A',ana('3 Rue Fictive'),'1');
-- 50 par compte.
select essai('D, au-delà de 50 d''un coup','D','insert into public.analyses(label,lat,lon,points) select ''n''||i,0,0,1 from generate_series(1,49) i','P0001 limite_analyses');
select essai('D, jusqu''à 50','D','insert into public.analyses(label,lat,lon,points) select ''n''||i,0,0,1 from generate_series(1,48) i','48');
select essai('D, 51e','D',ana('51 Rue Fictive'),'P0001 limite_analyses');
select essai('D, déjà enregistrée, compte plein','D',ana('1 Rue Fictive'),'23505');
select essai('les autres ne sont pas concernés',w,ana('51 Rue Fictive'),'1') from (values ('A'),('M')) u(w);
select essai('D en supprime une','D','delete from public.analyses where label=''n1''','1');
select essai('D, de nouveau 50','D',ana('51 Rue Fictive'),'1');
-- Compte supprimé : ses analyses partent, pas celles des autres.
create table public.depart as select * from public.analyses where user_id<>:'B';
select essai('suppression du compte B','post',format('delete from auth.users where id=%L',:'B'),'1');
select essai('ses analyses partent','post',format('V:select count(*) filter (where user_id=%L)||'' ''||(count(*)=(select count(*) from public.depart)) from public.analyses',:'B'),'0 true');
select essai('B, jeton encore valide','B',q,a) from (values ('select 1 from public.analyses','0'),(ana('x'),'42501 compte_requis')) t(q,a);
drop table public.depart;
drop function public.ana(text,text,text);
-- SUPPRESSION DE SON COMPTE. P et Q : deux résidents. Le jeton porte le numéro de sa session et la façon dont elle a été ouverte.
insert into auth.users(id,email) values ('5a000000-0000-4000-8000-000000000001','p@example.org'),('5b000000-0000-4000-8000-000000000002','q@example.org'),('5c000000-0000-4000-8000-000000000003','ancien-admin@example.org');
create table public.suppr as select * from (values
 ('P','5a000000-0000-4000-8000-000000000001'::uuid),('Q','5b000000-0000-4000-8000-000000000002'),('F2','5c000000-0000-4000-8000-000000000003'),
 ('M','cccccccc-0000-4000-8000-000000000003'),('D','d0000000-0000-4000-8000-00000000000d')) t(qui,id);
insert into auth.sessions select gen_random_uuid(), s.id, now()-interval '11 minutes' from public.suppr s;
insert into auth.sessions select gen_random_uuid(), s.id, now()-interval '9 minutes' from public.suppr s;
-- recent : session de 9 minutes. vieux : de 11 minutes.
create function public.jeton(qui text, recent bool, methode text default 'password', de text default null) returns jsonb language sql security definer set search_path = '' as
$$ select jsonb_build_object('session_id', (select s.id from auth.sessions s join public.suppr p on p.id=s.user_id where p.qui=coalesce(de,jeton.qui) and (s.created_at>now()-interval '10 minutes')=recent limit 1),
   'amr', jsonb_build_array(jsonb_build_object('method',methode,'timestamp',extract(epoch from now())::bigint))) $$;
create function public.essai_s(titre text, qui text, jeton jsonb, requete text, attendu text) returns void language plpgsql as $$
declare r text; n bigint;
begin
  begin
    perform set_config('request.jwt.claim.sub', coalesce((select s.id::text from public.suppr s where s.qui=essai_s.qui),''), true), set_config('request.jwt.claims', coalesce(jeton::text,''), true);
    execute 'set local role authenticated';
    if requete like 'V:%' then execute substr(requete,3) into r; else execute requete; get diagnostics n = row_count; r := n::text; end if;
  exception when others then r := sqlstate || case when sqlerrm ~ '^[a-z]+_[a-z]+$' then ' '||sqlerrm else '' end; end;
  reset role;
  insert into public.resultats values (r is not distinct from attendu);
  if r is distinct from attendu then raise warning 'ECHEC % [%] attendu=% obtenu=%', qui, titre, attendu, r; end if;
end $$;
\set P '5a000000-0000-4000-8000-000000000001'
\set Q '5b000000-0000-4000-8000-000000000002'
\set DP '5a000000-0000-4000-8000-0000000000d1'
\set DQ '5b000000-0000-4000-8000-0000000000d2'
-- Photos (avec et sans demande), demande et avis publié, analyse, pour P et pour Q.
select essai_s('dépôt','P',null,format('insert into storage.objects values(''photos'',''%s/%s/%s.jpg'')',:'P',:'DP',n),'1') from (values ('ensemble'),('ensemble-2')) t(n);
insert into storage.objects select 'photos', :'P'||'/5a000000-0000-4000-8000-0000000000ff/p'||i||'.jpg' from generate_series(1,198) i;
select essai_s('dépôt','Q',null,format('insert into storage.objects values(''photos'',''%s/%s/ensemble.jpg'')',:'Q',:'DQ'),'1');
select essai_s('demande','P',null,dep(:'DP','{'||:'P'||'/'||:'DP'||'/ensemble.jpg}'),'1');
select essai_s('demande','Q',null,dep(:'DQ','{'||:'Q'||'/'||:'DQ'||'/ensemble.jpg}'),'1');
select essai_s('analyse',w,null,'insert into public.analyses(label,lat,lon,points) values(''1 Rue Fictive'',0,0,1)','1') from (values ('P'),('Q')) u(w);
update public.requests set verdict='expert urgent',observed='x',unknown='x',who_to_call='x',published_at=now() where id in (:'DP',:'DQ');
select essai('avis de P lisible','anon',format('V:select verdict from public.read_opinion(%L)',:'DP'),'expert urgent');
-- Une photo posée dans un autre espace, au nom de P, ne compte pas.
insert into storage.objects values('autre', :'P'||'/x.jpg');
-- Carte et commentaires d'un ancien admin.
update public.profiles set is_admin=true where user_id='5c000000-0000-4000-8000-000000000003';
select essai_s('carte','F2',null,'insert into public.tasks(title,position,assignee_id) values(''carte de F2'',1,''5c000000-0000-4000-8000-000000000003'')','1');
select essai_s('commentaire','F2',null,'insert into public.task_comments(task_id,body) select id,''mot de F2'' from public.tasks where title=''carte de F2''','1');
update public.tasks set status='in_progress' where title='carte de F2';
-- Visiteur et jeton sans identité.
select essai('suppression '||f,'anon','select public.'||f||'()','42501') from (values ('delete_account'),('deletion_status'),('my_photos')) t(f);
select essai_s('sans identité','vide',jeton('P',true),'V:select public.'||f||'()','42501 compte_requis') from (values ('delete_account'),('deletion_status')) t(f);
select essai_s('sans identité, photos','vide',jeton('P',true),'select * from public.my_photos()','0');
-- Équipe : refusée, même juste connectée, et rien ne change.
select essai_s('équipe '||f,w,jeton(w,true),'V:select public.'||f||'()','team') from (values ('M'),('D'),('F2')) u(w), (values ('delete_account'),('deletion_status')) t(f);
-- Identité non confirmée : session ancienne, disparue, d'un autre compte, ou ouverte autrement.
select essai_s('identité '||n,'P',j,'V:select public.'||f||'()','signin') from (values ('delete_account'),('deletion_status')) t(f), (values
 ('sans jeton',null::jsonb),('jeton vide','{}'),('session ancienne',jeton('P',false)),('session ancienne, Google',jeton('P',false,'oauth')),
 ('session de Q',jeton('P',true,'password','Q')),('session inconnue',jeton('P',true)||'{"session_id":"5a000000-0000-4000-8000-00000000dead"}'),('session illisible',jeton('P',true)||'{"session_id":"x"}'),
 ('session absente',jeton('P',true)-'session_id'),('code reçu par e-mail',jeton('P',true,'otp')),('lien de récupération',jeton('P',true,'recovery')),('compte anonyme',jeton('P',true,'anonymous')),
 ('méthode absente',jeton('P',true)-'amr'),('méthodes vides',jeton('P',true)||'{"amr":[]}'),('méthodes nulles',jeton('P',true)||'{"amr":null}'),
 ('métadonnées du client',jeton('P',false)||'{"user_metadata":{"amr":[{"method":"password"}]},"iat":99999999999}')) j(n,j);
-- Photos restantes : refusé. Chacun ne voit et n'efface que les siennes.
select essai_s('photos restantes','P',jeton('P',true,m),'V:select public.'||f||'()','photos') from (values ('password'),('oauth')) u(m), (values ('delete_account'),('deletion_status')) t(f);
select essai_s('ses photos','P',null,'V:select count(*)||'' ''||count(*) filter (where n ~ ''^5a000000'') from public.my_photos() n','200 200');
select essai_s('ses photos','Q',null,'V:select string_agg(n,'','') from public.my_photos() n',:'Q'||'/'||:'DQ'||'/ensemble.jpg');
select essai_s('expert, ses photos seulement','M',null,'select * from public.my_photos()','0');
select essai_s('photos de Q','P',null,format('delete from storage.objects where name like %L',:'Q'||'%'),'0');
select essai_s('toutes sauf une','P',null,'delete from storage.objects where name in (select public.my_photos() offset 1)','199');
select essai_s('il en reste une, sans demande','P',jeton('P',true),'V:select public.delete_account()','photos');
select essai_s('la dernière','P',null,'delete from storage.objects where bucket_id=''photos''','1');
-- Rien n'a changé jusqu'ici.
select essai('comptes intacts','post','V:select count(*) from auth.users u join public.suppr s using (id)','5');
select essai('données intactes','post',format('V:select (select count(*) from public.requests where id in (%L,%L))||'' ''||(select count(*) from public.analyses a join public.suppr s on s.id=a.user_id where s.qui in (''P'',''Q''))',:'DP',:'DQ'),'2 2');
select essai_s('aucun accès direct','P',jeton('P',true),q,'42501') from (values ('delete from auth.users'),('select 1 from auth.sessions'),('update auth.sessions set created_at=now()')) t(q);
select essai_s('aucun identifiant accepté','P',jeton('P',true),format('select public.delete_account(%L::uuid)',:'Q'),'42883');
-- Suppression, puis second appel, et jeton encore valable.
create table public.temoin_suppr as select t, l from (select 'u' as t, to_jsonb(x) as l, x.id as de from auth.users x union all select 'r', to_jsonb(x), x.user_id from public.requests x union all select 'a', to_jsonb(x), x.user_id from public.analyses x
  union all select 'p', to_jsonb(x), x.user_id from public.profiles x union all select 's', to_jsonb(x), x.user_id from auth.sessions x union all select 'm', to_jsonb(x), x.user_id from public.members x
  union all select 'e', to_jsonb(x), null from public.events x union all select 't', to_jsonb(x), null from public.tasks x union all select 'c', to_jsonb(x), null from public.task_comments x union all select 'o', to_jsonb(x), null from storage.objects x) v where de is distinct from :'P';
create temp table gardes on commit preserve rows as select 'P' as qui, jeton('P',true) as j;
select essai_s('prêt','P',jeton('P',true),'V:select public.deletion_status()','ready');
select essai_s('suppression','P',jeton('P',true),'V:select public.delete_account()','deleted');
select essai_s('second appel','P',j,'V:select public.delete_account()','gone') from gardes;
select essai_s('état','P',j,'V:select public.deletion_status()','gone') from gardes;
select essai('plus rien de P','post',format('V:select (select count(*) from auth.users where id=%1$L)+(select count(*) from auth.sessions where user_id=%1$L)+(select count(*) from public.profiles where user_id=%1$L)+(select count(*) from public.requests where user_id=%1$L)+(select count(*) from public.analyses where user_id=%1$L)+(select count(*) from storage.objects where bucket_id=''photos'' and name like %1$L||''%%'')',:'P'),'0');
select essai('rien d''un autre','post',$q$V:select count(*) from ((table public.temoin_suppr except all
  select t, l from (select 'u' as t, to_jsonb(x) as l from auth.users x union all select 'r', to_jsonb(x) from public.requests x union all select 'a', to_jsonb(x) from public.analyses x union all select 'p', to_jsonb(x) from public.profiles x union all select 's', to_jsonb(x) from auth.sessions x
  union all select 'm', to_jsonb(x) from public.members x union all select 'e', to_jsonb(x) from public.events x union all select 't', to_jsonb(x) from public.tasks x union all select 'c', to_jsonb(x) from public.task_comments x union all select 'o', to_jsonb(x) from storage.objects x) v)) d$q$,'0');
select essai('l''avis de P ne s''ouvre plus','anon',format('select 1 from public.read_opinion(%L)',:'DP'),'0');
select essai('celui de Q s''ouvre','anon',format('V:select verdict from public.read_opinion(%L)',:'DQ'),'expert urgent');
select essai_s('jeton d''un compte supprimé','P',j,q,a) from gardes, (values
 (format('insert into storage.objects values(''photos'',''%s/%s/x.jpg'')',:'P',:'DP'),'42501'),(dep(:'DP','{'||:'P'||'/'||:'DP'||'/ensemble.jpg}'),'42501 compte_requis'),
 ('insert into public.analyses(label,lat,lon,points) values(''x'',0,0,1)','42501 compte_requis'),('select * from public.my_requests()','0'),('select 1 from public.analyses','0'),('select 1 from public.profiles','0'),('V:select public.is_admin()','false')) t(q,a);
-- Autre résident, avec Google. Ancien admin : sa carte et son commentaire restent, sans lien avec lui.
select essai_s('Q, Google, photo','Q',jeton('Q',true,'oauth'),'V:select public.delete_account()','photos');
select essai_s('Q efface','Q',null,'delete from storage.objects','1');
select essai_s('Q, Google','Q',jeton('Q',true,'oauth'),'V:select public.delete_account()','deleted');
update public.profiles set is_admin=false where user_id='5c000000-0000-4000-8000-000000000003';
select essai_s('ancien admin','F2',jeton('F2',true),'V:select public.delete_account()','deleted');
select essai('sa carte, sans lui','post','V:select status||coalesce(assignee_id::text,'' '')||coalesce(created_by::text,''vide'') from public.tasks where title=''carte de F2''','in_progress vide');
select essai('son commentaire, sans lui','post','V:select author_email||coalesce(author_id::text,'' vide'') from public.task_comments where body=''mot de F2''','ancien-admin@example.org vide');
select essai('l''équipe est toujours là','post','V:select string_agg(qui,'','' order by qui) from public.suppr s join auth.users u using (id)','D,M');
select essai('aucune table ne retient un compte','post',$q$V:select string_agg(conrelid::regclass::text,',') from pg_constraint where confrelid='auth.users'::regclass and contype='f' and confdeltype not in ('c','n')$q$,null);
delete from public.tasks where title='carte de F2';
delete from storage.objects where bucket_id='autre' and name=:'P'||'/x.jpg';
drop table public.temoin_suppr, public.suppr;
drop function public.essai_s(text,text,jsonb,text,text), public.jeton(text,bool,text,text);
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
