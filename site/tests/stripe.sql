-- Droits sur les achats, refus compris : supabase/stripe.sql, joué par `just sql` après droits.sql, dont il reprend essai().
-- W : le webhook (service_role). A, B : résidents. M : expert. D : admin. anon : visiteur. K : compte supprimé en route.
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
-- Enregistrement : une fois par session, par le webhook seul
select essai_w('achat réel de A', format('select status||refund_failures from public.record_purchase(''cs_live_a1'',%L,2,4398,true)',:'A'),'paid0');
select essai_w('rejeu', format('select status||refund_failures from public.record_purchase(''cs_live_a1'',%L,3,5997,true)',:'B'),'paid0');
select essai('rejeu sans effet','post','V:select string_agg(user_id||'' ''||offer||'' ''||amount_cents,'','') from public.purchases',:'A'||' 2 4398');
select essai_w('achat de test de B', format('select status from public.record_purchase(''cs_test_b1'',%L,1,3299,false)',:'B'),'paid');
select essai_w('achat de test de D', format('select status from public.record_purchase(''cs_test_d1'',%L,1,3299,false)',:'D'),'paid');
select essai_w('compte inconnu', 'select status from public.record_purchase(''cs_test_k0'',gen_random_uuid(),1,3299,false)','paid');
select essai_w('achat de K', format('select status from public.record_purchase(''cs_test_k1'',%L,1,3299,false)',:'K'),'paid');
select essai_w('refus '||t, q, '23514') from (values
 ('mode faux',format('select status from public.record_purchase(''cs_live_x'',%L,1,3299,false)',:'A')),
 ('mode faux 2',format('select status from public.record_purchase(''cs_test_x'',%L,1,3299,true)',:'A')),
 ('session',format('select status from public.record_purchase(''x'',%L,1,3299,false)',:'A')),
 ('offre',format('select status from public.record_purchase(''cs_test_x'',%L,4,3299,false)',:'A')),
 ('montant',format('select status from public.record_purchase(''cs_test_x'',%L,1,0,false)',:'A'))) v(t,q);
-- Le webhook ne touche pas aux tables
select essai_w('table '||q, q, '42501') from (values ('select count(*) from public.purchases'),('delete from public.purchases returning 1'),('update public.purchases set status=''refunded'' returning 1'),
 ('insert into public.purchases(user_id,offer,amount_cents,test_mode,session_id) values (null,1,1,true,''cs_test_z'') returning 1'),('select count(*) from public.purchase_reports'),
 (format('select public.unlock_report(%L)',:'R1')),(format('select unlocked from public.report_state(%L)',:'R1'))) v(q);
