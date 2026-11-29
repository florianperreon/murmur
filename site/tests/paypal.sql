-- Droits sur les achats, refus compris : supabase/paypal.sql, joué par `just sql` après droits.sql, dont il reprend essai().
-- W : le serveur de paiement (service_role). A, B : résidents. M : expert. D : admin. anon : visiteur. K : compte supprimé en route.
\set ON_ERROR_STOP on
set client_min_messages = warning;
truncate public.resultats;
insert into auth.users values ('a5000000-0000-4000-8000-000000000001','k@example.org');
create function public.essai_w(titre text, requete text, attendu text) returns void language plpgsql as $$
declare r text;
begin
  begin
    perform set_config('request.jwt.claim.sub', '', true);
    set local role service_role;
    execute requete into r;
  exception when others then r := sqlstate; end;
  reset role;
  insert into public.resultats values (r is not distinct from attendu);
  if r is distinct from attendu then raise warning 'ECHEC W [%] attendu=% obtenu=%', titre, attendu, r; end if;
end $$;
\set A 'aaaaaaaa-0000-4000-8000-000000000001'
\set B 'bbbbbbbb-0000-4000-8000-000000000002'
\set D 'd0000000-0000-4000-8000-00000000000d'
\set K 'a5000000-0000-4000-8000-000000000001'
\set R1 '1111111111111111111111111111111111111111111111111111111111111111'
\set R2 '2222222222222222222222222222222222222222222222222222222222222222'
\set R3 '3333333333333333333333333333333333333333333333333333333333333333'
-- Le compte A des autres contrôles a pu être supprimé : les quatre comptes doivent exister.
insert into auth.users values (:'A','a@example.org'),(:'B','b@example.org') on conflict do nothing;
\o /dev/null
-- Page de paiement notée par le serveur : le compte, l'offre, le prix, le vendeur et le bien n'en bougent plus
create function public.page(o text, u text, n int, c int, l bool, r text, v text default 'VENDEUR01') returns text language sql as
$$ select format('select coalesce(public.open_purchase(%L,%L,%s,%s,%L,%L,%L)::text,'''')', 'ORDER000'||o, u, n, c, v, r, l) $$;
create function public.achat(o text, c int, e text, a bool default false) returns text language sql as
$$ select format('select status||refund_failures||case when is_anomaly then ''anomalie'' else '''' end from public.record_purchase(%L,%L,%L,%s,%L)', 'ORDER000'||o, 'CAPTURE0'||o, e, c, a) $$;
select essai_w('page '||o, page(o,u,n,c,l,r),'') from (values ('A1',:'A',2,4398,true,:'R1'),('A2',:'A',3,5997,true,:'R3'),('B1',:'B',2,3299,false,:'R1'),('B2',:'B',3,5997,true,:'R1'),('B3',:'B',3,5997,true,:'R1'),('B4',:'B',1,3299,true,:'R1'),
 ('D1',:'D',1,3299,false,:'R1'),('K1',:'K',1,3299,false,:'R1')) v(o,u,n,c,l,r);
select essai_w('page répétée', page('A1',:'A',2,4398,true,:'R1'),'');
select essai_w('page, autre '||t, q,'23514') from (values ('compte',page('A1',:'B',2,4398,true,:'R1')),('offre',page('A1',:'A',3,4398,true,:'R1')),('prix',page('A1',:'A',2,1,true,:'R1')),('mode',page('A1',:'A',2,4398,false,:'R1')),
 ('bien',page('A1',:'A',2,4398,true,:'R2')),('vendeur',page('A1',:'A',2,4398,true,:'R1','VENDEUR02'))) v(t,q);
select essai_w('page refusée, '||t, q,a) from (values ('commande',page('x',:'A',1,3299,true,:'R1'),'23514'),('rapports',page('X1',:'A',101,3299,true,:'R1'),'23514'),('prix',page('X1',:'A',1,0,true,:'R1'),'23514'),('bien',page('X1',:'A',1,3299,true,'1 rue'),'23514'),
 ('vendeur',page('X1',:'A',1,3299,true,:'R1',''),'23514'),('compte inconnu',page('X1','e5000000-0000-4000-8000-000000000001',1,3299,true,:'R1'),'23503')) v(t,q,a);
