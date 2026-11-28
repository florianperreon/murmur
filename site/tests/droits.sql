-- Droits d'accès, refus compris, joués par `just sql` dans un Postgres jetable après schema.sql.
-- anon : visiteur. A et B : deux résidents. M : membre (expert), pas admin. X : compte sans adresse.
-- D et E : admins de la roadmap, pas membres. F : admin déchu. post : coordinateur. Attendu : nombre de lignes, valeur (requête « V: ») ou code de refus.
\set ON_ERROR_STOP on
set client_min_messages = warning;
create table public.resultats (bon boolean);
insert into auth.users values ('aaaaaaaa-0000-4000-8000-000000000001','a@example.org'),('bbbbbbbb-0000-4000-8000-000000000002','b@example.org'),
 ('cccccccc-0000-4000-8000-000000000003','m@example.org'),('dddddddd-0000-4000-8000-000000000004',null);
insert into public.membres select id from auth.users where email='m@example.org';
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
$$ select format('insert into public.demandes(id,type_bien,epoque,moment,doutes,photos,consentement%s) values (%L,''maison'',''x'',''x'',''{fissures}'',%L,true%s)', case when plus<>'' then ','||plus else '' end, id, photos, case when plus<>'' then ','||val else '' end) $$;
\set A 'aaaaaaaa-0000-4000-8000-000000000001'
\set B 'bbbbbbbb-0000-4000-8000-000000000002'
\set DA 'a0000000-0000-4000-8000-000000000001'
\set DB 'b0000000-0000-4000-8000-000000000001'
\o /dev/null
-- VISITEUR
select essai('anon '||q,'anon',q,a) from (values
 (dep(:'DA', '{'||:'A'||'/'||:'DA'||'/ensemble.jpg}'),'42501'),
 ('select 1 from public.demandes','42501'),('update public.demandes set avis=null','42501'),('delete from public.demandes','42501'),
 ('select 1 from public.membres','42501'),('select 1 from public.evenements','42501'),
 ('insert into public.evenements(nom) values(''compte_cree'')','1'),('insert into public.evenements(nom) values(''pirate'')','23514'),
 ('select * from public.mes_demandes()','42501'),('select public.supprimer_demande(gen_random_uuid())','42501'),
 ('select * from public.photos_sans_demande()','42501'),('select public.place_pour_photo()','42501'),
 (format('insert into storage.objects values(''photos'',''%s/%s/ensemble.jpg'')',:'A',:'DA'),'42501'),
 ('insert into storage.objects values(''photos'',''3f2504e0-4f89-41d3-9a0c-0305e82c3301/ensemble.jpg'')','42501'),
 ('select 1 from storage.objects','0'),('delete from storage.objects','0'),
 ('select 1 from public.lire_avis(gen_random_uuid())','0')) t(q,a);
-- B dépose
select essai('B photo','B',format('insert into storage.objects values(''photos'',''%s/%s/ensemble.jpg'')',:'B',:'DB'),'1');
select essai('B demande','B',dep(:'DB','{'||:'B'||'/'||:'DB'||'/ensemble.jpg}'),'1');
-- A dépose
select essai('A photo','A',format('insert into storage.objects values(''photos'',''%s/%s/ensemble.jpg'')',:'A',:'DA'),'1');
select essai('A photo -2','A',format('insert into storage.objects values(''photos'',''%s/%s/ensemble-2.jpg'')',:'A',:'DA'),'1');
select essai('A '||c||' imposé','A',dep(:'DA','{'||:'A'||'/'||:'DA'||'/ensemble.jpg}',c,v),'42501') from (values ('user_id',quote_literal(:'B')),('email','''z@z.fr'''),('avis','''expert urgent'''),('statut','''envoyée'''),('vu','''x'''),('inconnu','''x'''),('qui_appeler','''x'''),('questions','''x'''),('publie_le','now()'),('commentaire','''x'''),('cree_le','now()')) t(c,v);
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
 ('select 1 from public.demandes','0'),('select 1 from public.evenements','0'),('select 1 from public.membres','0'),
 ('insert into public.evenements(nom) values(''envoi'')','1'),
 ('update public.demandes set avis=''expert urgent'', statut=''envoyée''','0'),('update public.demandes set user_id='||quote_literal(:'B'),'42501'),('update public.demandes set email=''z@z.fr''','42501'),
 ('delete from public.demandes','0'),('truncate public.demandes','42501'),
 (format('insert into public.membres values(%L)',:'A'),'42501'),(format('update public.membres set user_id=%L',:'A'),'42501'),('delete from public.membres','42501'),
 ('select public.preparer_demande()','42501'),
 ('select 1 from storage.objects','2'),
 (format('insert into storage.objects values(''photos'',''%s/%s/x.jpg'')',:'B',:'DB'),'42501'),
 (format('insert into storage.objects values(''photos'',''%s/%s/x.jpg'')',:'DA',:'A'),'42501'),
 (format('insert into storage.objects values(''photos'',''%s/x.jpg'')',:'A'),'42501'),
 (format('insert into storage.objects values(''photos'',''%s/%s/x.png'')',:'A',:'DA'),'42501'),
 (format('insert into storage.objects values(''autre'',''%s/%s/x.jpg'')',:'A',:'DA'),'42501'),
 (format('update storage.objects set name=''%s/%s/x.jpg''',:'B',:'DB'),'0'),
 (format('delete from storage.objects where name like ''%s%%''',:'B'),'0'),
 (format('V:select public.supprimer_demande(%L)',:'DB'),'false'),
 ('V:select string_agg(id::text,'','') from public.mes_demandes()',:'DA'),
 ('select * from public.photos_sans_demande()','0')) t(q,a);