-- Remboursement : états, sans retour en arrière
select essai_w('e-mail avant remboursement', 'select email from public.claim_purchase_email(''cs_live_a1'')', null);
select essai_w('session inconnue', 'select public.set_purchase_refund(''cs_live_zz'',''refunded'')','false');
select essai_w('état inconnu '||coalesce(e,'nul'), format('select public.set_purchase_refund(''cs_live_a1'',%L)',e),'22023') from (values ('paid'),('x'),(null)) v(e);
create function public.etat(s text) returns text language sql as $$ select status||' '||refund_failures||' '||email_status||' '||needs_action from public.purchases where session_id=s $$;
select essai('payé : à traiter','post','V:select etat(''cs_live_a1'')','paid 0 none true');
select essai_w('demandé','select public.set_purchase_refund(''cs_live_a1'',''refund_requested'')','true');
select essai_w('échoué','select public.set_purchase_refund(''cs_live_a1'',''refund_failed'')','true');
select essai_w('échoué, répété','select public.set_purchase_refund(''cs_live_a1'',''refund_failed'')','true');
select essai('échec compté une fois, à traiter','post','V:select etat(''cs_live_a1'')','refund_failed 1 none true');
select essai_w('abouti en retard','select public.set_purchase_refund(''cs_live_a1'',''refunded'')','true');
select essai_w('en attente en retard','select public.set_purchase_refund(''cs_live_a1'',''refund_pending'')','true');
select essai('un échec ne s''efface pas','post','V:select etat(''cs_live_a1'')','refund_failed 1 none true');
select essai_w('pas d''e-mail après un échec', 'select email from public.claim_purchase_email(''cs_live_a1'')', null);
select essai_w('nouvelle demande','select public.set_purchase_refund(''cs_live_a1'',''refund_requested'')','true');
select essai_w('en attente','select public.set_purchase_refund(''cs_live_a1'',''refund_pending'')','true');
select essai_w('demandé en retard','select public.set_purchase_refund(''cs_live_a1'',''refund_requested'')','true');
select essai('reste en attente','post','V:select etat(''cs_live_a1'')','refund_pending 1 none true');
-- E-mail : une seule réservation, à l'adresse du compte
select essai_w('réservé','select email from public.claim_purchase_email(''cs_live_a1'')','a@example.org');
select essai_w('déjà réservé','select email from public.claim_purchase_email(''cs_live_a1'')',null);
select essai_w('refusé par Brevo','select public.set_purchase_email(''cs_live_a1'',''failed'')','');
select essai_w('réservé à nouveau','select email from public.claim_purchase_email(''cs_live_a1'')','a@example.org');
select essai_w('parti','select public.set_purchase_email(''cs_live_a1'',''sent'')','');
select essai_w('trop tard','select public.set_purchase_email(''cs_live_a1'',''failed'')','');
select essai_w('jamais deux fois','select email from public.claim_purchase_email(''cs_live_a1'')',null);
select essai('fini','post','V:select etat(''cs_live_a1'')','refund_pending 1 sent false');
select essai_w('abouti','select public.set_purchase_refund(''cs_live_a1'',''refunded'')','true');
select essai_w('en attente en retard','select public.set_purchase_refund(''cs_live_a1'',''refund_pending'')','true');
select essai('abouti','post','V:select etat(''cs_live_a1'')','refunded 1 sent false');
select essai_w('échec tardif','select public.set_purchase_refund(''cs_live_a1'',''refund_failed'')','true');
select essai('échec tardif : à traiter, sans second e-mail','post','V:select etat(''cs_live_a1'')','refund_failed 2 sent true');
select essai_w('b remboursé','select public.set_purchase_refund(''cs_test_b1'',''refunded'')','true');
select essai_w('b réservé','select email from public.claim_purchase_email(''cs_test_b1'')','b@example.org');
select essai_w('b sans réponse claire','select public.set_purchase_email(''cs_test_b1'',''unknown'')','');
select essai_w('b jamais renvoyé seul','select email from public.claim_purchase_email(''cs_test_b1'')',null);
select essai('b à traiter','post','V:select etat(''cs_test_b1'')','refunded 0 unknown true');
select essai_w('état d''e-mail inconnu','select public.set_purchase_email(''cs_test_b1'',''none'')','22023');
-- Compte supprimé entre-temps : l'achat reste, sans compte ; rien à envoyer
\o
delete from auth.users where id=:'K';
\o /dev/null
select essai('achat gardé sans compte','post','V:select (user_id is null)::text from public.purchases where session_id=''cs_test_k1''','true');
select essai_w('k remboursé','select public.set_purchase_refund(''cs_test_k1'',''refunded'')','true');
select essai_w('k sans e-mail','select email from public.claim_purchase_email(''cs_test_k1'')',null);
select essai('k noté','post','V:select etat(''cs_test_k1'')','refunded 0 no_account false');
-- Lecture : chacun les siens, l'admin tout, le reste rien
select essai('lit ses achats',w,'V:select coalesce(string_agg(session_id,'','' order by session_id),''rien'') from public.purchases',a) from (values
 ('A','cs_live_a1'),('B','cs_test_b1'),('M','rien'),('X','rien'),('vide','rien'),('D','cs_live_a1,cs_test_b1,cs_test_d1,cs_test_k0,cs_test_k1'),('F','rien')) v(w,a);