select essai_w('page relue','select user_id||'' ''||reports||'' ''||cents||'' ''||payee from public.purchase_order(order_ref => ''ORDER000A1'')',:'A'||' 2 4398 VENDEUR01');
select essai_w('page inconnue','select order_id from public.purchase_order(order_ref => ''ORDER000ZZ'')',null);
-- Enregistrement : une fois par commande, par le serveur de paiement seul
select essai_w('paiement sans page', achat('ZZ',1,'paid'),'23503');
select essai_w('achat réel de A', achat('A1',4398,'paid'),'paid0');
select essai_w('répété', achat('A1',4398,'paid'),'paid0');
select essai_w('contrôle en retard', achat('A1',4398,'pending'),'paid0');
select essai_w('refus en retard', achat('A1',4398,'declined'),'paid0');
select essai('le compte, l''offre et le prix viennent de la page','post','V:select string_agg(user_id||'' ''||reports||'' ''||amount_cents||'' ''||status||'' ''||test_mode,'','') from public.purchases',:'A'||' 2 4398 paid false');
select essai('seul le bien de ce paiement s''ouvre','post','V:select string_agg(ref||'' ''||user_id,'','') from public.purchase_reports',:'R1'||' '||:'A');
select essai_w('par encaissement','select order_id from public.purchase_order(capture_ref => ''CAPTURE0A1'')','ORDER000A1');
select essai_w('encaissement inconnu','select order_id from public.purchase_order(capture_ref => ''CAPTURE0ZZ'')',null);
select essai_w('montant différent : anomalie', achat('A2',1,'paid'),'paid0anomalie');
select essai_w('B en contrôle', achat('B2',5997,'pending'),'pending0');
select essai_w('B refusé', achat('B2',5997,'declined'),'declined0');
select essai_w('B de nouveau en contrôle : non', achat('B2',5997,'pending'),'declined0');
select essai_w('B, autre refus', achat('B3',5997,'declined'),'declined0');
select essai_w('même encaissement, autre commande', replace(achat('B4',3299,'paid'),'CAPTURE0B4','CAPTURE0A1'),'23505');
select essai_w('B, vendeur ou devise faux : anomalie', achat('B4',3299,'paid',true),'paid0anomalie');
select essai_w('achat de test de B', achat('B1',3299,'paid'),'paid0');
select essai_w('D en contrôle', achat('D1',3299,'pending'),'pending0');
select essai_w('achat de K', achat('K1',3299,'paid'),'paid0');
select essai_w('refus '||t, q, a) from (values
 ('encaissement',replace(achat('B3',5997,'paid'),'CAPTURE0B3','x;'),'23514'),('montant',achat('B3',0,'paid'),'23514'),
 ('état',achat('B3',5997,'refunded'),'22023'),('état nul',replace(achat('B3',5997,'paid'),'''paid''','null'),'22023')) v(t,q,a);
select essai('contrôle et refus n''ouvrent rien','post','V:select string_agg(distinct p.order_id,'','' order by p.order_id) from public.purchase_reports r join public.purchases p on p.id=r.purchase_id','ORDER000A1,ORDER000B1,ORDER000K1');
-- Une page sans paiement part au bout de 30 jours ; une page payée reste
\o
update public.purchase_orders set created_at = now() - interval '31 days' where order_id in ('ORDER000A1','ORDER000B2');
insert into public.purchase_orders values ('ORDER000V1','aaaaaaaa-0000-4000-8000-000000000001',1,3299,'VENDEUR01',repeat('a',64),true,now() - interval '31 days'),('ORDER000V2','aaaaaaaa-0000-4000-8000-000000000001',1,3299,'VENDEUR01',repeat('a',64),true,now() - interval '29 days');
\o /dev/null
select essai_w('ménage', page('A3',:'A',1,3299,true,:'R2'),'');
select essai('ménage fait','post','V:select string_agg(order_id,'','' order by order_id) from public.purchase_orders where order_id ~ ''A1|B2|V''','ORDER000A1,ORDER000B2,ORDER000V2');
-- Le serveur de paiement ne touche pas aux tables
select essai_w('table '||q, q, '42501') from (values ('select count(*) from public.purchases'),('delete from public.purchases returning 1'),('update public.purchases set status=''refunded'' returning 1'),
 ('insert into public.purchases(user_id,reports,amount_cents,test_mode,order_id,capture_id) values (null,1,1,true,''ORDER000Z'',''CAPTURE0Z'') returning 1'),('select count(*) from public.purchase_reports'),('select count(*) from public.purchase_orders'),('update public.purchase_orders set cents=1 returning 1'),
 
 (format('select public.unlock_report(%L)',:'R1')),(format('select unlocked from public.report_state(%L)',:'R1'))) v(q);