select essai('A métadonnées sans effet','A','V:select set_config(''request.jwt.claims'',''{"user_metadata":{"role":"membre"}}'',true) is not null and not exists(select 1 from public.demandes)','true');
select essai('B intacte','B','V:select string_agg(id::text,'','') from public.mes_demandes()',:'DB');
-- MEMBRE
select essai('M '||q,'M',q,a) from (values
 ('V:select string_agg(email,'','' order by email) from public.demandes where user_id is not null','a@example.org,b@example.org'),('select 1 from storage.objects where bucket_id=''photos''','3'),
 (format('update public.demandes set avis=''expert urgent'',vu=''brouillon'',statut=''en cours'' where id=%L',:'DA'),'1'),
 ('update public.demandes set email=''x@x''','42501'),('update public.demandes set user_id=null','42501'),('update public.demandes set photos=''{x}''','42501'),('update public.demandes set description=''x''','42501'),('update public.demandes set type_bien=''maison''','42501'),('update public.demandes set lieu=''x''','42501'),('insert into public.evenements(nom) values(''pirate'')','23514'),('delete from public.evenements','42501'),('update public.membres set user_id=null','42501'),('update public.demandes set commentaire=''x''','42501'),
 (format('insert into public.membres values(%L)',:'A'),'42501'),
 ('V:select count(*) from public.mes_demandes()','0')) t(q,a);
