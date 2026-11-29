-- PAYPAL : achats, remboursement, e-mail. PROPOSÉ, PAS APPLIQUÉ. À coller après schema.sql, une fois les droits
-- des crédits accordés (ceux des achats sont dans DROITS.md). Peut être relancé sans risque. Testé par `just sql` (tests/paypal.sql).
-- Retrait, qui efface les achats enregistrés :
--   drop function public.open_purchase, public.purchase_order, public.record_purchase, public.set_purchase_refund, public.fail_purchase_refund, public.set_purchase_dispute, public.claim_purchase_email, public.set_purchase_email, public.report_state, public.unlock_report; drop table public.purchase_reports, public.purchases, public.purchase_orders; drop function public.forget_purchase_report;

-- Une page de paiement ouverte par notre serveur : le compte, l'offre, le prix, le vendeur et le bien, fixés à ce moment-là.
-- Un paiement sans cette ligne n'est pas à nous, quoi qu'en dise PayPal. Lue par le serveur de paiement seul.
-- Sans paiement, une page de plus de 30 jours est effacée à la prochaine page ouverte par n'importe quel compte : sans nouvelle
-- page, elle reste. Avec un paiement, elle reste avec lui. Compte supprimé : la ligne perd le compte et l'empreinte du bien.
create table if not exists public.purchase_orders (
  order_id    text primary key check (order_id ~ '^[A-Z0-9]{8,20}$'),
  user_id     uuid references auth.users (id) on delete set null,
  reports     integer not null check (reports between 1 and 100),
  cents       integer not null check (cents > 0),
  payee       text not null check (payee ~ '^[A-Z0-9]{5,20}$'),  -- numéro PayPal du vendeur : nous
  report_ref  text check (report_ref ~ '^[0-9a-f]{64}$'), -- le bien de CE paiement : une empreinte, jamais l'adresse
  test_mode   boolean not null,
  created_at  timestamptz not null default now(),
  -- Ni bien sans compte, ni page ouverte sans bien.
  constraint purchase_orders_ref check ((user_id is null) = (report_ref is null))
);
create index if not exists purchase_orders_user_id on public.purchase_orders (user_id);

create or replace function public.forget_purchase_report() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.user_id is null then
    new.report_ref := null;
  end if;
  return new;
end $$;
revoke all on function public.forget_purchase_report() from public, anon, authenticated, service_role;
create or replace trigger forget_purchase_report before update on public.purchase_orders
  for each row execute function public.forget_purchase_report();