-- Remboursement : états, sans retour en arrière
select essai_w('e-mail avant remboursement', 'select email from public.claim_purchase_email(''ORDER000A1'')', null);
select essai_w('commande inconnue', 'select public.set_purchase_refund(''ORDER000ZZ'',''refunded'')','false');
select essai_w('état inconnu '||coalesce(e,'nul'), format('select public.set_purchase_refund(''ORDER000A1'',%L)',e),'22023') from (values ('paid'),('x'),(null)) v(e);
create function public.etat(s text) returns text language sql as $$ select status||' '||refund_failures||' '||email_status||' '||needs_action from public.purchases where order_id=s $$;
select essai('payé : à traiter','post','V:select etat(''ORDER000A1'')','paid 0 none true');
select essai_w('demandé','select public.set_purchase_refund(''ORDER000A1'',''refund_requested'')','true');
select essai_w('échoué','select public.set_purchase_refund(''ORDER000A1'',''refund_failed'')','true');
select essai_w('échoué, répété','select public.set_purchase_refund(''ORDER000A1'',''refund_failed'')','true');
select essai('échec compté une fois, à traiter','post','V:select etat(''ORDER000A1'')','refund_failed 1 none true');
select essai_w('abouti en retard','select public.set_purchase_refund(''ORDER000A1'',''refunded'')','true');
select essai_w('en attente en retard','select public.set_purchase_refund(''ORDER000A1'',''refund_pending'')','true');
select essai('un échec ne s''efface pas','post','V:select etat(''ORDER000A1'')','refund_failed 1 none true');
select essai_w('pas d''e-mail après un échec', 'select email from public.claim_purchase_email(''ORDER000A1'')', null);
select essai_w('nouvelle demande','select public.set_purchase_refund(''ORDER000A1'',''refund_requested'')','true');
select essai_w('échec du premier, rejoué pendant le second','select public.fail_purchase_refund(''ORDER000A1'',''REFUND01'',false)','later');
select essai_w('en attente','select public.set_purchase_refund(''ORDER000A1'',''refund_pending'',''REFUND02'')','true');
select essai_w('échec du premier, rejoué après','select public.fail_purchase_refund(''ORDER000A1'',''REFUND01'',false)','ok');
select essai_w('demandé en retard','select public.set_purchase_refund(''ORDER000A1'',''refund_requested'')','true');
select essai('reste en attente','post','V:select etat(''ORDER000A1'')','refund_pending 1 none true');
-- E-mail : une seule réservation, à l'adresse du compte
select essai_w('réservé','select email from public.claim_purchase_email(''ORDER000A1'')','a@example.org');
select essai_w('déjà réservé','select email from public.claim_purchase_email(''ORDER000A1'')',null);
select essai_w('refusé par Brevo','select public.set_purchase_email(''ORDER000A1'',''failed'')','');
select essai_w('réservé à nouveau','select email from public.claim_purchase_email(''ORDER000A1'')','a@example.org');
select essai_w('parti','select public.set_purchase_email(''ORDER000A1'',''sent'')','');
select essai_w('trop tard','select public.set_purchase_email(''ORDER000A1'',''failed'')','');
select essai_w('jamais deux fois','select email from public.claim_purchase_email(''ORDER000A1'')',null);
select essai('fini','post','V:select etat(''ORDER000A1'')','refund_pending 1 sent false');
select essai_w('abouti','select public.set_purchase_refund(''ORDER000A1'',''refunded'',''REFUND02'')','true');
select essai_w('en attente en retard','select public.set_purchase_refund(''ORDER000A1'',''refund_pending'')','true');
select essai('abouti','post','V:select etat(''ORDER000A1'')','refunded 1 sent false');
select essai_w('échec en retard','select public.set_purchase_refund(''ORDER000A1'',''refund_failed'')','true');
select essai_w('échec rejoué du premier remboursement','select public.fail_purchase_refund(''ORDER000A1'',''REFUND01'',false)','ok');
select essai('l''échec du premier ne fait pas retomber','post','V:select etat(''ORDER000A1'')','refunded 1 sent false');
select essai_w('échec du premier, et PayPal dit non remboursé','select public.fail_purchase_refund(''ORDER000A1'',''REFUND01'',true)','ok');
select essai('doute : état gardé, équipe prévenue','post','V:select etat(''ORDER000A1'')','refunded 1 sent true');
select essai_w('échec du dernier, même abouti','select public.fail_purchase_refund(''ORDER000A1'',''REFUND02'',false)','ok');
select essai('retombé : à traiter','post','V:select etat(''ORDER000A1'')','refund_failed 2 sent true');
select essai_w('échec du dernier, répété','select public.fail_purchase_refund(''ORDER000A1'',''REFUND02'',true)','ok');
select essai('compté une fois','post','V:select etat(''ORDER000A1'')||refund_doubt from public.purchases where order_id=''ORDER000A1''','refund_failed 2 sent truetrue');
select essai_w('redemandé','select public.set_purchase_refund(''ORDER000A1'',''refund_requested'')','true');
select essai_w('abouti, numéro','select public.set_purchase_refund(''ORDER000A1'',''refund_pending'',''REFUND03'')','true');
select essai_w('abouti, numéro gardé','select public.set_purchase_refund(''ORDER000A1'',''refunded'')','true');
select essai('numéro gardé, doute levé','post','V:select refund_id||refund_doubt||status from public.purchases where order_id=''ORDER000A1''','REFUND03falserefunded');
select essai_w('b en attente','select public.set_purchase_refund(''ORDER000B1'',''refund_pending'',''REFUND09'')','true');
select essai_w('b, échec du dernier','select public.fail_purchase_refund(''ORDER000B1'',''REFUND09'',false)','ok');
select essai('b échoué','post','V:select etat(''ORDER000B1'')','refund_failed 1 none true');
select essai_w('b redemandé','select public.set_purchase_refund(''ORDER000B1'',''refund_requested'')','true');
select essai('numéro effacé','post','V:select (refund_id is null)::text from public.purchases where order_id=''ORDER000B1''','true');
select essai_w('b en attente, numéro perdu','select public.set_purchase_refund(''ORDER000B1'',''refund_pending'')','true');
select essai_w('b, échec ancien, numéro perdu','select public.fail_purchase_refund(''ORDER000B1'',''REFUND09'',true)','ok');
select essai('b pas retombé, équipe prévenue','post','V:select status||refund_doubt from public.purchases where order_id=''ORDER000B1''','refund_pendingtrue');
select essai_w('échec, commande inconnue','select public.fail_purchase_refund(''ORDER000ZZ'',''REFUND10'',false)','unknown');
select essai_w('b remboursé','select public.set_purchase_refund(''ORDER000B1'',''refunded'')','true');
select essai_w('b réservé','select email from public.claim_purchase_email(''ORDER000B1'')','b@example.org');
select essai_w('b sans réponse claire','select public.set_purchase_email(''ORDER000B1'',''unknown'')','');
select essai_w('b jamais renvoyé seul','select email from public.claim_purchase_email(''ORDER000B1'')',null);
select essai('b à traiter','post','V:select etat(''ORDER000B1'')','refunded 1 unknown true');
select essai_w('état d''e-mail inconnu','select public.set_purchase_email(''ORDER000B1'',''none'')','22023');
select essai('refusé : rien à traiter','post','V:select etat(''ORDER000B2'')','declined 0 none false');
select essai_w('pas d''e-mail pour un refus','select email from public.claim_purchase_email(''ORDER000B2'')',null);
-- Anomalie : remboursée, sans crédit ni e-mail, toujours à regarder
select essai_w('anomalie remboursée','select public.set_purchase_refund(''ORDER000A2'',''refunded'')','true');
select essai_w('anomalie sans e-mail','select email from public.claim_purchase_email(''ORDER000A2'')',null);
select essai('anomalie à regarder','post','V:select etat(''ORDER000A2'')','refunded 0 none true');
select essai_w('page A4',page('A4',:'A',1,3299,true,:'R2'),'');
select essai_w('anomalie refusée', achat('A4',1,'declined'),'declined0anomalie');
select essai('anomalie refusée : à regarder','post','V:select etat(''ORDER000A4'')','declined 0 none true');
-- Litige
select essai_w('litige, commande inconnue','select public.set_purchase_dispute(''ORDER000ZZ'',''open'')','false');
select essai_w('litige, état inconnu','select public.set_purchase_dispute(''ORDER000K1'',''none'')','22023');
select essai_w('litige ouvert','select public.set_purchase_dispute(''ORDER000A1'',''open'')','true');
select essai_w('litige clos','select public.set_purchase_dispute(''ORDER000A1'',''resolved'')','true');
select essai_w('litige ouvert en retard','select public.set_purchase_dispute(''ORDER000A1'',''open'')','true');
select essai('litige clos','post','V:select dispute from public.purchases where order_id=''ORDER000A1''','resolved');
select essai_w('repris','select public.set_purchase_dispute(''ORDER000A1'',''reversed'')','true');
select essai_w('clos en retard','select public.set_purchase_dispute(''ORDER000A1'',''resolved'')','true');
select essai('repris, à traiter','post','V:select dispute||needs_action from public.purchases where order_id=''ORDER000A1''','reversedtrue');
-- Compte supprimé entre-temps : l'achat reste, sans compte ni bien ; rien à envoyer
select essai_w('K, page pas encore payée',page('K2',:'K',1,3299,false,:'R2'),'');
select essai('un bien sans compte est refusé','post','insert into public.purchase_orders values (''ORDER000KX'',null,1,1,''VENDEUR01'',repeat(''a'',64),true)','23514');
select essai('une page sans bien est refusée','post','update public.purchase_orders set report_ref=null where order_id=''ORDER000K2''','23514');
\o
delete from auth.users where id=:'K';
\o /dev/null
select essai('achat gardé sans compte','post','V:select (user_id is null)::text from public.purchases where order_id=''ORDER000K1''','true');
select essai('K : pages sans compte ni bien, rapports partis','post','V:select string_agg(order_id||coalesce(user_id::text,'' nul'')||coalesce(report_ref,'' nul''),'','' order by order_id) from public.purchase_orders where order_id like ''ORDER000K%''','ORDER000K1 nul nul,ORDER000K2 nul nul');
select essai_w('K payé après la suppression', achat('K2',3299,'paid'),'paid0');
select essai('K : rien d''ouvert, aucun compte','post','V:select (user_id is null)||'' ''||(select count(*) from public.purchase_reports r where r.purchase_id=p.id) from public.purchases p where order_id=''ORDER000K2''','true 0');
select essai('rien ne garde le bien de K','post','V:select count(*) from public.purchase_orders where report_ref is not null and user_id is null','0');
select essai_w('k remboursé','select public.set_purchase_refund(''ORDER000K1'',''refunded'')','true');
select essai_w('k sans e-mail','select email from public.claim_purchase_email(''ORDER000K1'')',null);
select essai('k noté','post','V:select etat(''ORDER000K1'')','refunded 0 no_account false');
-- Lecture : chacun les siens, l'admin tout, le reste rien
select essai('lit ses achats',w,'V:select coalesce(string_agg(order_id,'','' order by order_id),''rien'') from public.purchases',a) from (values
 ('A','ORDER000A1,ORDER000A2,ORDER000A4'),('B','ORDER000B1,ORDER000B2,ORDER000B3,ORDER000B4'),('M','rien'),('X','rien'),('vide','rien'),('D','ORDER000A1,ORDER000A2,ORDER000A4,ORDER000B1,ORDER000B2,ORDER000B3,ORDER000B4,ORDER000D1,ORDER000K1,ORDER000K2'),('F','rien')) v(w,a);