update public.demandes set commentaire='INTERNE' where id=:'DA';
select essai('brouillon invisible','A','V:select avis is null and publie_le is null and to_jsonb(m)::text !~ ''INTERNE|brouillon'' from public.mes_demandes() m','true');
select essai('brouillon invisible par lire_avis','A',format('V:select (avis,vu,inconnu,qui_appeler,questions,publie_le) is null and type_bien=''maison'' from public.lire_avis(%L)',:'DA'),'true');
select essai('colonnes de mes_demandes','A','V:select string_agg(k,'','' order by k) from public.mes_demandes() m, jsonb_object_keys(to_jsonb(m)) k','avis,cree_le,doutes,id,lieu,photos,publie_le,type_bien');
select essai('publier','M',format('update public.demandes set inconnu=''i'',qui_appeler=''q'',publie_le=''now'' where id=%L',:'DA'),'1');
select essai('avis publié vu','A','V:select avis from public.mes_demandes()','expert urgent');
select essai('lire_avis '||w,w,format('V:select avis||vu from public.lire_avis(%L)',:'DA'),'expert urgentbrouillon') from (values('anon'),('A'),('B')) t(w);
-- LIMITE
select essai('A demande '||i,'A',dep('a0000000-0000-4000-8000-'||lpad(i::text,12,'0'),'{'||:'A'||'/a0000000-0000-4000-8000-'||lpad(i::text,12,'0')||'/a.jpg}'),case when i<=10 then '1' else 'P0001 limite_demandes' end) from generate_series(2,11) i;
select essai('A insertion groupée','A',dep('a0000000-0000-4000-8000-000000000099','{'||:'A'||'/a0000000-0000-4000-8000-000000000099/a.jpg}'),'P0001 limite_demandes');
select essai('A reprise de la 10e','A',dep('a0000000-0000-4000-8000-000000000010','{'||:'A'||'/a0000000-0000-4000-8000-000000000010/a.jpg}'),'23505');
select essai('B non concerné','B',dep('b0000000-0000-4000-8000-000000000002','{'||:'B'||'/b0000000-0000-4000-8000-000000000002/a.jpg}'),'1');
select essai('B 9 d''un coup','B','insert into public.demandes(id,type_bien,epoque,moment,doutes,photos,consentement) select i.id,''maison'',''x'',''x'',''{f}'',array['||quote_literal(:'B'||'/')||'||i.id||''/a.jpg''],true from (select gen_random_uuid() id from generate_series(1,9)) i','P0001 limite_demandes');
-- 200 photos
insert into storage.objects select 'photos', :'A'||'/'||:'DA'||'/p'||i||'.jpg', now()-interval '2 days' from generate_series(1,198) i;
select essai('201e photo','A',format('insert into storage.objects values(''photos'',''%s/%s/trop.jpg'')',:'A',:'DA'),'42501');
select essai('M photos sans demande','M','select * from public.photos_sans_demande()','198');
select essai('B photos sans demande','B','select * from public.photos_sans_demande()','0');
insert into storage.objects values('photos', :'B'||'/'||:'DB'||'/recente.jpg', now());
select essai('M envoi en cours non listé','M','select * from public.photos_sans_demande()','198');
select essai('M supprime ces photos','M','delete from storage.objects where name in (select public.photos_sans_demande())','198');
-- EFFACEMENT
select essai('A ses photos','A','delete from storage.objects','2');
select essai('A sa demande','A',format('V:select public.supprimer_demande(%L)',:'DA'),'true');
select essai('A une seconde fois','A',format('V:select public.supprimer_demande(%L)',:'DA'),'false');
select essai('A peut redéposer','A',dep('a0000000-0000-4000-8000-000000000011','{'||:'A'||'/a0000000-0000-4000-8000-000000000011/a.jpg}'),'1');
select essai('M supprime B','M',format('delete from public.demandes where id=%L',:'DB'),'1');
delete from auth.users where id=:'A';
select essai('compte supprimé, demandes parties','M',format('select 1 from public.demandes where user_id=%L',:'A'),'0');
select essai('compte supprimé, profil parti','post',format('select 1 from public.profils where user_id=%L',:'A'),'0');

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
select essai('un profil par compte','post','select 1 from auth.users u left join public.profils p on p.user_id=u.id where p.user_id is null','0');
select essai('compte d''avant la roadmap rattrapé','post','V:select p.is_admin from public.profils p join auth.users u on u.id=p.user_id where u.email=''ancien@example.org''','false');
select essai('personne n''est admin à l''inscription','post','select 1 from public.profils where is_admin','0');
-- L'inscription marche quand l'ajout du profil échoue, puis quand la table manque ou quand la ligne existe déjà.
-- Les deux avertissements attendus sont tus ; le décompte plus bas les contrôle.
set client_min_messages = error;
alter table public.profils add constraint panne check (false) not valid;
select essai('inscription malgré un profil refusé','post','insert into auth.users values(''22222222-0000-4000-8000-000000000001'',''p1@example.org'')','1');
alter table public.profils drop constraint panne;
alter table public.profils rename to profils_absents;
select essai('inscription sans table profils','post','insert into auth.users values(''22222222-0000-4000-8000-000000000002'',''p2@example.org'')','1');
alter table public.profils_absents rename to profils;
set client_min_messages = warning;
alter table public.profils drop constraint profils_user_id_fkey;
insert into public.profils values('22222222-0000-4000-8000-000000000003');
select essai('inscription, profil déjà là','post','insert into auth.users values(''22222222-0000-4000-8000-000000000003'',''p3@example.org'')','1');
alter table public.profils add constraint profils_user_id_fkey foreign key (user_id) references auth.users (id) on delete cascade;
select essai('les comptes existent, sans profil pour les deux premiers','post','V:select count(*)||''/''||count(p.user_id) from auth.users u left join public.profils p on p.user_id=u.id where u.email like ''p_@example.org''','3/1');
insert into public.profils (user_id) select id from auth.users on conflict do nothing;
update public.profils set is_admin=true where user_id in (:'D',:'E',:'F');
-- Le coordinateur, rôle postgres, sans compte.
select essai('coordinateur crée','post',format('insert into public.taches(id,titre,position,agent,compte_rendu,assigne_a) values(%L,''carte'',1,''w1'',''fait'',%L)',:'T',:'D'),'1');
select essai('coordinateur, carte sans auteur','post','V:select cree_par is null and colonne=''backlog'' and terminee_le is null from public.taches','true');
select essai('coordinateur termine','post','update public.taches set colonne=''termine'',agent=''w2'',compte_rendu=''r''','1');
select essai('coordinateur, date de fin','post','V:select terminee_le is not null from public.taches','true');
select essai('coordinateur, agent '||a,'post',format('update public.taches set agent=%L',a),r) from (values ('expert','23514'),('pirate','23514'),('','23514'),('w3','1'),('w1','1'),('w2','1')) t(a,r);
select essai('coordinateur, compte rendu trop long','post','update public.taches set compte_rendu=repeat(''x'',4001)','23514');
select essai('coordinateur, affecte un non-admin','post',format('update public.taches set assigne_a=%L',:'M'),'23514 assigne_non_admin');
-- Refus : visiteur, résident, expert non admin, admin déchu, compte aux métadonnées d'admin, jeton sans identité.
insert into auth.users values(:'A','a@example.org');
select essai('F admin, avant d''être déchu','F','select 1 from public.taches','1');
select essai('F crée','F','insert into public.taches(titre,position) values(''de F'',9)','1');
update public.profils set is_admin=false where user_id=:'F';
select essai('visiteur '||q,'anon',q,'42501') from (values
 ('select 1 from public.taches'),('insert into public.taches(titre,position) values(''x'',1)'),('update public.taches set titre=''x'''),('delete from public.taches'),('truncate public.taches'),
 ('select 1 from public.profils'),('update public.profils set is_admin=true'),('delete from public.profils'),(format('insert into public.profils values(%L,true)',:'A')),('truncate public.profils'),
 ('select public.est_admin()'),('select 1 from public.admins()'),('select public.creer_profil()'),('select public.dater_tache()'),('select public.controler_tache()')) t(q);