-- Un paiement reçu, remboursé aussitôt. Ni moyen de paiement, ni nom, ni adresse, ni e-mail : ils restent chez PayPal.
-- Un compte supprimé laisse l'achat, sans lien avec lui chez nous : c'est une pièce comptable. PayPal ne reçoit pas le
-- numéro du compte, mais connaît l'acheteur ; `order_id` et `capture_id` restent ici : durée à décider.
create table if not exists public.purchases (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users (id) on delete set null,
  reports       integer not null check (reports between 1 and 100), -- nombre de rapports, donc de crédits
  amount_cents  integer not null check (amount_cents > 0),          -- montant encaissé par PayPal, en euros sauf anomalie
  test_mode     boolean not null,
  order_id      text not null unique check (order_id ~ '^[A-Z0-9]{8,20}$'),
  capture_id    text not null unique check (capture_id ~ '^[A-Z0-9]{8,20}$'),
  -- en contrôle chez PayPal ; refusé ; payé ; remboursement demandé, sans réponse ; accepté, en attente ; abouti ; échoué.
  status        text not null default 'paid' check (status in ('pending', 'declined', 'paid', 'refund_requested', 'refund_pending', 'refunded', 'refund_failed')),
  refund_failures integer not null default 0,
  refund_id     text check (refund_id ~ '^[A-Z0-9]{8,20}$'), -- le dernier remboursement
  -- PayPal annonce l'échec d'un remboursement que nous ne reconnaissons pas, et l'encaissement n'est pas remboursé.
  refund_doubt  boolean not null default false,
  -- Encaissé autrement que notre serveur ne l'avait écrit : ni crédit ni e-mail, remboursé, à regarder.
  anomaly       boolean not null default false,
  -- Litige ouvert ou clos, ou paiement repris par PayPal : pour l'équipe, sans effet sur les crédits.
  dispute       text not null default 'none' check (dispute in ('none', 'open', 'resolved', 'reversed')),
  -- unknown : Brevo n'a pas répondu clairement, l'e-mail n'est jamais renvoyé seul.
  email_status  text not null default 'none' check (email_status in ('none', 'sending', 'sent', 'failed', 'unknown', 'no_account')),
  -- « À traiter » : vrai aussi pendant les quelques secondes du traitement. Un refus simple n'a rien à traiter : rien n'est débité.
  needs_action  boolean not null generated always as (anomaly or refund_doubt or dispute in ('open', 'reversed') or (status <> 'declined'
    and (status not in ('refund_pending', 'refunded') or email_status not in ('sent', 'no_account')))) stored,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists purchases_user_id on public.purchases (user_id);

-- Rapports ouverts avec ces achats : une empreinte du bien, jamais son adresse. Partent avec le compte.
create table if not exists public.purchase_reports (
  user_id      uuid not null references auth.users (id) on delete cascade,
  ref          text not null check (ref ~ '^[0-9a-f]{64}$'),
  purchase_id  uuid not null references public.purchases (id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (user_id, ref)
);
create index if not exists purchase_reports_purchase_id on public.purchase_reports (purchase_id);

alter table public.purchase_orders  enable row level security;
alter table public.purchases        enable row level security;
alter table public.purchase_reports enable row level security;
-- Personne n'écrit directement, pas même la clé secrète : elle passe par les fonctions du serveur de paiement.
revoke all on public.purchase_orders, public.purchases, public.purchase_reports from public, anon, authenticated, service_role;
grant select on public.purchases to authenticated;

drop policy if exists "purchases select own" on public.purchases;
create policy "purchases select own" on public.purchases for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "purchases select admins" on public.purchases;
create policy "purchases select admins" on public.purchases for select to authenticated
  using ((select public.is_admin()));

-- ---------- Le serveur de paiement (clé secrète) seul ----------

-- Note une page de paiement, avant de la montrer. La même demande répétée ne change rien ; une autre est refusée.
create or replace function public.open_purchase(order_ref text, buyer uuid, reports_count integer, amount integer, payee_ref text, report text, live boolean)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  delete from public.purchase_orders o where o.created_at < now() - interval '30 days'
    and not exists (select 1 from public.purchases p where p.order_id = o.order_id);
  insert into public.purchase_orders (order_id, user_id, reports, cents, payee, report_ref, test_mode)
  values (order_ref, buyer, reports_count, amount, payee_ref, report, not live)
  on conflict (order_id) do nothing;
  if not exists (select 1 from public.purchase_orders o where o.order_id = order_ref and o.user_id = buyer and o.reports = reports_count
                 and o.cents = amount and o.payee = payee_ref and o.report_ref = report and o.test_mode = not live) then
    raise exception 'commande_differente' using errcode = '23514';
  end if;
end $$;

-- Ce que notre serveur avait écrit, par la commande ou par son encaissement. Aucune ligne : pas à nous.
create or replace function public.purchase_order(order_ref text default null, capture_ref text default null)
returns table (order_id text, user_id uuid, reports integer, cents integer, payee text)
language sql stable security definer set search_path = ''
as $$
  select o.order_id, o.user_id, o.reports, o.cents, o.payee from public.purchase_orders o
  where o.order_id = order_ref or o.order_id = (select p.order_id from public.purchases p where p.capture_id = capture_ref)
$$;

-- Enregistre un paiement : 'paid', 'pending' ou 'declined'. Le compte, l'offre et le bien viennent de purchase_orders, jamais
-- de PayPal ; un montant différent est une anomalie. Payé : le bien de ce paiement s'ouvre, et aucun autre.
-- Un achat enregistré ne change que s'il était en contrôle ou refusé : le retour et le webhook peuvent arriver ensemble, ou se répéter.
create or replace function public.record_purchase(order_ref text, capture_ref text, outcome text, captured_cents integer, anomalous boolean,
                                                  out status text, out refund_failures integer, out is_anomaly boolean)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  o public.purchase_orders;
  p public.purchases;
begin
  if outcome not in ('paid', 'pending', 'declined') or outcome is null then
    raise exception 'etat_inconnu' using errcode = '22023';
  end if;
  select * into o from public.purchase_orders x where x.order_id = order_ref;
  if not found then
    raise exception 'commande_inconnue' using errcode = '23503';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('public.purchases ' || coalesce(o.user_id::text, ''), 0));
  insert into public.purchases as x (user_id, reports, amount_cents, test_mode, order_id, capture_id, status, anomaly)
  values (o.user_id, o.reports, captured_cents, o.test_mode, order_ref, capture_ref, outcome, anomalous or captured_cents <> o.cents)
  on conflict (order_id) do update set status = excluded.status, capture_id = excluded.capture_id, amount_cents = excluded.amount_cents,
                                       anomaly = excluded.anomaly, updated_at = now()
    where x.status in ('pending', 'declined') and excluded.status <> x.status and not (x.status = 'declined' and excluded.status = 'pending');
  select * into p from public.purchases x where x.order_id = order_ref;
  if outcome = 'paid' and p.user_id is not null and o.report_ref is not null and not p.anomaly
     and (select count(*) from public.purchase_reports r where r.purchase_id = p.id) < p.reports then
    insert into public.purchase_reports (user_id, ref, purchase_id) values (p.user_id, o.report_ref, p.id) on conflict (user_id, ref) do nothing;
  end if;
  status := p.status; refund_failures := p.refund_failures; is_anomaly := p.anomaly;
end $$;

-- État du remboursement. Une réponse en retard ne recule jamais : demandé < en attente < abouti.
-- Seule une nouvelle demande sort d'un échec. `refund` : numéro du remboursement demandé, gardé s'il est nul. Faux : commande inconnue.
create or replace function public.set_purchase_refund(order_ref text, outcome text, refund text default null) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if outcome not in ('refund_requested', 'refund_pending', 'refunded', 'refund_failed') or outcome is null then
    raise exception 'etat_inconnu' using errcode = '22023';
  end if;
  update public.purchases p set status = outcome, updated_at = now(), refund_doubt = false,
         refund_id = case when outcome <> 'refund_requested' then coalesce(refund, p.refund_id) end,
         refund_failures = p.refund_failures + (outcome = 'refund_failed')::integer
  where p.order_id = order_ref and case outcome
    when 'refund_requested' then p.status in ('paid', 'refund_failed')
    when 'refund_pending'   then p.status in ('paid', 'refund_requested')
    else p.status in ('paid', 'refund_requested', 'refund_pending') end;
  return exists (select 1 from public.purchases p where p.order_id = order_ref);
end $$;

-- Échec annoncé après coup, même après « abouti » : accepté pour le dernier remboursement, reconnu à son numéro, et lui seul.
-- Tout autre (un premier remboursement répété, ou un numéro que nous n'avons pas) ne change pas l'état ; si de plus PayPal dit
-- l'encaissement non remboursé (`still_paid`), l'équipe est prévenue. 'later' : une demande est en vol, à répéter. 'unknown'.
create or replace function public.fail_purchase_refund(order_ref text, refund text, still_paid boolean) returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  p public.purchases;
begin
  select * into p from public.purchases x where x.order_id = order_ref for update;
  if not found then
    return 'unknown';
  elsif p.status = 'refund_requested' then
    return 'later';
  elsif p.status in ('refund_pending', 'refunded') and p.refund_id = refund then
    update public.purchases x set status = 'refund_failed', refund_failures = x.refund_failures + 1, updated_at = now() where x.id = p.id;
  elsif still_paid and (p.status = 'refunded' or (p.status = 'refund_pending' and p.refund_id is null)) then
    update public.purchases x set refund_doubt = true, updated_at = now() where x.id = p.id;
  end if;
  return 'ok';
end $$;

-- Litige. Un paiement repris par PayPal le reste. Faux : commande inconnue.
create or replace function public.set_purchase_dispute(order_ref text, outcome text) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if outcome not in ('open', 'resolved', 'reversed') or outcome is null then
    raise exception 'etat_inconnu' using errcode = '22023';
  end if;
  update public.purchases p set dispute = outcome, updated_at = now()
  where p.order_id = order_ref and p.dispute <> 'reversed' and not (p.dispute = 'resolved' and outcome = 'open');
  return exists (select 1 from public.purchases p where p.order_id = order_ref);
end $$;

-- Réserve l'envoi de l'e-mail et rend l'adresse du compte. Une seule réservation gagne, et seulement après un
-- remboursement accepté. Rien à envoyer : aucune ligne. Compte supprimé : noté, rien à envoyer.
create or replace function public.claim_purchase_email(order_ref text) returns table (id uuid, email text)
language plpgsql volatile security definer set search_path = ''
as $$
begin
  return query
    update public.purchases p set email_status = 'sending', updated_at = now()
    from auth.users u
    where p.order_id = order_ref and p.status in ('refund_pending', 'refunded') and not p.anomaly and p.email_status in ('none', 'failed')
      and u.id = p.user_id and u.email <> ''
    returning p.id, u.email::text;
  if not found then
    update public.purchases p set email_status = 'no_account', updated_at = now()
    where p.order_id = order_ref and p.status in ('refund_pending', 'refunded') and not p.anomaly and p.email_status in ('none', 'failed')
      and not exists (select 1 from auth.users u where u.id = p.user_id and u.email <> '');
  end if;
end $$;

create or replace function public.set_purchase_email(order_ref text, outcome text) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if outcome not in ('sent', 'failed', 'unknown') or outcome is null then
    raise exception 'etat_inconnu' using errcode = '22023';
  end if;
  update public.purchases p set email_status = outcome, updated_at = now()
  where p.order_id = order_ref and p.email_status = 'sending';
end $$;

revoke all on function public.open_purchase(text, uuid, integer, integer, text, text, boolean), public.purchase_order(text, text),
  public.record_purchase(text, text, text, integer, boolean), public.set_purchase_refund(text, text, text), public.fail_purchase_refund(text, text, boolean),
  public.set_purchase_dispute(text, text), public.claim_purchase_email(text), public.set_purchase_email(text, text)
  from public, anon, authenticated;
grant execute on function public.open_purchase(text, uuid, integer, integer, text, text, boolean), public.purchase_order(text, text),
  public.record_purchase(text, text, text, integer, boolean), public.set_purchase_refund(text, text, text), public.fail_purchase_refund(text, text, boolean),
  public.set_purchase_dispute(text, text), public.claim_purchase_email(text), public.set_purchase_email(text, text)
  to service_role;

-- ---------- Le compte connecté, pour lui-même ----------
-- CRÉDITS : un achat de N rapports donne N crédits, sans autre compteur : `reports`, moins les lignes de purchase_reports.
-- Un crédit ouvre un bien, une fois par compte, sans date de fin. Le rapport ouvert le reste. Un remboursement, abouti ou
-- non, ou un litige, ne reprend ni crédit ni rapport : le produit est offert. Seul un paiement encaissé en donne (jamais en
-- contrôle, refusé ou anormal) : ni un compte, ni un admin. Supprimer son compte les efface.

-- Ce rapport est-il déjà ouvert, et combien de rapports reste-t-il à l'appelant ? Remboursé ou non : il est offert.
-- Un achat de test n'ouvre rien, sauf à un admin : les comptes de test sont gratuits.
create or replace function public.report_state(report text, out unlocked boolean, out remaining integer)
language sql stable security definer set search_path = ''
as $$
  with mine as (
    select p.id, p.reports from public.purchases p
    where p.user_id = auth.uid() and p.status not in ('pending', 'declined') and not p.anomaly and (not p.test_mode or public.is_admin())
  )
  select exists (select 1 from public.purchase_reports r join mine m on m.id = r.purchase_id
                 where r.user_id = auth.uid() and r.ref = report),
         (coalesce((select sum(m.reports) from mine m), 0)
          - (select count(*) from public.purchase_reports r join mine m on m.id = r.purchase_id))::integer
$$;

-- Ouvre un rapport avec le plus ancien achat qui en a encore. Faux s'il n'en reste pas. Rejouable sans rien consommer.
create or replace function public.unlock_report(report text) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  source uuid;
begin
  if me is null then
    raise exception 'compte_requis' using errcode = '42501';
  end if;
  -- Verrou par compte : deux onglets ne dépensent pas deux fois le même rapport.
  perform pg_advisory_xact_lock(hashtextextended('public.purchases ' || me, 0));
  if (select s.unlocked from public.report_state(report) s) then
    return true;
  end if;
  select p.id into source from public.purchases p
  where p.user_id = me and p.status not in ('pending', 'declined') and not p.anomaly and (not p.test_mode or public.is_admin())
    and (select count(*) from public.purchase_reports r where r.purchase_id = p.id) < p.reports
  order by p.created_at, p.id limit 1;
  if source is null then
    return false;
  end if;
  -- Déjà ouvert par un achat de test, du temps où l'on était admin : il passe à cet achat.
  insert into public.purchase_reports (user_id, ref, purchase_id) values (me, report, source)
  on conflict (user_id, ref) do update set purchase_id = excluded.purchase_id, created_at = now();
  return true;
end $$;

revoke all on function public.report_state(text), public.unlock_report(text) from public, anon, authenticated, service_role;
grant execute on function public.report_state(text), public.unlock_report(text) to authenticated;
