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
-- Enregistrement : une fois par commande, par le serveur de paiement seul
create function public.achat(o text, u text, n int, c int, l bool, e text) returns text language sql as
$$ select format('select status||refund_failures from public.record_purchase(%L,%L,%L,%s,%s,%L,%L)', 'ORDER000'||o, 'CAPTURE0'||o, u, n, c, l, e) $$;
select essai_w('achat réel de A', achat('A1',:'A',2,4398,true,'paid'),'paid0');
select essai_w('répété', achat('A1',:'B',3,5997,true,'paid'),'paid0');
select essai_w('contrôle en retard', achat('A1',:'A',2,4398,true,'pending'),'paid0');
select essai_w('refus en retard', achat('A1',:'A',2,4398,true,'declined'),'paid0');
select essai('répétition sans effet','post','V:select string_agg(user_id||'' ''||reports||'' ''||amount_cents||'' ''||status,'','') from public.purchases',:'A'||' 2 4398 paid');
select essai_w('B en contrôle', achat('B2',:'B',3,5997,true,'pending'),'pending0');
select essai_w('B refusé', achat('B2',:'B',3,5997,true,'declined'),'declined0');
select essai_w('B de nouveau en contrôle : non', achat('B2',:'B',3,5997,true,'pending'),'declined0');
select essai_w('B, autre refus', achat('B3',:'B',3,5997,true,'declined'),'declined0');
select essai_w('même encaissement, autre commande', replace(achat('B4',:'B',1,3299,true,'paid'),'CAPTURE0B4','CAPTURE0A1'),'23505');
select essai_w('achat de test de B', achat('B1',:'B',1,3299,false,'paid'),'paid0');
select essai_w('D en contrôle', achat('D1',:'D',1,3299,false,'pending'),'pending0');
select essai_w('compte inconnu', achat('K0',gen_random_uuid()::text,1,3299,false,'paid'),'paid0');
select essai_w('achat de K', achat('K1',:'K',1,3299,false,'paid'),'paid0');
select essai_w('refus '||t, q, a) from (values
 ('commande',replace(achat('X1',:'A',1,3299,false,'paid'),'ORDER000X1','x'),'23514'),
 ('encaissement',replace(achat('X1',:'A',1,3299,false,'paid'),'CAPTURE0X1','x;'),'23514'),
 ('rapports',achat('X1',:'A',0,3299,false,'paid'),'23514'),('rapports 101',achat('X1',:'A',101,3299,false,'paid'),'23514'),
 ('montant',achat('X1',:'A',1,0,false,'paid'),'23514'),('état',achat('X1',:'A',1,3299,false,'refunded'),'22023'),('état nul',replace(achat('X1',:'A',1,3299,false,'paid'),'''paid''','null'),'22023')) v(t,q,a);
