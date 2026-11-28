-- Droits d'accès, refus compris, joués par `just sql` dans un Postgres jetable après schema.sql.
-- anon : visiteur. A et B : deux résidents. M : membre (expert et admin, pas encore séparés).
-- X : compte sans adresse. Attendu : nombre de lignes, valeur (requête « V: ») ou code de refus.
\set ON_ERROR_STOP on
set client_min_messages = warning;
create table public.resultats (bon boolean);
insert into auth.users values ('aaaaaaaa-0000-4000-8000-000000000001','a@example.org'),('bbbbbbbb-0000-4000-8000-000000000002','b@example.org'),
 ('cccccccc-0000-4000-8000-000000000003','m@example.org'),('dddddddd-0000-4000-8000-000000000004',null);
insert into public.membres select id from auth.users where email='m@example.org';
create function public.essai(titre text, qui text, requete text, attendu text) returns void language plpgsql as $$
declare r text; n bigint; uid text; role text;
begin
  uid := case qui when 'A' then 'aaaaaaaa-0000-4000-8000-000000000001' when 'B' then 'bbbbbbbb-0000-4000-8000-000000000002' when 'M' then 'cccccccc-0000-4000-8000-000000000003' when 'X' then 'dddddddd-0000-4000-8000-000000000004' else '' end;
  role := case when qui='anon' then 'anon' else 'authenticated' end;
  begin
    perform set_config('request.jwt.claim.sub', uid, true);
    execute 'set local role '||role;
    if requete like 'V:%' then execute substr(requete,3) into r; else execute requete; get diagnostics n = row_count; r := n::text; end if;
  exception when others then r := sqlstate || case when sqlerrm in ('limite_demandes','photos_hors_dossier','compte_requis') then ' '||sqlerrm else '' end; end;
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
\o
do $$ declare n bigint; begin
  select count(*) filter (where not bon) into n from public.resultats;
  if n > 0 then raise exception '% contrôle(s) de droits en échec', n; end if;
end $$;
\t on
select count(*) || ' contrôles de droits, tous bons.' from public.resultats;