select essai('non-admin '||q,w,q,a) from (values ('A'),('B'),('M'),('F'),('X'),('vide')) u(w), (values
 ('select 1 from public.taches','0'),('select count(*) from public.taches having count(*)>0','0'),
 ('insert into public.taches(titre,position) values(''x'',1)','42501'),
 ('insert into public.taches(titre,position,assigne_a) values(''x'',1,auth.uid())','42501'),
 -- Même refus que la personne visée soit admin ou non : rien à deviner.
 (format('insert into public.taches(titre,position,assigne_a) values(''x'',1,%L)',:'D'),'42501'),
 (format('insert into public.taches(titre,position,assigne_a) values(''x'',1,%L)',:'M'),'42501'),
 ('insert into public.taches(titre,position) select ''x'',i from generate_series(1,600) i','42501'),
 ('update public.taches set titre=''x''','0'),('update public.taches set colonne=''pret'',position=0','0'),('update public.taches set assigne_a=auth.uid()','0'),
 ('update public.taches set agent=''w3''','42501'),('update public.taches set compte_rendu=''x''','42501'),
 ('delete from public.taches','0'),('truncate public.taches','42501'),
 ('V:select public.est_admin()','false'),('select 1 from public.admins()','0'),
 ('update public.profils set is_admin=true','42501'),('update public.profils set is_admin=true where user_id=auth.uid()','42501'),
 ('update public.profils set user_id=auth.uid() where is_admin','42501'),
 ('insert into public.profils values(auth.uid(),true)','42501'),('insert into public.profils(user_id) values(gen_random_uuid())','42501'),
 ('insert into public.profils values(auth.uid(),true) on conflict (user_id) do update set is_admin=true','42501'),
 ('delete from public.profils','42501'),('truncate public.profils','42501'),('alter table public.profils disable row level security','42501'),('create or replace function public.est_admin() returns boolean language sql as ''select true''','42501'),
 ('select public.creer_profil()','42501'),('select public.dater_tache()','42501'),('select public.controler_tache()','42501')) t(q,a);