-- Le serveur de paiement ne touche pas aux tables
select essai_w('table '||q, q, '42501') from (values ('select count(*) from public.purchases'),('delete from public.purchases returning 1'),('update public.purchases set status=''refunded'' returning 1'),
 ('insert into public.purchases(user_id,reports,amount_cents,test_mode,order_id,capture_id) values (null,1,1,true,''ORDER000Z'',''CAPTURE0Z'') returning 1'),('select count(*) from public.purchase_reports'),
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
select essai_w('en attente','select public.set_purchase_refund(''ORDER000A1'',''refund_pending'')','true');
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
select essai_w('abouti','select public.set_purchase_refund(''ORDER000A1'',''refunded'')','true');
select essai_w('en attente en retard','select public.set_purchase_refund(''ORDER000A1'',''refund_pending'')','true');
select essai('abouti','post','V:select etat(''ORDER000A1'')','refunded 1 sent false');
select essai_w('échec tardif','select public.set_purchase_refund(''ORDER000A1'',''refund_failed'')','true');
select essai('échec tardif : à traiter, sans second e-mail','post','V:select etat(''ORDER000A1'')','refund_failed 2 sent true');
select essai_w('b remboursé','select public.set_purchase_refund(''ORDER000B1'',''refunded'')','true');
select essai_w('b réservé','select email from public.claim_purchase_email(''ORDER000B1'')','b@example.org');
select essai_w('b sans réponse claire','select public.set_purchase_email(''ORDER000B1'',''unknown'')','');
select essai_w('b jamais renvoyé seul','select email from public.claim_purchase_email(''ORDER000B1'')',null);
select essai('b à traiter','post','V:select etat(''ORDER000B1'')','refunded 0 unknown true');
select essai_w('état d''e-mail inconnu','select public.set_purchase_email(''ORDER000B1'',''none'')','22023');
select essai('refusé : rien à traiter','post','V:select etat(''ORDER000B2'')','declined 0 none false');
select essai_w('pas d''e-mail pour un refus','select email from public.claim_purchase_email(''ORDER000B2'')',null);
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
-- Compte supprimé entre-temps : l'achat reste, sans compte ; rien à envoyer
\o
delete from auth.users where id=:'K';
\o /dev/null
select essai('achat gardé sans compte','post','V:select (user_id is null)::text from public.purchases where order_id=''ORDER000K1''','true');
select essai_w('k remboursé','select public.set_purchase_refund(''ORDER000K1'',''refunded'')','true');
select essai_w('k sans e-mail','select email from public.claim_purchase_email(''ORDER000K1'')',null);
select essai('k noté','post','V:select etat(''ORDER000K1'')','refunded 0 no_account false');
-- Lecture : chacun les siens, l'admin tout, le reste rien
select essai('lit ses achats',w,'V:select coalesce(string_agg(order_id,'','' order by order_id),''rien'') from public.purchases',a) from (values
 ('A','ORDER000A1'),('B','ORDER000B1,ORDER000B2,ORDER000B3'),('M','rien'),('X','rien'),('vide','rien'),('D','ORDER000A1,ORDER000B1,ORDER000B2,ORDER000B3,ORDER000D1,ORDER000K0,ORDER000K1'),('F','rien')) v(w,a);
select essai(w||' '||q,w,q,'42501') from (values ('anon'),('A'),('M'),('D')) u(w), (values
 ('insert into public.purchases(user_id,reports,amount_cents,test_mode,order_id,capture_id) values (null,1,1,true,''ORDER000Z'',''CAPTURE0Z'')'),('update public.purchases set status=''refunded'''),('update public.purchases set reports=3'),('delete from public.purchases'),('truncate public.purchases'),
 ('select 1 from public.purchase_reports'),('insert into public.purchase_reports select user_id,repeat(''a'',64),id from public.purchases'),('delete from public.purchase_reports'),
 ('select * from public.record_purchase(''ORDER000Z'',''CAPTURE0Z'',null,1,3299,false,''paid'')'),('select public.set_purchase_refund(''ORDER000A1'',''refunded'')'),('select public.set_purchase_dispute(''ORDER000A1'',''open'')'),('select * from public.claim_purchase_email(''ORDER000A1'')'),('select public.set_purchase_email(''ORDER000A1'',''sent'')')) t(q);
select essai('anon '||q,'anon',q,'42501') from (values ('select 1 from public.purchases'),(format('select public.unlock_report(%L)',:'R1')),(format('select * from public.report_state(%L)',:'R1'))) t(q);
-- Ouverture d'un rapport : offert, remboursé ou non ; un achat de test n'ouvre rien hors admin
select essai('A, deux rapports','A',format('V:select unlocked||'' ''||remaining from public.report_state(%L)',:'R1'),'false 2');
select essai('A ouvre','A',format('V:select public.unlock_report(%L)',:'R1'),'true');
select essai('A rouvre sans dépenser','A',format('V:select public.unlock_report(%L)',:'R1'),'true');
select essai('A, il en reste un','A',format('V:select unlocked||'' ''||remaining from public.report_state(%L)',:'R1'),'true 1');
select essai('A ouvre le second','A',format('V:select public.unlock_report(%L)',:'R2'),'true');
select essai('A n''en a plus','A',format('V:select public.unlock_report(%L)',:'R3'),'false');
select essai('A n''en a plus, état','A',format('V:select unlocked||'' ''||remaining from public.report_state(%L)',:'R3'),'false 0');
select essai('D, en contrôle : pas de crédit','D',format('V:select unlocked||'' ''||remaining||public.unlock_report(%L) from public.report_state(%L)',:'R1',:'R1'),'false 0false');
select essai_w('remboursement demandé en contrôle : sans effet','select public.set_purchase_refund(''ORDER000D1'',''refund_requested'')||(select public.set_purchase_refund(''ORDER000D1'',''refund_failed''))::text||(select public.set_purchase_refund(''ORDER000D1'',''refunded''))','truetruetrue');
select essai('D toujours en contrôle','post','V:select etat(''ORDER000D1'')','pending 0 none true');
select essai_w('D payé', achat('D1',:'D',1,3299,false,'paid'),'paid0');
select essai_w('D remboursé','select public.set_purchase_refund(''ORDER000D1'',''refunded'')','true');
select essai('remboursé : le crédit reste','D',format('V:select unlocked||'' ''||remaining from public.report_state(%L)',:'R2'),'false 1');
select essai('empreinte refusée','D','V:select public.unlock_report(''1 rue de la Paix'')','23514');
select essai('rien pour '||w,w,format('V:select public.unlock_report(%L)',:'R1'),'false') from (values ('B'),('M'),('X')) v(w);
select essai('achats d''un autre, '||w,w,format('V:select unlocked||'' ''||remaining from public.report_state(%L)',:'R1'),'false 0') from (values ('B'),('M'),('vide')) v(w);
select essai('jeton sans identité','vide',format('V:select public.unlock_report(%L)',:'R1'),'42501 compte_requis');
select essai('D, admin, avec un achat de test','D',format('V:select public.unlock_report(%L)',:'R1'),'true');
select essai('D n''a plus rien','D',format('V:select unlocked||'' ''||remaining from public.report_state(%L)',:'R2'),'false 0');
\o
drop function public.essai_w, public.etat, public.achat;
do $$ declare n bigint; begin
  select count(*) filter (where not bon) into n from public.resultats;
  if n > 0 then raise exception '% contrôle(s) sur les achats en échec', n; end if;
end $$;
\t on
select count(*) || ' contrôles sur les achats, tous bons.' from public.resultats;
-- Retrait, tel qu'écrit en tête de supabase/paypal.sql : rien ne reste.
drop function public.record_purchase, public.set_purchase_refund, public.set_purchase_dispute, public.claim_purchase_email, public.set_purchase_email, public.report_state, public.unlock_report; drop table public.purchase_reports, public.purchases;