select essai(w||' '||q,w,q,'42501') from (values ('anon'),('A'),('M'),('D')) u(w), (values
 ('insert into public.purchases(user_id,reports,amount_cents,test_mode,order_id,capture_id) values (null,1,1,true,''ORDER000Z'',''CAPTURE0Z'')'),('update public.purchases set status=''refunded'''),('update public.purchases set reports=3'),('delete from public.purchases'),('truncate public.purchases'),
 ('select 1 from public.purchase_reports'),('insert into public.purchase_reports select user_id,repeat(''a'',64),id from public.purchases'),('delete from public.purchase_reports'),
 ('select * from public.record_purchase(''ORDER000A1'',''CAPTURE0Z'',''paid'',1,false)'),('select public.fail_purchase_refund(''ORDER000A1'',''REFUND01'',false)'),('select * from public.purchase_order(order_ref => ''ORDER000A1'')'),
 (format('select public.open_purchase(''ORDER000Z'',%L,1,1,''VENDEUR01'',repeat(''a'',64),true)','aaaaaaaa-0000-4000-8000-000000000001')),('select 1 from public.purchase_orders'),('delete from public.purchase_orders'),('insert into public.purchase_orders select order_id||''Z'',user_id,100,1,payee,report_ref,test_mode from public.purchase_orders'),('select public.set_purchase_refund(''ORDER000A1'',''refunded'')'),('select public.set_purchase_dispute(''ORDER000A1'',''open'')'),('select * from public.claim_purchase_email(''ORDER000A1'')'),('select public.set_purchase_email(''ORDER000A1'',''sent'')')) t(q);