select essai('lit sa seule ligne',w,'V:select count(*)||'' ''||bool_and(user_id=auth.uid())||'' ''||bool_or(is_admin) from public.profils','1 true false') from (values ('A'),('B'),('M'),('F'),('X')) u(w);
select essai('jeton sans identité, aucun profil','vide','select 1 from public.profils','0');
select essai('métadonnées sans effet',w,'V:select set_config(''request.jwt.claims'',''{"role":"authenticated","is_admin":true,"user_metadata":{"is_admin":true},"app_metadata":{"is_admin":true}}'',true) is not null and not public.est_admin() and not exists(select 1 from public.taches) and not exists(select 1 from public.admins())','true') from (values ('A'),('M'),('F')) u(w);
update auth.users set raw_user_meta_data='{"is_admin":true}', raw_app_meta_data='{"is_admin":true}' where id=:'B';
select essai('métadonnées du compte sans effet','B','V:select public.est_admin()','false');
select essai('rien n''a bougé','post','V:select string_agg(titre||coalesce(agent,''''),'','' order by position) from public.taches','cartew2,de F');
select essai('les admins sont les mêmes','post','V:select string_agg(u.email,'','' order by email) from public.profils p join auth.users u on u.id=p.user_id where is_admin','d@example.org,e@example.org');
-- ADMIN : ses droits, et pas plus.
select essai('admin '||q,'D',q,a) from (values
 ('V:select public.est_admin()','true'),('V:select string_agg(email,'','') from public.admins()','d@example.org,e@example.org'),
 ('V:select string_agg(k,'','' order by k) from (select * from public.admins() limit 1) a, jsonb_object_keys(to_jsonb(a)) k','email,user_id'),
 ('V:select count(*)||'' ''||bool_and(user_id=auth.uid()) from public.profils','1 true'),
 ('select 1 from public.taches','2'),
 ('insert into public.taches(titre,description,colonne,position,assigne_a) values(''neuve'',''d'',''pret'',2,auth.uid())','1'),
 ('V:select cree_par=auth.uid() and assigne_a=auth.uid() and agent is null and compte_rendu is null and terminee_le is null from public.taches where titre=''neuve''','true'),
 (format('update public.taches set assigne_a=%L,titre=''neuve 2'',description=null,position=1.5 where titre=''neuve''',:'E'),'1'),
 ('update public.taches set assigne_a=null where titre=''neuve 2''','1'),
 ('update public.taches set colonne=''termine'' where titre=''neuve 2''','1'),('V:select terminee_le is not null from public.taches where titre=''neuve 2''','true'),
 ('update public.taches set colonne=''en_cours'' where titre=''neuve 2''','1'),('V:select terminee_le is null from public.taches where titre=''neuve 2''','true'),
 (format('update public.taches set assigne_a=%L',:'M'),'23514 assigne_non_admin'),(format('update public.taches set assigne_a=%L',:'F'),'23514 assigne_non_admin'),(format('update public.taches set assigne_a=%L',:'B'),'23514 assigne_non_admin'),
 (format('insert into public.taches(titre,position,assigne_a) values(''x'',1,%L)',:'B'),'23514 assigne_non_admin'),
 ('update public.taches set assigne_a=gen_random_uuid()','23503'),
 ('update public.profils set is_admin=true','42501'),('update public.profils set is_admin=false','42501'),(format('insert into public.profils values(%L,true)',:'B'),'42501'),('delete from public.profils','42501'),
 ('truncate public.taches','42501'),
 -- is_admin n'ouvre que la roadmap.
 ('select 1 from public.demandes','0'),('select 1 from public.evenements','0'),('select 1 from public.membres','0'),('select 1 from storage.objects','0'),
 ('update public.demandes set statut=''envoyée''','0'),('delete from public.demandes','0'),('select * from public.photos_sans_demande()','0'),(format('insert into public.membres values(%L)',:'D'),'42501'),
 ('update auth.users set email=''x''','42501'),
 -- Longueurs et valeurs.
 ('insert into public.taches(titre,position) values('''',1)','23514'),('insert into public.taches(titre,position) values(E'' \t\n'',1)','23514'),('insert into public.taches(titre,position) values(null,1)','23502'),
 ('insert into public.taches(titre,position) values(repeat(''é'',121),1)','23514'),('update public.taches set titre=repeat(''x'',121)','23514'),('update public.taches set titre=''''','23514'),
 ('insert into public.taches(titre,position,description) values(''x'',1,repeat(''x'',4001))','23514'),('update public.taches set description=repeat(''x'',4001)','23514'),
 ('insert into public.taches(titre,position) values(''x'',null)','23502'),('insert into public.taches(titre) values(''x'')','23502'),('update public.taches set position=''NaN''','23514'),('update public.taches set position=''infinity''','23514'),('update public.taches set position=''-infinity''','23514'),
 ('update public.taches set colonne=''pirate''','23514'),('update public.taches set colonne=null','23502'),
 ('insert into public.taches(titre,position,description) values(repeat(''é'',120),3,repeat(''é'',4000))','1'),
 ('delete from public.taches where position=3','1')) t(q,a);