select essai(w||' '||q,w,q,'42501') from (values ('anon'),('A'),('M'),('D')) u(w), (values
 ('insert into public.purchases(user_id,offer,amount_cents,test_mode,session_id) values (null,1,1,true,''cs_test_z'')'),('update public.purchases set status=''refunded'''),('update public.purchases set offer=3'),('delete from public.purchases'),('truncate public.purchases'),
 ('select 1 from public.purchase_reports'),('insert into public.purchase_reports select user_id,repeat(''a'',64),id from public.purchases'),('delete from public.purchase_reports'),
 ('select * from public.record_purchase(''cs_test_z'',null,1,3299,false)'),('select public.set_purchase_refund(''cs_live_a1'',''refunded'')'),('select * from public.claim_purchase_email(''cs_live_a1'')'),('select public.set_purchase_email(''cs_live_a1'',''sent'')')) t(q);
select essai('anon '||q,'anon',q,'42501') from (values ('select 1 from public.purchases'),(format('select public.unlock_report(%L)',:'R1')),(format('select * from public.report_state(%L)',:'R1'))) t(q);
-- Ouverture d'un rapport : offert, remboursé ou non ; un achat de test n'ouvre rien hors admin
select essai('A, deux rapports','A',format('V:select unlocked||'' ''||remaining from public.report_state(%L)',:'R1'),'false 2');
select essai('A ouvre','A',format('V:select public.unlock_report(%L)',:'R1'),'true');
select essai('A rouvre sans dépenser','A',format('V:select public.unlock_report(%L)',:'R1'),'true');
select essai('A, il en reste un','A',format('V:select unlocked||'' ''||remaining from public.report_state(%L)',:'R1'),'true 1');
select essai('A ouvre le second','A',format('V:select public.unlock_report(%L)',:'R2'),'true');
select essai('A n''en a plus','A',format('V:select public.unlock_report(%L)',:'R3'),'false');
select essai('A n''en a plus, état','A',format('V:select unlocked||'' ''||remaining from public.report_state(%L)',:'R3'),'false 0');
select essai_w('D remboursé','select public.set_purchase_refund(''cs_test_d1'',''refunded'')','true');
select essai('remboursé : le crédit reste','D',format('V:select unlocked||'' ''||remaining from public.report_state(%L)',:'R2'),'false 1');
select essai('empreinte refusée','D','V:select public.unlock_report(''1 rue de la Paix'')','23514');
select essai('rien pour '||w,w,format('V:select public.unlock_report(%L)',:'R1'),'false') from (values ('B'),('M'),('X')) v(w);
select essai('achats d''un autre, '||w,w,format('V:select unlocked||'' ''||remaining from public.report_state(%L)',:'R1'),'false 0') from (values ('B'),('M'),('vide')) v(w);
select essai('jeton sans identité','vide',format('V:select public.unlock_report(%L)',:'R1'),'42501 compte_requis');
select essai('D, admin, avec un achat de test','D',format('V:select public.unlock_report(%L)',:'R1'),'true');
select essai('D n''a plus rien','D',format('V:select unlocked||'' ''||remaining from public.report_state(%L)',:'R2'),'false 0');
\o
drop function public.essai_w, public.etat;
do $$ declare n bigint; begin
  select count(*) filter (where not bon) into n from public.resultats;
  if n > 0 then raise exception '% contrôle(s) sur les achats en échec', n; end if;
end $$;
\t on
select count(*) || ' contrôles sur les achats, tous bons.' from public.resultats;
-- Retrait, tel qu'écrit en tête de supabase/stripe.sql : rien ne reste.
drop function public.record_purchase, public.set_purchase_refund, public.claim_purchase_email, public.set_purchase_email, public.report_state, public.unlock_report; drop table public.purchase_reports, public.purchases;