select essai('anon '||q,'anon',q,'42501') from (values ('select 1 from public.purchases'),(format('select public.unlock_report(%L)',:'R1')),(format('select * from public.report_state(%L)',:'R1'))) t(q);
-- Ouverture d'un rapport : offert, remboursé ou non ; un achat de test n'ouvre rien hors admin
select essai('A : le bien du paiement ouvert, un crédit','A',format('V:select unlocked||'' ''||remaining from public.report_state(%L)',:'R1'),'true 1');
select essai('A rouvre sans dépenser','A',format('V:select public.unlock_report(%L)',:'R1'),'true');
select essai('A, il en reste un','A',format('V:select unlocked||'' ''||remaining from public.report_state(%L)',:'R1'),'true 1');
select essai('empreinte refusée','A','V:select public.unlock_report(''1 rue de la Paix'')','23514');
select essai('A ouvre le second','A',format('V:select public.unlock_report(%L)',:'R2'),'true');
select essai('A n''en a plus','A',format('V:select public.unlock_report(%L)',:'R3'),'false');
select essai('A n''en a plus, état','A',format('V:select unlocked||'' ''||remaining from public.report_state(%L)',:'R3'),'false 0');
select essai('D, en contrôle : pas de crédit','D',format('V:select unlocked||'' ''||remaining||public.unlock_report(%L) from public.report_state(%L)',:'R1',:'R1'),'false 0false');
select essai_w('remboursement demandé en contrôle : sans effet','select public.set_purchase_refund(''ORDER000D1'',''refund_requested'')||(select public.set_purchase_refund(''ORDER000D1'',''refund_failed''))::text||(select public.set_purchase_refund(''ORDER000D1'',''refunded''))','truetruetrue');
select essai('D toujours en contrôle','post','V:select etat(''ORDER000D1'')','pending 0 none true');
select essai_w('D payé', achat('D1',3299,'paid'),'paid0');
select essai_w('D remboursé','select public.set_purchase_refund(''ORDER000D1'',''refunded'')','true');
select essai('remboursé : le rapport reste','D',format('V:select unlocked||'' ''||remaining from public.report_state(%L)',:'R1'),'true 0');
select essai_w('A, encaissement rejoué : rien de plus', achat('A1',4398,'paid'),'refunded2');
select essai('rien pour '||w,w,format('V:select public.unlock_report(%L)',:'R1'),'false') from (values ('B'),('M'),('X')) v(w);
select essai('achats d''un autre, '||w,w,format('V:select unlocked||'' ''||remaining from public.report_state(%L)',:'R1'),'false 0') from (values ('B'),('M'),('vide')) v(w);
select essai('jeton sans identité','vide',format('V:select public.unlock_report(%L)',:'R1'),'42501 compte_requis');
select essai('D, admin, avec un achat de test','D',format('V:select public.unlock_report(%L)',:'R1'),'true');
select essai('D n''a plus rien','D',format('V:select unlocked||'' ''||remaining from public.report_state(%L)',:'R2'),'false 0');
\o
drop function public.essai_w, public.etat, public.achat, public.page;
do $$ declare n bigint; begin
  select count(*) filter (where not bon) into n from public.resultats;
  if n > 0 then raise exception '% contrôle(s) sur les achats en échec', n; end if;
end $$;
\t on
select count(*) || ' contrôles sur les achats, tous bons.' from public.resultats;
-- Retrait, tel qu'écrit en tête de supabase/paypal.sql : rien ne reste.
drop function public.open_purchase, public.purchase_order, public.record_purchase, public.set_purchase_refund, public.fail_purchase_refund, public.set_purchase_dispute, public.claim_purchase_email, public.set_purchase_email, public.report_state, public.unlock_report; drop table public.purchase_reports, public.purchases, public.purchase_orders; drop function public.forget_purchase_report;