select essai('admin '||c||' imposé à la création','D',format('insert into public.taches(titre,position,%s) values(''x'',1,%s)',c,v),'42501'),
       essai('admin '||c||' modifié','D',format('update public.taches set %s=%s',c,v),'42501') from (values
 ('id','gen_random_uuid()'),('agent','''w1'''),('compte_rendu','''x'''),('cree_par',quote_literal(:'E')),('cree_le','now()'),('maj_le','now()'),('terminee_le','now()')) t(c,v);
select essai('E voit la carte de D','E','select 1 from public.taches where titre=''neuve 2''','1');
select essai('E modifie la carte du coordinateur','E','update public.taches set titre=''carte E'' where titre=''carte''','1');
-- Dates tenues par la base.
alter table public.taches disable trigger user;
update public.taches set maj_le='2020-01-01', cree_le='2020-01-01', terminee_le='2020-01-01' where id=:'T';
alter table public.taches enable trigger user;
select essai('maj_le avance, terminee_le reste','D',format('update public.taches set position=0.5 where id=%L',:'T'),'1');
select essai('maj_le avance, terminee_le reste','D',format('V:select maj_le>''2021-01-01'' and cree_le=''2020-01-01'' and terminee_le=''2020-01-01'' from public.taches where id=%L',:'T'),'true');
-- Admin déchu, puis supprimé, pendant qu'une carte lui est affectée.
update public.taches set assigne_a=:'E' where id=:'T';
update public.profils set is_admin=false where user_id=:'E';
select essai('E déchu ne voit plus rien','E','select 1 from public.taches','0');
select essai('E déchu ne crée plus','E','insert into public.taches(titre,position) values(''x'',1)','42501');
select essai('E déchu, plus dans la liste','D','V:select string_agg(email,'','') from public.admins()','d@example.org');
select essai('sa carte reste modifiable','D',format('update public.taches set titre=''c'',assigne_a=%L where id=%L',:'E',:'T'),'1');
select essai('mais une autre ne lui est plus affectée','D',format('update public.taches set assigne_a=%L where titre=''neuve 2''',:'E'),'23514 assigne_non_admin');
select essai('suppression du compte E','post',format('delete from auth.users where id=%L',:'E'),'1');
select essai('suppression du compte F','post',format('delete from auth.users where id=%L',:'F'),'1');
select essai('cartes gardées, sans personne ni auteur','D','V:select count(*)||'' ''||count(assigne_a)||'' ''||count(cree_par) from public.taches','3 0 1');
-- 500 cartes.
select essai('admin jusqu''à 500','D','insert into public.taches(titre,position) select ''n'',i from generate_series(1,497) i','497');
select essai('admin 501e','D','insert into public.taches(titre,position) values(''n'',1)','P0001 limite_taches');
select essai('coordinateur 501e','post','insert into public.taches(titre,position) values(''n'',1)','P0001 limite_taches');
select essai('à 500, modifier marche','D','update public.taches set titre=''m'' where titre=''n''','497');
select essai('à 500, un non-admin n''apprend rien','M','insert into public.taches(titre,position) values(''n'',1)','42501');
select essai('admin supprime','D','delete from public.taches where titre=''m''','497');
select essai('admin, 498 d''un coup','D','insert into public.taches(titre,position) select ''n'',i from generate_series(1,498) i','P0001 limite_taches');
select essai('compte supprimé, jeton encore valide','E','V:select public.est_admin() or exists(select 1 from public.taches)','false');
\o
do $$ declare n bigint; begin
  select count(*) filter (where not bon) into n from public.resultats;
  if n > 0 then raise exception '% contrôle(s) de droits en échec', n; end if;
end $$;
\t on
select count(*) || ' contrôles de droits, tous bons.' from public.resultats;
